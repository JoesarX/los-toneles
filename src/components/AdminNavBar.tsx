"use client";

import { signOut, useSession } from "next-auth/react";
import { hasPermission, type PermissionKey } from "@/lib/permissions";
import {
  BarChart3,
  Calculator,
  ClipboardList,
  ExternalLink,
  Home,
  LogOut,
  MessageSquareHeart,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links: {
  href: string;
  label: string;
  icon: typeof ClipboardList;
  permission: PermissionKey;
}[] = [
  { href: "/admin/orders", label: "Órdenes", icon: ClipboardList, permission: "orders" },
  { href: "/admin/register", label: "Caja", icon: Calculator, permission: "register" },
  { href: "/admin/stats", label: "Estadísticas", icon: BarChart3, permission: "stats" },
  { href: "/admin/products", label: "Productos", icon: UtensilsCrossed, permission: "products" },
  { href: "/admin/feedback", label: "Comentarios", icon: MessageSquareHeart, permission: "feedback" },
  { href: "/admin/users", label: "Usuarios", icon: Users, permission: "users" },
];

const AdminNavBar = () => {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const initial = session?.user?.email?.charAt(0).toUpperCase() ?? "A";
  // While the session loads, show everything (avoids a flickering menu);
  // afterwards only the sections this person has permission for.
  const visibleLinks =
    status === "loading"
      ? links
      : links.filter((link) => hasPermission(session?.user, link.permission));

  if (pathname === "/admin/register") return null;

  return (
    <header className="border-b border-tonel-deep/60 bg-tonel text-cream">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link href="/admin/orders" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream/10 text-amber">
              <UtensilsCrossed className="h-4 w-4" />
            </span>
            <span className="leading-none">
              <span className="block font-display text-lg font-semibold">
                Los Toneles
              </span>
              <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-cream/70">
                Administración
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-cream/15 px-2.5 py-2 text-[11px] font-semibold text-cream/75 transition hover:border-cream/40 hover:text-cream sm:gap-2 sm:px-3 sm:text-xs"
              aria-label="Ver sitio"
              title="Ver sitio"
            >
              <span className="sm:hidden">Sitio</span>
              <span className="hidden sm:inline">Ver sitio</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            {status === "loading" ? (
              <span className="h-8 w-8 animate-pulse rounded-full bg-cream/10" />
            ) : (
              <>
                <span
                  className="hidden h-8 w-8 items-center justify-center rounded-full bg-cream/10 text-xs font-bold text-amber sm:flex"
                  title={session?.user?.email ?? "Administrador"}
                >
                  {initial}
                </span>
                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="rounded-full p-2 text-cream/60 transition hover:bg-cream/10 hover:text-cream"
                  aria-label="Cerrar sesión"
                  title="Cerrar sesión"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>

        <nav
          className="no-scrollbar -mx-1 flex snap-x snap-proximity items-center gap-1 overflow-x-auto pb-3 [mask-image:linear-gradient(to_right,black_88%,transparent_100%)] lg:[mask-image:none]"
          aria-label="Administración"
        >
          <Link
            href="/admin"
            className={`inline-flex shrink-0 snap-start items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-semibold transition sm:px-3.5 sm:py-2 sm:text-sm ${
              pathname === "/admin"
                ? "bg-cream text-tonel"
                : "text-cream/65 hover:bg-cream/10 hover:text-cream"
            }`}
          >
            <Home className="h-4 w-4" />
            Inicio
          </Link>
          {visibleLinks.map((link) => {
            const active = pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`inline-flex shrink-0 snap-start items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-semibold transition sm:px-3.5 sm:py-2 sm:text-sm ${
                  active
                    ? "bg-cream text-tonel"
                    : "text-cream/65 hover:bg-cream/10 hover:text-cream"
                }`}
              >
                <link.icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
};

export default AdminNavBar;
