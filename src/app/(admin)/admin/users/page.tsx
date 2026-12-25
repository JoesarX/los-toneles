"use client";

import ConfirmDialog from "@/components/admin/ConfirmDialog";
import {
  ALL_PERMISSIONS,
  PERMISSIONS,
  ROLE_PRESETS,
  normalizePermissions,
  presetForPermissions,
  roleLabel,
  type PermissionKey,
  type RoleKey,
} from "@/lib/permissions";
import { spanishErrorMessage } from "@/lib/api-errors";
import type { ManagedUser } from "@/lib/users-admin";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Ban,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  ShieldCheck,
  Unlock,
  UserRoundCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Fragment, useEffect, useState } from "react";
import { toast } from "react-toastify";

type UsersResponse = {
  users: ManagedUser[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  totals: { total: number; panel: number; blocked: number };
};

const fetchJson = async (input: string, init?: RequestInit) => {
  const response = await fetch(input, {
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(spanishErrorMessage(body?.message, response.status));
  }
  return body;
};

const dateLabel = (iso: string) =>
  new Intl.DateTimeFormat("es-HN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));

const summaryText = (permissions: PermissionKey[]) => {
  if (permissions.length === 0) {
    return "Sin acceso al panel: solo puede pedir en línea como cliente.";
  }
  if (permissions.length === ALL_PERMISSIONS.length) {
    return "Puede hacer todo, incluyendo administrar usuarios.";
  }
  const labels = PERMISSIONS.filter((p) =>
    permissions.includes(p.key)
  ).map((p) => p.label);
  return `Puede entrar a: ${labels.join(", ")}.`;
};

/** Big friendly preset buttons (Cajero / Encargado / …) with switches below. */
const PresetPicker = ({
  permissions,
  onChange,
}: {
  permissions: PermissionKey[];
  onChange: (next: PermissionKey[]) => void;
}) => {
  const activePreset = presetForPermissions(permissions);

  return (
    <div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {ROLE_PRESETS.map((preset) => {
          const active = activePreset === preset.value;
          return (
            <button
              key={preset.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange([...preset.permissions])}
              className={`min-h-11 rounded-2xl border px-4 py-3 text-left transition ${
                active
                  ? "border-tonel bg-tonel text-cream"
                  : "border-tonel/20 bg-white/70 text-tonel hover:bg-sand"
              }`}
            >
              <span className="flex items-center gap-2 text-sm font-bold">
                {preset.label}
                {active && <Check className="h-4 w-4 shrink-0" />}
              </span>
              <span
                className={`mt-1 block text-xs leading-snug ${
                  active ? "text-cream/80" : "text-espresso/80"
                }`}
              >
                {preset.description}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 rounded-2xl border border-sand bg-white/60 p-2">
        <p className="px-2 pb-1 pt-1 text-[11px] font-bold uppercase tracking-[0.16em] text-espresso/75">
          Ajustes finos {activePreset === "custom" ? "(Personalizado)" : ""}
        </p>
        {PERMISSIONS.map((permission) => {
          const checked = permissions.includes(permission.key);
          return (
            <label
              key={permission.key}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-sand/70"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={(event) =>
                  onChange(
                    normalizePermissions([
                      ...permissions.filter((key) => key !== permission.key),
                      ...(event.target.checked ? [permission.key] : []),
                    ])
                  )
                }
                className="h-5 w-5 shrink-0 accent-[#a94b2d]"
              />
              <span className="min-w-0">
                <span className="block text-sm font-bold text-tonel">
                  {permission.label}
                </span>
                <span className="block text-xs leading-snug text-espresso/80">
                  {permission.description}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      <p className="mt-2 px-1 text-xs font-semibold text-espresso/80">
        {summaryText(permissions)}
      </p>
    </div>
  );
};

const FILTERS = [
  { value: "all", label: "Todos" },
  { value: "panel", label: "Con acceso al panel" },
  { value: "customers", label: "Solo clientes" },
  { value: "blocked", label: "Bloqueados" },
] as const;

type FilterValue = (typeof FILTERS)[number]["value"];

const PAGE_SIZES = [10, 25, 50, 100] as const;

const AdminUsersPage = () => {
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const myEmail = session?.user?.email ?? null;

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterValue>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(25);

  // Debounced search: typing only hits the server after a short pause,
  // and every new search/filter restarts at page 1.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // The editor lives in the table on desktop and in the card on mobile;
  // mount it in only one place so there is never a duplicate (and opening
  // it cannot resize columns: the table uses fixed layout widths).
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftPermissions, setDraftPermissions] = useState<PermissionKey[]>([]);

  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    filter,
  });
  if (search) params.set("q", search);

  const { data, isLoading, isFetching, isError } = useQuery<UsersResponse>({
    queryKey: ["admin-users", search, filter, page, pageSize],
    queryFn: () => fetchJson(`/api/admin/users?${params.toString()}`),
    placeholderData: keepPreviousData,
  });

  const users = data?.users ?? [];
  const pagination = data?.pagination;
  const totals = data?.totals;

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["admin-users"] });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: string;
      body:
        | { role: RoleKey; permissions: PermissionKey[] }
        | { isBlocked: boolean };
    }) =>
      fetchJson(`/api/admin/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      toast.success("Usuario actualizado.");
      setEditingId(null);
      invalidate();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const openEditor = (user: ManagedUser) => {
    if (editingId === user.id) {
      setEditingId(null);
      return;
    }
    setEditingId(user.id);
    setDraftPermissions([...user.permissions]);
  };

  const [blockTarget, setBlockTarget] = useState<ManagedUser | null>(null);

  const toggleBlock = (user: ManagedUser) => {
    if (!user.isBlocked) {
      setBlockTarget(user);
      return;
    }
    updateMutation.mutate({ id: user.id, body: { isBlocked: false } });
  };

  const editor = (user: ManagedUser) =>
    editingId === user.id ? (
      <div className="rounded-2xl border border-sand bg-cream/70 p-3 sm:p-4">
        <PresetPicker permissions={draftPermissions} onChange={setDraftPermissions} />
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={updateMutation.isPending}
            onClick={() =>
              updateMutation.mutate({
                id: user.id,
                body: {
                  role: presetForPermissions(draftPermissions) as RoleKey,
                  permissions: draftPermissions,
                },
              })
            }
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-terracotta-deep px-5 py-2.5 text-sm font-bold text-white transition hover:bg-terracotta-deep disabled:opacity-50"
          >
            {updateMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            Guardar permisos
          </button>
          <button
            type="button"
            onClick={() => setEditingId(null)}
            className="inline-flex min-h-11 items-center rounded-full border border-tonel/15 bg-white/70 px-5 py-2.5 text-sm font-bold text-tonel transition hover:bg-sand"
          >
            Cancelar
          </button>
        </div>
      </div>
    ) : null;

  const actionButtons = (user: ManagedUser) => {
    const isYou = !!myEmail && user.email === myEmail;
    const busy =
      updateMutation.isPending &&
      updateMutation.variables?.id === user.id;
    return (
      <div className="flex flex-nowrap items-center gap-2">
        <button
          type="button"
          onClick={() => openEditor(user)}
          disabled={isYou}
          title={isYou ? "No puedes cambiar tus propios permisos" : "Cambiar permisos"}
          className="inline-flex min-h-9 w-[118px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-tonel px-3.5 py-2 text-xs font-bold text-cream transition hover:bg-tonel-deep disabled:opacity-50 sm:min-h-10 sm:w-[132px] sm:text-sm"
        >
          <UserRoundCheck className="h-4 w-4" />
          {editingId === user.id ? "Cerrar" : "Permisos"}
        </button>
        <button
          type="button"
          disabled={isYou || busy}
          onClick={() => toggleBlock(user)}
          className={`inline-flex min-h-9 w-[118px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-bold transition disabled:opacity-50 sm:min-h-10 sm:w-[132px] sm:text-sm ${
            user.isBlocked
              ? "border border-espresso/25 bg-espresso/10 text-espresso hover:bg-espresso/20"
              : "border-2 border-terracotta-deep bg-terracotta/5 text-terracotta-deep hover:bg-terracotta/15"
          }`}
        >
          {user.isBlocked ? <Unlock className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
          {user.isBlocked ? "Desbloquear" : "Bloquear"}
        </button>
      </div>
    );
  };

  const roleBadge = (user: ManagedUser) => {
    const preset = presetForPermissions(user.permissions);
    const styles: Record<RoleKey, string> = {
      admin: "border border-transparent bg-tonel text-cream",
      manager: "border border-transparent bg-tonel-soft text-cream",
      cashier: "border border-transparent bg-amber-soft text-tonel-deep",
      custom: "border border-sand-deep bg-espresso/10 text-espresso",
      customer: "border border-tonel/25 bg-white/70 text-tonel",
    };
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${styles[preset]} ${user.isBlocked ? "opacity-60" : ""}`}
      >
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
        {roleLabel(preset)}
      </span>
    );
  };

  const statusBadge = (user: ManagedUser) =>
    user.isBlocked ? (
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-terracotta-deep">
        <Ban className="h-3.5 w-3.5" /> Bloqueado
      </span>
    ) : (
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-tonel">
        <span className="h-2 w-2 rounded-full bg-olive" /> Activo
      </span>
    );

  const identity = (user: ManagedUser) => {
    const isYou = !!myEmail && user.email === myEmail;
    const initial = (user.name ?? user.email ?? "?").charAt(0).toUpperCase();
    return (
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-tonel text-sm font-bold text-cream">
          {initial}
        </span>
        <span className="min-w-0">
          <span className="block max-w-40 truncate text-sm font-bold text-tonel sm:max-w-56">
            {user.name ?? "Sin nombre"}
            {isYou && (
              <span className="ml-2 rounded-full bg-sand px-2 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wide text-espresso">
                Tú
              </span>
            )}
          </span>
          {user.email ? (
            <Link
              href={`/admin/orders?search=${encodeURIComponent(user.email)}&date=all`}
              title="Ver pedidos de esta persona"
              className="block max-w-40 truncate text-xs text-espresso/85 underline decoration-tonel/25 underline-offset-2 transition hover:text-tonel hover:decoration-tonel sm:max-w-56"
            >
              {user.email}
            </Link>
          ) : (
            <span className="block max-w-40 truncate text-xs text-espresso/85 sm:max-w-56">
              Sin correo
            </span>
          )}
        </span>
      </div>
    );
  };

  const rangeLabel = pagination
    ? pagination.total === 0
      ? "Sin resultados"
      : `Mostrando ${(pagination.page - 1) * pagination.pageSize + 1}–${Math.min(
          pagination.total,
          pagination.page * pagination.pageSize
        )} de ${pagination.total.toLocaleString("es-HN")}`
    : "";

  return (
    <div>
      <div>
        <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-terracotta-deep">
          <span className="h-px w-8 bg-terracotta/60" />
          Acceso al panel
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold text-tonel sm:text-5xl">
          Usuarios
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-espresso/80">
          Elige qué puede hacer cada persona. Para alguien nuevo, lo más fácil
          es escoger un botón grande (Cajero, Encargado o Administrador); los
          interruptores de abajo son solo para ajustes especiales.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3">
        {[
          { label: "Personas", value: totals?.total },
          { label: "Con acceso al panel", value: totals?.panel },
          { label: "Bloqueados", value: totals?.blocked },
        ].map((stat) => (
          <div
            key={stat.label}
            className="min-w-0 rounded-3xl border border-sand bg-white/70 p-3 sm:p-4"
          >
            <p className="break-words text-[9px] font-bold uppercase tracking-[0.02em] text-espresso/75 sm:text-[10px] sm:tracking-[0.18em]">
              {stat.label}
            </p>
            <p className="mt-1 font-display text-xl font-semibold text-tonel sm:text-2xl">
              {stat.value?.toLocaleString("es-HN") ?? "—"}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-col gap-3">
        <div className="flex items-center gap-2 rounded-2xl border border-sand bg-white/70 px-4 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-espresso/75" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Buscar por nombre o correo..."
            className="min-h-9 w-full bg-transparent text-sm text-espresso outline-none placeholder:text-espresso/60"
          />
          {isFetching && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-terracotta-deep" />}
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => {
                setFilter(item.value);
                setPage(1);
              }}
              className={`min-h-9 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                filter === item.value
                  ? "bg-tonel text-cream"
                  : "border border-tonel/15 bg-white/70 text-tonel hover:bg-sand"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {isError ? (
        <div className="mt-8 rounded-2xl border border-terracotta/20 bg-terracotta/5 px-6 py-10 text-center">
          <p className="font-display text-2xl font-semibold text-terracotta-deep">
            No pudimos cargar los usuarios
          </p>
          <p className="mt-1 text-sm text-espresso/80">
            Revisa tu conexión e inténtalo de nuevo.
          </p>
        </div>
      ) : isLoading ? (
        <div className="mt-6 grid gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-24 animate-pulse rounded-3xl border border-sand bg-white/50"
            />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-3xl border border-dashed border-sand-deep bg-white/40 px-6 py-12 text-center">
          <Users className="h-8 w-8 text-espresso/40" />
          <p className="mt-3 font-display text-2xl font-semibold text-tonel">
            Sin usuarios aquí
          </p>
          <p className="mt-1 text-sm text-espresso/80">
            Prueba otra búsqueda o cambia el filtro.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop/tablet: table */}
          <div className="mt-6 hidden overflow-x-auto rounded-3xl border border-sand bg-white/80 shadow-sm lg:block">
            <table className="w-full min-w-[940px] table-fixed">
              <colgroup>
                <col style={{ width: "20%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "7%" }} />
                <col style={{ width: "9%" }} />
                <col style={{ width: "10%" }} />
                <col style={{ width: "10%" }} />
                <col style={{ width: "33%" }} />
              </colgroup>
              <thead>
                <tr className="border-b border-sand bg-sand/50 text-left">
                  {["Usuario", "Tipo de acceso", "Pedidos", "Comentarios", "Se unió", "Estado", "Acciones"].map(
                    (heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-espresso/80"
                      >
                        {heading}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <Fragment key={user.id}>
                    <tr className="border-b border-sand/70 align-middle last:border-0">
                      <td className="px-4 py-3">{identity(user)}</td>
                      <td className="px-4 py-3">{roleBadge(user)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-tonel">{user.orders}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-tonel">{user.comments}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-espresso/85">
                        {dateLabel(user.createdAt)}
                      </td>
                      <td className="px-4 py-3">{statusBadge(user)}</td>
                      <td className="px-4 py-3">{actionButtons(user)}</td>
                    </tr>
                    {editingId === user.id && isDesktop && (
                      <tr className="border-b border-sand/70">
                        <td colSpan={7} className="bg-cream/60 px-4 py-4">
                          <p className="mb-3 text-xs leading-relaxed text-espresso/85">
                            {user.isBlocked
                              ? "Esta cuenta está bloqueada: no puede entrar al panel, hacer pedidos ni comentar."
                              : summaryText(user.permissions)}
                          </p>
                          {editor(user)}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile: cards */}
          <div className="mt-6 grid gap-3 lg:hidden">
            {users.map((user) => (
              <article
                key={user.id}
                className="rounded-3xl border border-sand bg-white/80 p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  {identity(user)}
                  {statusBadge(user)}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {roleBadge(user)}
                  <span className="text-xs text-espresso/80">
                    Se unió el {dateLabel(user.createdAt)} · {user.orders} pedido
                    {user.orders === 1 ? "" : "s"} · {user.comments} comentario
                    {user.comments === 1 ? "" : "s"}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-espresso/85">
                  {user.isBlocked
                    ? "Esta cuenta está bloqueada: no puede entrar al panel, hacer pedidos ni comentar."
                    : summaryText(user.permissions)}
                </p>
                <div className="mt-3">{actionButtons(user)}</div>
                {editingId === user.id && !isDesktop && (
                  <div className="mt-3">{editor(user)}</div>
                )}
              </article>
            ))}
          </div>
        </>
      )}

      {/* Pagination */}
      {!isError && pagination && pagination.total > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <p className="min-w-0 text-xs font-semibold text-espresso/80">{rangeLabel}</p>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-espresso/80">
              Por página
              <select
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
                className="min-h-9 rounded-full border border-tonel/15 bg-white/70 px-2.5 py-1.5 text-xs font-bold text-tonel outline-none"
              >
                {PAGE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              disabled={page <= 1 || isFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex min-h-9 items-center gap-1 rounded-full border border-tonel/15 bg-white/70 px-3.5 py-2 text-xs font-bold text-tonel transition hover:bg-sand disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> Anterior
            </button>
            <span className="text-xs font-bold text-tonel">
              {pagination.page} / {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={page >= pagination.totalPages || isFetching}
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              className="inline-flex min-h-9 items-center gap-1 rounded-full border border-tonel/15 bg-white/70 px-3.5 py-2 text-xs font-bold text-tonel transition hover:bg-sand disabled:opacity-40"
            >
              Siguiente <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <p className="mt-6 max-w-2xl text-xs leading-relaxed text-espresso/80">
        Bloquear sirve cuando detectas a alguien que hace pedidos falsos o
        comentarios abusivos: esa persona ya no podrá entrar con su Google,
        así que tampoco podrá pedir ni comentar. Sus pedidos anteriores no se
        borran. La búsqueda y el filtro revisan toda la lista de personas, no
        solo esta página.
      </p>

      {blockTarget && (
        <ConfirmDialog
          title="¿Bloquear a esta persona?"
          message={`${blockTarget.email} no podrá entrar a su cuenta, hacer pedidos ni comentar. Sus pedidos anteriores no se borran. Puedes desbloquearla cuando quieras.`}
          confirmLabel="Sí, bloquear"
          onCancel={() => setBlockTarget(null)}
          onConfirm={() => {
            const user = blockTarget;
            setBlockTarget(null);
            updateMutation.mutate({
              id: user.id,
              body: { isBlocked: true },
            });
          }}
        />
      )}
    </div>
  );
};

export default AdminUsersPage;
