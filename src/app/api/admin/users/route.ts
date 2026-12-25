import { hasPermission } from "@/lib/permissions";
import { usersQuerySchema } from "@/lib/schemas/admin";
import { validationResponse } from "@/lib/schemas/shared";
import { toManagedUser } from "@/lib/users-admin";
import { getAuthSession } from "@/utils/auth";
import { prisma } from "@/utils/connect";
import type { Prisma } from "@/generated/prisma/client";
import { NextRequest, NextResponse } from "next/server";

const selectUser = {
  id: true,
  name: true,
  email: true,
  image: true,
  isAdmin: true,
  role: true,
  permissions: true,
  isBlocked: true,
  createdAt: true,
  _count: { select: { orders: true, comments: true } },
} as const;

// GET — paginated, searchable user list for Admin → Usuarios.
// Search, filtering, and pagination all run in the database so the page
// stays fast with thousands of users: only one page of rows is ever sent.
export const GET = async (req: NextRequest) => {
  const session = await getAuthSession();
  if (!hasPermission(session?.user, "users")) {
    return NextResponse.json(
      { message: "No tienes permiso para hacer esto." },
      { status: 403 }
    );
  }

  const parsed = usersQuerySchema.safeParse(
    Object.fromEntries(req.nextUrl.searchParams)
  );
  if (!parsed.success) return validationResponse(parsed.error);

  const { q, filter, page, pageSize } = parsed.data;

  const where: Prisma.UserWhereInput = {};
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
    ];
  }
  if (filter === "panel") where.isAdmin = true;
  if (filter === "customers") where.isAdmin = false;
  if (filter === "blocked") where.isBlocked = true;

  try {
    const [users, total, totals, panelCount, blockedCount] =
      await prisma.$transaction([
        prisma.user.findMany({
          where,
          select: selectUser,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        prisma.user.count({ where }),
        prisma.user.count(),
        prisma.user.count({ where: { isAdmin: true } }),
        prisma.user.count({ where: { isBlocked: true } }),
      ]);

    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    return NextResponse.json(
      {
        users: users.map(toManagedUser),
        pagination: { page, pageSize, total, totalPages },
        totals: { total: totals, panel: panelCount, blocked: blockedCount },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { message: "No se pudieron cargar los usuarios." },
      { status: 500 }
    );
  }
};
