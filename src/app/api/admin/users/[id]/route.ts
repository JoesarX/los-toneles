import { effectivePermissions, hasPermission } from "@/lib/permissions";
import { updateUserSchema } from "@/lib/schemas/admin";
import { validationResponse } from "@/lib/schemas/shared";
import { resolveRoleAndPermissions, toManagedUser } from "@/lib/users-admin";
import { getAuthSession } from "@/utils/auth";
import { prisma } from "@/utils/connect";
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

const forbidden = () =>
  NextResponse.json({ message: "No tienes permiso para hacer esto." }, { status: 403 });

const badRequest = (message: string) =>
  NextResponse.json({ message }, { status: 400 });

/** People who could still administer users (protects against lockout). */
const countUserAdmins = () =>
  prisma.user.count({
    where: {
      isBlocked: false,
      OR: [
        { role: "admin" },
        { permissions: { has: "users" } },
        { isAdmin: true },
      ],
    },
  });

// PATCH — change role/permissions and/or block & unblock a user.
export const PATCH = async (
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) => {
  const session = await getAuthSession();
  if (!hasPermission(session?.user, "users")) return forbidden();

  const { id } = await params;

  try {
    const parsed = updateUserSchema.safeParse(await req.json());
    if (!parsed.success) return validationResponse(parsed.error);

    const target = await prisma.user.findUnique({
      where: { id },
      select: selectUser,
    });
    if (!target) {
      return NextResponse.json(
        { message: "Usuario no encontrado." },
        { status: 404 }
      );
    }

    // Never let someone change their own access (easy self-lockout).
    if (target.email && target.email === session?.user.email) {
      return badRequest(
        "Este es tu propio usuario, así que no puedes cambiarte tus propios permisos ni bloquearte. Pídele a otro administrador que lo haga."
      );
    }

    const data: {
      role?: string;
      permissions?: string[];
      isAdmin?: boolean;
      isBlocked?: boolean;
    } = {};

    let nextPermissions = effectivePermissions(target);
    if (parsed.data.role !== undefined || parsed.data.permissions !== undefined) {
      const resolved = resolveRoleAndPermissions(
        parsed.data.role ?? "custom",
        parsed.data.permissions
      );
      data.role = resolved.role;
      data.permissions = resolved.permissions;
      data.isAdmin = resolved.isAdmin;
      nextPermissions = resolved.permissions;
    }

    if (parsed.data.isBlocked !== undefined) {
      data.isBlocked = parsed.data.isBlocked;
    }

    // Last-administrator protection: the panel must never be left with
    // nobody who can manage users.
    const losesUserAdmin =
      effectivePermissions(target).includes("users") &&
      (!nextPermissions.includes("users") || data.isBlocked === true);
    if (losesUserAdmin && (await countUserAdmins()) <= 1) {
      return badRequest(
        "Esta es la última persona que puede administrar usuarios. Asigna otro administrador primero."
      );
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: selectUser,
    });

    return NextResponse.json(toManagedUser(updated), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { message: "No se pudo guardar el usuario." },
      { status: 500 }
    );
  }
};
