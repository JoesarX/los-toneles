import { randomUUID } from "crypto";
import type { CashSession } from "@/generated/prisma/client";
import { cashSessionActionSchema } from "@/lib/schemas/admin";
import { validationResponse } from "@/lib/schemas/shared";
import { hasPermission } from "@/lib/permissions";
import { getAuthSession } from "@/utils/auth";
import { prisma } from "@/utils/connect";
import { NextRequest, NextResponse } from "next/server";

import type { CashSessionSummary } from "@/types/types";

type CashSummary = CashSessionSummary;

const toNumber = (value: unknown) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const summarize = async (session: CashSession): Promise<CashSummary> => {
  const orders = await prisma.orders.findMany({
    where: {
      source: "register",
      status: "paid",
      createdAt: { gte: session.startTime },
    },
    select: {
      price: true,
      amountPaid: true,
      changeGiven: true,
    },
  });

  const totalSales = orders.reduce(
    (sum, order) => sum + toNumber(order.price),
    0
  );
  const cashCollected = orders.reduce(
    (sum, order) => sum + toNumber(order.amountPaid),
    0
  );
  const changeGiven = orders.reduce(
    (sum, order) => sum + toNumber(order.changeGiven),
    0
  );
  const startingCash = toNumber(session.startingCash);

  return {
    id: session.id,
    startTime: session.startTime.toISOString(),
    startingCash,
    totalSales,
    orders: orders.length,
    expectedCash: startingCash + totalSales,
    cashCollected,
    changeGiven,
    notes: session.notes,
  };
};

export const GET = async () => {
  const auth = await getAuthSession();

  if (!auth || !hasPermission(auth.user, "register")) {
    return NextResponse.json(
      { message: "No tienes permiso para hacer esto." },
      { status: 403 }
    );
  }

  try {
    const active = await prisma.cashSession.findFirst({
      where: { isActive: true },
      orderBy: { startTime: "desc" },
    });

    return NextResponse.json(
      { session: active ? await summarize(active) : null },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { message: "No se pudo consultar la caja." },
      { status: 500 }
    );
  }
};

export const POST = async (req: NextRequest) => {
  const auth = await getAuthSession();

  if (!auth || !hasPermission(auth.user, "register")) {
    return NextResponse.json(
      { message: "No tienes permiso para hacer esto." },
      { status: 403 }
    );
  }

  try {
    const parsed = cashSessionActionSchema.safeParse(await req.json());
    if (!parsed.success) {
      return validationResponse(parsed.error);
    }
    const action = parsed.data.action;
    const notes =
      parsed.data.notes && parsed.data.notes.trim()
        ? parsed.data.notes.trim()
        : null;

    const user = auth.user.email
      ? await prisma.user.findUnique({ where: { email: auth.user.email } })
      : null;

    if (!user) {
      return NextResponse.json(
        { message: "No encontramos tu usuario de caja." },
        { status: 400 }
      );
    }

    const active = await prisma.cashSession.findFirst({
      where: { isActive: true },
      orderBy: { startTime: "desc" },
    });

    if (action === "open") {
      const startingCash = parsed.data.startingCash;

      // Serialize the check-then-create with a transaction-scoped advisory
      // lock so two concurrent opens cannot both pass (no unique index on
      // isActive exists yet — see Phase 05 migration notes).
      const created = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(7381)`;
        const existing = await tx.cashSession.findFirst({
          where: { isActive: true },
        });
        if (existing) return null;
        return tx.cashSession.create({
          data: {
            id: randomUUID(),
            userId: user.id,
            startingCash,
            notes,
          },
        });
      });

      if (!created) {
        return NextResponse.json(
          { message: "Ya hay una caja abierta." },
          { status: 409 }
        );
      }

      return NextResponse.json(
        { session: await summarize(created) },
        { status: 201 }
      );
    }

    if (action === "close") {
      if (!active) {
        return NextResponse.json(
          { message: "No hay una caja abierta." },
          { status: 404 }
        );
      }

      const endingCash = parsed.data.endingCash;

      const summary = await summarize(active);
      await prisma.cashSession.update({
        where: { id: active.id },
        data: {
          endTime: new Date(),
          endingCash,
          totalSales: summary.totalSales,
          isActive: false,
          notes: notes ?? active.notes,
        },
      });

      return NextResponse.json({
        session: null,
        closed: {
          ...summary,
          endingCash,
          difference: endingCash - summary.expectedCash,
        },
      });
    }

    return NextResponse.json(
      { message: "Acción de caja inválida." },
      { status: 400 }
    );
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { message: "No se pudo actualizar la caja." },
      { status: 500 }
    );
  }
};
