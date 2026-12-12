import { timingSafeEqual } from "crypto";
import { OPEN_STATUSES } from "@/lib/orders";
import { prisma } from "@/utils/connect";
import { NextRequest, NextResponse } from "next/server";

const DAY_MS = 24 * 60 * 60 * 1000;

const encoder = new TextEncoder();

const secretMatches = (provided: string | null, secret: string) => {
  if (!provided) return false;
  const expected = encoder.encode(`Bearer ${secret}`);
  const actual = encoder.encode(provided);
  return (
    expected.length === actual.length && timingSafeEqual(expected, actual)
  );
};

export const GET = async (req: NextRequest) => {
  const secret = process.env.CRON_SECRET;

  // Fail closed: without CRON_SECRET configured this route must not run.
  // (Vercel Cron invokes GET; the bearer check is the only auth available.)
  if (!secret) {
    console.error("[cron] CRON_SECRET is not configured; refusing to run.");
    return NextResponse.json(
      { message: "Cron is not configured." },
      { status: 500 }
    );
  }

  if (!secretMatches(req.headers.get("authorization"), secret)) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  try {
    const cutoff = new Date(Date.now() - DAY_MS);
    const result = await prisma.orders.updateMany({
      where: {
        status: { in: OPEN_STATUSES },
        createdAt: { lt: cutoff },
        OR: [
          { scheduledFor: null },
          { scheduledFor: { lt: cutoff } },
        ],
      },
      data: { status: "cancelled" },
    });

    return NextResponse.json({
      cancelled: result.count,
      cutoff: cutoff.toISOString(),
    });
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { message: "No se pudieron cancelar las órdenes vencidas." },
      { status: 500 }
    );
  }
};
