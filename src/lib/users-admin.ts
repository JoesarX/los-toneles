import {
  ALL_PERMISSIONS,
  effectivePermissions,
  normalizePermissions,
  presetForPermissions,
  rolePreset,
  type PermissionKey,
  type RoleKey,
} from "@/lib/permissions";

/** Shape returned by GET /api/admin/users (and mutations). */
export type ManagedUser = {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  role: string;
  permissions: PermissionKey[];
  isAdmin: boolean;
  isBlocked: boolean;
  orders: number;
  comments: number;
  createdAt: string;
};

type UserRow = {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  isAdmin: boolean;
  role: string;
  permissions: string[];
  isBlocked: boolean;
  createdAt: Date;
  _count: { orders: number; comments: number };
};

export const toManagedUser = (user: UserRow): ManagedUser => {
  const permissions = effectivePermissions(user);
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
    role: user.role,
    permissions,
    isAdmin: !user.isBlocked && permissions.length > 0,
    isBlocked: user.isBlocked,
    orders: user._count.orders,
    comments: user._count.comments,
    createdAt: user.createdAt.toISOString(),
  };
};

/**
 * Decide the stored role + permission list from client input.
 * The sent role is only kept when it is `admin` or `custom`; otherwise the
 * role shown later is re-derived from the permission list, so toggling a
 * single switch correctly turns "Cajero" into "Personalizado".
 */
export const resolveRoleAndPermissions = (
  role: RoleKey,
  permissions?: readonly string[]
): { role: RoleKey; permissions: PermissionKey[]; isAdmin: boolean } => {
  if (role === "admin") {
    return { role: "admin", permissions: [...ALL_PERMISSIONS], isAdmin: true };
  }

  const resolved =
    permissions !== undefined
      ? normalizePermissions(permissions)
      : [...(rolePreset(role)?.permissions ?? [])];

  const derived = presetForPermissions(resolved);
  const finalRole: RoleKey = derived === "custom" ? "custom" : derived;

  return {
    role: finalRole,
    permissions: resolved,
    isAdmin: resolved.length > 0,
  };
};
