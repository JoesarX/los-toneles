/**
 * Roles & granular permissions (Admin → Usuarios).
 *
 * Kept in plain, non-technical Spanish: the person managing users picks
 * one of three big presets (Cajero / Encargado / Administrador) and only
 * touches the individual switches when they really need to.
 */

export const PERMISSIONS = [
  {
    key: "orders",
    label: "Órdenes en línea",
    description: "Ver y atender los pedidos que llegan por la página.",
    href: "/admin/orders",
  },
  {
    key: "register",
    label: "Caja",
    description: "Vender en el local, abrir y cerrar la caja.",
    href: "/admin/register",
  },
  {
    key: "products",
    label: "Productos",
    description: "Crear, editar, ocultar y eliminar productos del menú.",
    href: "/admin/products",
  },
  {
    key: "stats",
    label: "Estadísticas",
    description: "Ver las ventas, los reportes y exportar el archivo.",
    href: "/admin/stats",
  },
  {
    key: "feedback",
    label: "Comentarios",
    description: "Leer los comentarios y las calificaciones de los clientes.",
    href: "/admin/feedback",
  },
  {
    key: "users",
    label: "Usuarios y permisos",
    description: "Dar permisos a otras personas y bloquear cuentas.",
    href: "/admin/users",
  },
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number]["key"];

export const ALL_PERMISSIONS: PermissionKey[] = PERMISSIONS.map((p) => p.key);

export const PERMISSION_KEYS = ALL_PERMISSIONS;

export const isPermissionKey = (value: unknown): value is PermissionKey =>
  typeof value === "string" &&
  (ALL_PERMISSIONS as string[]).includes(value);

/** Keep only known keys, de-duplicated, in canonical order. */
export const normalizePermissions = (
  input: Iterable<unknown> | null | undefined
): PermissionKey[] => {
  if (!input) return [];
  const wanted = new Set<string>();
  for (const item of input) {
    if (isPermissionKey(item)) wanted.add(item);
  }
  return ALL_PERMISSIONS.filter((key) => wanted.has(key));
};

export type RoleKey = "customer" | "cashier" | "manager" | "admin" | "custom";

export const ROLE_VALUES: RoleKey[] = [
  "customer",
  "cashier",
  "manager",
  "admin",
  "custom",
];

export const isRoleKey = (value: unknown): value is RoleKey =>
  typeof value === "string" && (ROLE_VALUES as string[]).includes(value);

export type RolePreset = {
  value: Exclude<RoleKey, "custom">;
  label: string;
  description: string;
  permissions: PermissionKey[];
};

/** The big friendly buttons shown first in the UI. */
export const ROLE_PRESETS: RolePreset[] = [
  {
    value: "customer",
    label: "Cliente",
    description: "Sin acceso al panel. Solo puede pedir en línea.",
    permissions: [],
  },
  {
    value: "cashier",
    label: "Cajero",
    description: "Solo usa la caja en el local.",
    permissions: ["register"],
  },
  {
    value: "manager",
    label: "Encargado",
    description:
      "Atiende órdenes, caja, productos y reportes. No cambia usuarios.",
    permissions: ["orders", "register", "products", "stats", "feedback"],
  },
  {
    value: "admin",
    label: "Administrador",
    description: "Puede hacer todo, incluyendo dar permisos a otros.",
    permissions: [...ALL_PERMISSIONS],
  },
];

export const rolePreset = (role: string): RolePreset | undefined =>
  ROLE_PRESETS.find((preset) => preset.value === role);

export const roleLabel = (role: string | null | undefined): string => {
  if (role === "custom") return "Personalizado";
  return rolePreset(role ?? "")?.label ?? "Cliente";
};

/** Which preset (if any) exactly matches a permission set. */
export const presetForPermissions = (
  permissions: PermissionKey[]
): RolePreset["value"] | "custom" => {
  const key = normalizePermissions(permissions).join(",");
  for (const preset of ROLE_PRESETS) {
    if (preset.permissions.join(",") === key) return preset.value;
  }
  return "custom";
};

export type PermissionSubject = {
  role?: string | null;
  permissions?: readonly string[] | null;
  /** Legacy flag (pre-roles rows). */
  isAdmin?: boolean | null;
  isBlocked?: boolean | null;
};

/**
 * Effective permissions for a user-like subject.
 * - `admin` role always has everything.
 * - A legacy `isAdmin` row that has not been migrated yet (role still
 *   `customer`, no stored permissions) also has everything, so deploying
 *   the code before the migration cannot lock anyone out.
 * - `cashier`/`manager` with an empty stored list fall back to their
 *   preset (defensive; the API always writes the list).
 */
export const effectivePermissions = (
  subject: PermissionSubject | null | undefined
): PermissionKey[] => {
  if (!subject) return [];
  const role = subject.role ?? "customer";

  if (role === "admin") return [...ALL_PERMISSIONS];

  const stored = normalizePermissions(subject.permissions);
  if (stored.length > 0) return stored;

  if (role === "cashier" || role === "manager") {
    return [...(rolePreset(role)?.permissions ?? [])];
  }

  if (subject.isAdmin && role === "customer") return [...ALL_PERMISSIONS];

  return [];
};

export const hasPermission = (
  subject: PermissionSubject | null | undefined,
  permission: PermissionKey
): boolean => effectivePermissions(subject).includes(permission);

/** Any panel access at all (and not blocked). */
export const hasAdminAccess = (
  subject: PermissionSubject | null | undefined
): boolean =>
  !subject?.isBlocked && effectivePermissions(subject).length > 0;

/** First section the user may open, for redirecting away from forbidden ones. */
export const firstAllowedPath = (
  subject: PermissionSubject | null | undefined
): string => {
  const allowed = effectivePermissions(subject);
  for (const permission of PERMISSIONS) {
    if (allowed.includes(permission.key)) return permission.href;
  }
  return "/";
};

export const permissionLabel = (key: PermissionKey): string =>
  PERMISSIONS.find((p) => p.key === key)?.label ?? key;
