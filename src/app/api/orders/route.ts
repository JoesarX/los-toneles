import { hasPermission } from "@/lib/permissions";
import { getAuthSession } from "@/utils/auth";
import { prisma } from "@/utils/connect";
import {
  CLOSED_ORDER_MESSAGE,
  isWithinBusinessHours,
  SCHEDULE_OUTSIDE_HOURS_MESSAGE,
} from "@/lib/business-hours";
import { fromCents, toCents } from "@/lib/money";
import { resolveOrderLines } from "@/lib/order-lines";
import {
  isOrderStatus,
  OPEN_STATUSES,
  toOrderType,
} from "@/lib/orders";
import { createOrderSchema, listOrdersQuerySchema } from "@/lib/schemas/orders";
import { validationResponse } from "@/lib/schemas/shared";
import type { Prisma } from "@/generated/prisma/client";
import { NextRequest, NextResponse } from "next/server";

// FETCH ORDERS
export const GET = async (req: NextRequest) => {
  const session = await getAuthSession();

  if (!session) {
    return new NextResponse(
      JSON.stringify({ message: "Tu sesión expiró. Vuelve a iniciar sesión." }),
      { status: 401 }
    );
  }

  const parsedParams = listOrdersQuerySchema.safeParse(
    Object.fromEntries(req.nextUrl.searchParams)
  );
  if (!parsedParams.success) {
    return validationResponse(parsedParams.error);
  }
  const { source, status: statusParam, open: openOnly, limit } = parsedParams.data;

  try {
    const filters: Prisma.OrdersWhereInput = {};
    if (source) filters.source = source;
    if (statusParam && isOrderStatus(statusParam)) {
      filters.status = statusParam;
    }
    if (openOnly === "true") {
      filters.status = { in: OPEN_STATUSES };
    }

    const canSeeAll =
      hasPermission(session.user, "orders") ||
      hasPermission(session.user, "register");
    const orders = await prisma.orders.findMany({
      where: canSeeAll
        ? filters
        : {
            ...filters,
            userEmail: session.user.email ?? "__none__",
          },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    const response = new NextResponse(
      JSON.stringify(orders.map(toOrderType)),
      { status: 200 }
    );
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (err) {
    console.log(err);
    return new NextResponse(
      JSON.stringify({ message: "Algo salió mal. Inténtalo de nuevo." }),
      { status: 500 }
    );
  }
};

// CREATE ORDER — totals are always recomputed server-side from DB prices.
export const POST = async (req: NextRequest) => {
  const session = await getAuthSession();

  if (!session) {
    return new NextResponse(
      JSON.stringify({ message: "Tu sesión expiró. Vuelve a iniciar sesión." }),
      { status: 401 }
    );
  }

  try {
    const parsed = createOrderSchema.safeParse(await req.json());
    if (!parsed.success) {
      return validationResponse(parsed.error);
    }
    const body = parsed.data;

    if (session.user.isBlocked) {
      return new NextResponse(
        JSON.stringify({
          message:
            "Tu cuenta está bloqueada y no puede hacer pedidos. Si crees que es un error, habla con el local.",
        }),
        { status: 403 }
      );
    }

    const canUseRegister = hasPermission(session.user, "register");
    const isRegister = canUseRegister && body.source === "register";
    const source = isRegister ? "register" : "online";
    const userEmail = isRegister ? null : session.user.email ?? null;

    if (!isRegister && !userEmail) {
      return new NextResponse(
        JSON.stringify({ message: "Falta el correo de tu cuenta." }),
        { status: 400 }
      );
    }

    const priced = await resolveOrderLines(
      body.products,
      isRegister ? "register" : "online"
    );
    if (!priced.ok) {
      return new NextResponse(
        JSON.stringify({ message: priced.message }),
        { status: 400 }
      );
    }
    const totalCents = priced.totalCents;

    // Surface (but don't reject) legacy clients whose total disagrees with
    // the server price; Phase 04 moves producers to ids-only payloads.
    if (body.price !== undefined) {
      const clientCents = toCents(body.price);
      if (clientCents !== null && clientCents !== totalCents) {
        console.warn(
          `[orders] client total mismatch source=${source} client=${clientCents} server=${totalCents}`
        );
      }
    }

    const canSetStatus =
      hasPermission(session.user, "orders") ||
      hasPermission(session.user, "register");
    const status =
      canSetStatus && body.status && isOrderStatus(body.status)
        ? body.status
        : "pending";

    const amountPaidCents = isRegister ? toCents(body.amountPaid ?? null) : null;
    if (
      isRegister &&
      status === "paid" &&
      amountPaidCents !== null &&
      amountPaidCents < totalCents
    ) {
      return new NextResponse(
        JSON.stringify({
          message: "El monto recibido es menor al total de la venta.",
        }),
        { status: 400 }
      );
    }
    const changeCents =
      isRegister &&
      amountPaidCents !== null &&
      amountPaidCents >= totalCents
        ? amountPaidCents - totalCents
        : null;

    let scheduledFor: Date | null = null;
    if (
      !isRegister &&
      typeof body.scheduledFor === "string" &&
      body.scheduledFor.trim()
    ) {
      const parsedDate = new Date(body.scheduledFor);
      if (!Number.isFinite(parsedDate.getTime()) || parsedDate.getTime() <= Date.now()) {
        return new NextResponse(
          JSON.stringify({
            message: "La hora programada debe ser en el futuro.",
          }),
          { status: 400 }
        );
      }
      if (!isWithinBusinessHours(parsedDate)) {
        return new NextResponse(
          JSON.stringify({ message: SCHEDULE_OUTSIDE_HOURS_MESSAGE }),
          { status: 400 }
        );
      }
      scheduledFor = parsedDate;
    }

    if (!isRegister && !scheduledFor && !isWithinBusinessHours(new Date())) {
      return new NextResponse(
        JSON.stringify({ message: CLOSED_ORDER_MESSAGE }),
        { status: 400 }
      );
    }

    const order = await prisma.orders.create({
      data: {
        price: fromCents(totalCents),
        products: priced.lines as unknown as Prisma.InputJsonValue[],
        status,
        source,
        userEmail,
        scheduledFor,
        customerName: body.customerName?.trim() ? body.customerName.trim() : null,
        amountPaid:
          amountPaidCents === null ? null : fromCents(amountPaidCents),
        changeGiven: changeCents === null ? null : fromCents(changeCents),
        paymentMethod: isRegister ? "cash" : body.paymentMethod ?? null,
        notes: body.notes?.trim() ? body.notes.trim() : null,
      },
    });

    return new NextResponse(JSON.stringify(toOrderType(order)), {
      status: 201,
    });
  } catch (err) {
    console.log(err);
    return new NextResponse(
      JSON.stringify({ message: "Algo salió mal. Inténtalo de nuevo." }),
      { status: 500 }
    );
  }
};
