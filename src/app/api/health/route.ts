import { prisma } from "@/utils/connect";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Unauthenticated by design (uptime checks): expose reachability only —
// no env-var names, no runtime versions.
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;

    return NextResponse.json({ status: "ok", database: "reachable" });
  } catch (error) {
    console.error("[health] database check failed", error);

    return NextResponse.json(
      { status: "error", database: "unreachable" },
      { status: 500 }
    );
  }
}
