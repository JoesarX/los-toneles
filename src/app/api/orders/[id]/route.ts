import { hasPermission } from "@/lib/permissions";
import { getAuthSession } from "@/utils/auth";
import { prisma } from "@/utils/connect";
import { fromCents, toCents } from "@/lib/money";
import { resolveOrderLines } from "@/lib/order-lines";
import { isOrderStatus, toOrderType } from "@/lib/orders";
import { updateOrderSchema } from "@/lib/schemas/orders";
import { validationResponse } from "@/lib/schemas/shared";
import type { Prisma } from "@/generated/prisma/client";
import { NextRequest, NextResponse } from "next/server";

const notFound = () =>
  new NextResponse(JSON.stringify({ message: "Orden no encontrada." }), {
    status: 404,
  });

const badRequest = (message: string) =>
  new NextResponse(JSON.stringify({ message }), { status: 400 });

// UPDATE THE STATUS OR CONTENTS OF AN ORDER (admin only).
// When `products` are present the total is recomputed from DB prices;
// a client-sent `price` is accepted for compatibility but ignored.
export const PUT = async (
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) => {
  const session = await getAuthSession();

  // Órdenes en línea (atender) o Caja (editar/cancelar ventas del POS).
  if (
    !hasPermission(session?.user, "orders") &&
    !hasPermission(session?.user, "register")
  ) {
    return new NextResponse(
      JSON.stringify({ message: "No tienes permiso para hacer esto." }),
      { status: 403 }
    );
  }

  const { id } = await params;

  try {
    const parsed = updateOrderSchema.safeParse(await req.json());
    if (!parsed.success) {
      return validationResponse(parsed.error);
    }

    const data: Prisma.OrdersUpdateInput = {};

    // Legacy bare-string status update.
    if (typeof parsed.data === "string") {
      if (!isOrderStatus(parsed.data)) {
        return badRequest("Invalid order status.");
      }
      data.status = parsed.data;
    } else {
      const input = parsed.data;

      if (input.status !== undefined) {
        if (!isOrderStatus(input.status)) {
          return badRequest("Invalid order status.");
        }
        data.status = input.status;
      }

      let effectiveTotalCents: number | null = null;

      if (input.products !== undefined) {
        const priced = await resolveOrderLines(input.products, "register");
        if (!priced.ok) {
          return badRequest(priced.message);
        }
        data.products = priced.lines as unknown as Prisma.InputJsonValue[];
        data.price = fromCents(priced.totalCents);
        effectiveTotalCents = priced.totalCents;
      }

      if (input.customerName !== undefined) {
        data.customerName = input.customerName?.trim()
          ? input.customerName.trim()
          : null;
      }

      if (input.notes !== undefined) {
        data.notes = input.notes?.trim() ? input.notes.trim() : null;
      }

      const touchesMoney =
        input.amountPaid !== undefined ||
        input.changeGiven !== undefined ||
        input.products !== undefined;
      if (touchesMoney) {
        const existing = await prisma.orders.findUnique({
          where: { id },
          select: { price: true, amountPaid: true },
        });
        if (!existing) return notFound();
        if (effectiveTotalCents === null) {
          effectiveTotalCents = toCents(existing.price);
        }
        const storedAmountPaidCents =
          existing.amountPaid === null ? null : toCents(existing.amountPaid);

        if (input.amountPaid !== undefined) {
          if (input.amountPaid === null) {
            data.amountPaid = null;
            data.changeGiven = null;
          } else {
            const amountPaidCents = toCents(input.amountPaid);
            if (amountPaidCents === null) {
              return badRequest("Invalid amountPaid.");
            }
            if (
              effectiveTotalCents !== null &&
              amountPaidCents < effectiveTotalCents
            ) {
              return badRequest(
                "El monto recibido es menor al total de la venta."
              );
            }
            data.amountPaid = fromCents(amountPaidCents);
            // Change is always derived server-side from amountPaid − total.
            data.changeGiven =
              effectiveTotalCents === null
                ? null
                : fromCents(amountPaidCents - effectiveTotalCents);
          }
        } else if (
          storedAmountPaidCents !== null &&
          effectiveTotalCents !== null
        ) {
          // Products and/or changeGiven changed under an existing tender:
          // re-derive change from the stored amountPaid (never trust input).
          if (storedAmountPaidCents < effectiveTotalCents) {
            return badRequest(
              "El monto recibido es menor al nuevo total de la venta."
            );
          }
          data.changeGiven = fromCents(
            storedAmountPaidCents - effectiveTotalCents
          );
        } else if (input.changeGiven !== undefined) {
          // No tender on record: keep the admin-sent value (admin-only route).
          data.changeGiven =
            input.changeGiven === null
              ? null
              : fromCents(toCents(input.changeGiven) ?? 0);
        }
      }
    }

    if (Object.keys(data).length === 0) {
      return badRequest("Nothing to update.");
    }

    const order = await prisma.orders.update({
      where: { id },
      data,
    });

    return new NextResponse(JSON.stringify(toOrderType(order)), {
      status: 200,
    });
  } catch (err) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: string }).code === "P2025"
    ) {
      return notFound();
    }
    console.log(err);
    return new NextResponse(
      JSON.stringify({ message: "Algo salió mal. Inténtalo de nuevo." }),
      { status: 500 }
    );
  }
};
