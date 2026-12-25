import { hasPermission } from "@/lib/permissions";
import { formatMoney } from "@/lib/money";
import { OPEN_STATUSES } from "@/lib/orders";
import { getAuthSession } from "@/utils/auth";
import { prisma } from "@/utils/connect";
import {
  ArrowRight,
  Calculator,
  CalendarClock,
  ClipboardList,
  PackageX,
  Star,
  TrendingUp,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Hoy" };

type HomeCard = {
  href: string;
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
};

/** Today in Honduras time (UTC-6 year-round, no DST). */
const hnTodayRange = () => {
  const HN_OFFSET_MS = -6 * 60 * 60 * 1000;
  const shifted = new Date(Date.now() + HN_OFFSET_MS);
  const start = new Date(
    Date.UTC(
      shifted.getUTCFullYear(),
      shifted.getUTCMonth(),
      shifted.getUTCDate()
    ) -
      HN_OFFSET_MS
  );
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
};

const timeLabel = (date: Date) =>
  date.toLocaleTimeString("es-HN", {
    timeZone: "America/Tegucigalpa",
    hour: "2-digit",
    minute: "2-digit",
  });

const AdminHomePage = async () => {
  const session = await getAuthSession();
  const user = session?.user;
  const { start: todayStart, end: todayEnd } = hnTodayRange();
  const weekAgo = new Date(todayStart.getTime() - 7 * 24 * 60 * 60 * 1000);

  const cards: HomeCard[] = [];

  if (hasPermission(user, "orders")) {
    const [open, ready, scheduledToday] = await Promise.all([
      prisma.orders.count({
        where: { status: { in: [...OPEN_STATUSES] } },
      }),
      prisma.orders.count({ where: { status: "ready" } }),
      prisma.orders.count({
        where: {
          status: { in: [...OPEN_STATUSES] },
          scheduledFor: { gte: todayStart, lt: todayEnd },
        },
      }),
    ]);
    cards.push({
      href: "/admin/orders",
      label: "Pedidos por atender",
      value: String(open),
      hint: `${ready} listo${ready === 1 ? "" : "s"} para entregar`,
      icon: ClipboardList,
    });
    cards.push({
      href: "/admin/orders",
      label: "Programados para hoy",
      value: String(scheduledToday),
      hint: "Pedidos en línea con hora programada",
      icon: CalendarClock,
    });
  }

  if (hasPermission(user, "register")) {
    const activeCash = await prisma.cashSession.findFirst({
      where: { isActive: true },
      orderBy: { startTime: "desc" },
      select: { startTime: true, startingCash: true },
    });
    cards.push({
      href: "/admin/register",
      label: "Caja",
      value: activeCash ? "Abierta" : "Cerrada",
      hint: activeCash
        ? `Abierta desde las ${timeLabel(activeCash.startTime)} · Fondo ${formatMoney(Number(activeCash.startingCash))}`
        : "Toca aquí para abrir la caja",
      icon: Wallet,
    });
  }

  if (hasPermission(user, "stats")) {
    const paidToday = await prisma.orders.aggregate({
      where: {
        status: "paid",
        createdAt: { gte: todayStart, lt: todayEnd },
      },
      _sum: { price: true },
      _count: { _all: true },
    });
    cards.push({
      href: "/admin/stats",
      label: "Ventas cobradas hoy",
      value: formatMoney(Number(paidToday._sum.price ?? 0)),
      hint: `${paidToday._count._all} pedido${paidToday._count._all === 1 ? "" : "s"} pagado${paidToday._count._all === 1 ? "" : "s"}`,
      icon: TrendingUp,
    });
  }

  if (hasPermission(user, "feedback")) {
    const lowComments = await prisma.comment.count({
      where: { ratingFood: { lte: 2 }, createdAt: { gte: weekAgo } },
    });
    cards.push({
      href: "/admin/feedback",
      label: "Comentarios bajos (1–2 estrellas)",
      value: String(lowComments),
      hint: "Últimos 7 días — vale la pena leerlos",
      icon: Star,
    });
  }

  if (hasPermission(user, "products")) {
    const soldOut = await prisma.product.count({
      where: { isSoldOut: true },
    });
    cards.push({
      href: "/admin/products",
      label: "Productos agotados",
      value: String(soldOut),
      hint: "Muéstralos disponibles cuando vuelvan",
      icon: PackageX,
    });
  }

  if (hasPermission(user, "users")) {
    const totalUsers = await prisma.user.count();
    cards.push({
      href: "/admin/users",
      label: "Personas con cuenta",
      value: String(totalUsers),
      hint: "Administra permisos y bloqueos",
      icon: Users,
    });
  }

  const todayLabel = new Date().toLocaleDateString("es-HN", {
    timeZone: "America/Tegucigalpa",
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div>
      <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-terracotta-deep">
        <span className="h-px w-8 bg-terracotta/60" />
        Resumen del día
      </p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
        <h1 className="font-display text-4xl font-semibold text-tonel sm:text-5xl">
          Hoy en Los Toneles
        </h1>
        <p className="text-sm font-semibold capitalize text-espresso/75">
          {todayLabel}
        </p>
      </div>
      <p className="mt-1 text-sm text-espresso/80">
        Lo importante de hoy, en un solo lugar. Toca una tarjeta para ir a
        esa sección.
      </p>

      {cards.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-sand-deep bg-white/40 px-6 py-12 text-center">
          <Calculator className="mx-auto h-8 w-8 text-espresso/40" />
          <p className="mt-3 font-display text-2xl font-semibold text-tonel">
            Sin acceso todavía
          </p>
          <p className="mt-1 text-sm text-espresso/80">
            Pide a un administrador que te dé permisos desde Usuarios.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => (
            <Link
              key={card.label}
              href={card.href}
              className="group flex items-center gap-4 rounded-3xl border border-sand bg-white/80 p-5 shadow-sm transition hover:border-tonel/30 hover:bg-white"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-tonel text-cream">
                <card.icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-espresso/75">
                  {card.label}
                </span>
                <span
                  className="mt-0.5 block font-display text-2xl font-semibold text-tonel"
                  title={card.value}
                >
                  {card.value}
                </span>
                <span
                  className="block truncate text-xs text-espresso/80"
                  title={card.hint}
                >
                  {card.hint}
                </span>
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 text-terracotta-deep transition group-hover:translate-x-0.5" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminHomePage;
