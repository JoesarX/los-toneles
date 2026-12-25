import {
  isOrderStatus,
  orderStatusMeta,
} from "@/lib/orders";
import { exportQuerySchema } from "@/lib/schemas/admin";
import { validationResponse } from "@/lib/schemas/shared";
import type { CartItemType } from "@/types/types";
import { hasPermission } from "@/lib/permissions";
import { getAuthSession } from "@/utils/auth";
import { prisma } from "@/utils/connect";
import type { Prisma } from "@/generated/prisma/client";
import { NextRequest, NextResponse } from "next/server";

const dateTime = new Intl.DateTimeFormat("es-HN", {
  timeZone: "America/Tegucigalpa",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const escapeCell = (value: unknown) => {
  const text = value === null || value === undefined ? "" : String(value);
  // Neutralize spreadsheet formula injection: cells starting with
  // =, +, -, @ (after optional whitespace) execute as formulas in Excel.
  const safe = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

const parseDate = (value: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
};

export const GET = async (req: NextRequest) => {
  const session = await getAuthSession();

  if (!hasPermission(session?.user, "stats")) {
    return NextResponse.json(
      { message: "No tienes permiso para hacer esto." },
      { status: 403 }
    );
  }

  try {
    const parsed = exportQuerySchema.safeParse(
      Object.fromEntries(req.nextUrl.searchParams)
    );
    if (!parsed.success) {
      return validationResponse(parsed.error);
    }
    const from = parseDate(parsed.data.from ?? null);
    const to = parseDate(parsed.data.to ?? null);

    if (parsed.data.from && !from) {
      return NextResponse.json(
        { message: "Fecha inicial inválida." },
        { status: 400 }
      );
    }
    if (parsed.data.to && !to) {
      return NextResponse.json(
        { message: "Fecha final inválida." },
        { status: 400 }
      );
    }

    const where: Prisma.OrdersWhereInput = {};
    if (from || to) {
      where.createdAt = {
        ...(from ? { gte: from } : {}),
        ...(to ? { lte: to } : {}),
      };
    }

    const orders = await prisma.orders.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 5000,
      select: {
        id: true,
        createdAt: true,
        price: true,
        status: true,
        source: true,
        customerName: true,
        userEmail: true,
        paymentMethod: true,
        amountPaid: true,
        changeGiven: true,
        scheduledFor: true,
        notes: true,
        products: true,
      },
    });

    const header = [
      "Orden",
      "Fecha",
      "Cliente",
      "Correo",
      "Origen",
      "Estado",
      "Pago",
      "Programado",
      "Artículos",
      "Total",
      "Recibido",
      "Cambio",
      "Notas",
    ];

    const rows = orders.map((order) => {
      const items = Array.isArray(order.products)
        ? (order.products as unknown as CartItemType[])
        : [];
      const itemText = items
        .map(
          (item) =>
            `${Math.max(1, Number(item.quantity) || 1)}x ${item.title}${
              item.optionTitle ? ` (${item.optionTitle})` : ""
            }`
        )
        .join(" | ");

      return [
        order.id,
        dateTime.format(order.createdAt),
        order.customerName || (order.source === "register" ? "Cliente en local" : ""),
        order.userEmail,
        order.source === "register" ? "Caja" : "En línea",
        isOrderStatus(order.status)
          ? orderStatusMeta[order.status].label
          : order.status,
        order.paymentMethod === "cash"
          ? "Efectivo"
          : order.paymentMethod === "card"
            ? "Tarjeta"
            : order.paymentMethod === "transfer"
              ? "Transferencia"
              : order.paymentMethod,
        order.scheduledFor ? dateTime.format(order.scheduledFor) : "",
        itemText,
        Number(order.price),
        order.amountPaid === null ? "" : Number(order.amountPaid),
        order.changeGiven === null ? "" : Number(order.changeGiven),
        order.notes,
      ];
    });

    const csv = [header, ...rows]
      .map((row) => row.map(escapeCell).join(","))
      .join("\r\n");

    const dayStamp = (d: Date) => d.toISOString().slice(0, 10);
    const rangeLabel =
      from && to
        ? `${dayStamp(from)}_a_${dayStamp(to)}`
        : from
          ? `desde-${dayStamp(from)}`
          : to
            ? `hasta-${dayStamp(to)}`
            : dayStamp(new Date());
    const filename = `los-toneles-ordenes-${rangeLabel}.csv`;

    const headers: Record<string, string> = {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    };
    // Surface the 5,000-row safety cap instead of truncating silently.
    if (orders.length >= 5000) headers["X-Filas-Truncadas"] = "5000";

    return new NextResponse(`\uFEFF${csv}`, { headers });
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { message: "No se pudo exportar el CSV." },
      { status: 500 }
    );
  }
};
