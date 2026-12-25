"use client";

import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { toastWithUndo } from "@/components/admin/undoToast";
import { categories } from "@/data/categories";
import { spanishErrorMessage } from "@/lib/api-errors";
import type { ProductType } from "@/types/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Eye,
  EyeOff,
  Loader2,
  PackageX,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";

import { formatMoney } from "@/lib/money";

const priceLabel = (product: ProductType) => {
  if (product.options && product.options.length > 0) {
    const lowest = Math.min(
      ...product.options.map((option) => option.additionalPrice)
    );
    return `Desde ${formatMoney(lowest)}`;
  }
  return formatMoney(product.price);
};

const AdminProductsPage = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todo");
  const [confirmDelete, setConfirmDelete] = useState<ProductType | null>(null);
  const [confirmSoldOut, setConfirmSoldOut] =
    useState<ProductType | null>(null);
  // Timers for soft-deleted products (hidden first, hard-deleted after
  // the undo window closes).
  const pendingDeleteTimers = useRef(
    new Map<string, ReturnType<typeof setTimeout>>()
  );
  useEffect(() => {
    const timers = pendingDeleteTimers.current;
    return () => {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    };
  }, []);

  const {
    data: products = [],
    isLoading,
    isError,
  } = useQuery<ProductType[]>({
    queryKey: ["admin-products"],
    queryFn: async () => {
      const response = await fetch("/api/products/admin", {
        cache: "no-store",
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          spanishErrorMessage(
            body?.message,
            response.status,
            "No se pudieron cargar los productos. Pulsa Reintentar."
          )
        );
      }
      return body;
    },
  });

  const updateProduct = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<
        Pick<ProductType, "isVisible" | "isFeatured" | "isSoldOut">
      >;
      quiet?: boolean;
      undoTitle?: string;
    }) => {
      const response = await fetch(`/api/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          spanishErrorMessage(
            body?.message,
            response.status,
            "No se pudo actualizar el producto."
          )
        );
      }
      return body;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      if (variables.undoTitle) {
        // Soft delete: product is hidden; hard-delete after the undo window.
        const { id } = variables;
        const existing = pendingDeleteTimers.current.get(id);
        if (existing) clearTimeout(existing);
        const timer = setTimeout(() => {
          pendingDeleteTimers.current.delete(id);
          deleteProduct.mutate(id);
        }, 7000);
        pendingDeleteTimers.current.set(id, timer);
        toastWithUndo(
          `"${variables.undoTitle}" se ocultó y se eliminará en unos segundos.`,
          () => {
            const pending = pendingDeleteTimers.current.get(id);
            if (pending) clearTimeout(pending);
            pendingDeleteTimers.current.delete(id);
            updateProduct.mutate({
              id,
              data: { isVisible: true },
              quiet: true,
            });
            toast.success("Producto restaurado.");
          }
        );
        return;
      }
      if (!variables.quiet) toast.success("Producto actualizado.");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const deleteProduct = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/products/${id}`, {
        method: "DELETE",
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          spanishErrorMessage(
            body?.message,
            response.status,
            "No se pudo eliminar el producto."
          )
        );
      }
      return body;
    },
    onSuccess: () => {
      toast.success("Producto eliminado.");
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory =
        category === "Todo" || product.catSlug === category;
      const matchesSearch =
        !term ||
        product.title.toLowerCase().includes(term) ||
        product.desc.toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [products, search, category]);

  const visibleCount = products.filter((product) => product.isVisible).length;
  const featuredCount = products.filter((product) => product.isFeatured).length;
  const soldOutCount = products.filter((product) => product.isSoldOut).length;

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-terracotta-deep">
            <span className="h-px w-8 bg-terracotta/60" />
            Catálogo
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-tonel sm:text-5xl">
            Productos
          </h1>
          <p className="mt-1 text-sm text-espresso/65">
            Administra el menú, visibilidad y destacados.
          </p>
        </div>
        <Link
          href="/admin/products/add-product"
          className="inline-flex w-fit items-center gap-2 rounded-full bg-terracotta-deep px-5 py-3 text-sm font-bold text-white shadow-soft transition hover:bg-terracotta-deep"
        >
          <Plus className="h-4 w-4" />
          Nuevo producto
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total", value: products.length },
          { label: "Visibles", value: visibleCount },
          { label: "Destacados", value: featuredCount },
          { label: "Agotados", value: soldOutCount },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-sand bg-white/70 p-4"
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-espresso/65">
              {stat.label}
            </p>
            <p className="mt-1 font-display text-2xl font-semibold text-tonel">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-2 rounded-2xl border border-sand bg-white/70 px-4 py-2.5">
          <Search className="h-4 w-4 text-espresso/65" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar producto..."
            className="w-full bg-transparent text-sm text-espresso outline-none placeholder:text-espresso/65"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {["Todo", ...categories.map((item) => item.dbName)].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={`rounded-full px-3.5 py-2 text-xs font-bold transition ${
                category === item
                  ? "bg-tonel text-cream"
                  : "border border-tonel/15 bg-white/70 text-tonel hover:bg-sand"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {isError ? (
        <div className="mt-8 rounded-2xl border border-terracotta/20 bg-terracotta/5 px-6 py-10 text-center">
          <p className="font-display text-2xl font-semibold text-terracotta-deep">
            No pudimos cargar los productos
          </p>
        </div>
      ) : isLoading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-80 animate-pulse rounded-3xl border border-sand bg-white/50"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-3xl border border-dashed border-sand-deep bg-white/40 px-6 py-12 text-center">
          <UtensilsCrossed className="h-8 w-8 text-espresso/25" />
          <p className="mt-3 font-display text-2xl font-semibold text-tonel">
            Sin productos
          </p>
          <p className="mt-1 text-sm text-espresso/65">
            Prueba otra búsqueda o agrega un producto nuevo.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((product) => {
            const updating =
              updateProduct.isPending &&
              updateProduct.variables?.id === product.id;
            const deleting =
              deleteProduct.isPending &&
              deleteProduct.variables === product.id;

            return (
              <article
                key={product.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-sand bg-white/80 shadow-sm"
              >
                <div className="relative aspect-[4/3] bg-gradient-to-br from-sand/60 to-cream">
                  {product.img ? (
                    <Image
                      src={product.img}
                      alt={product.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                      className="object-contain p-4"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs font-semibold text-espresso/30">
                      Sin foto
                    </div>
                  )}
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    {product.isFeatured && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-cream/90 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-tonel backdrop-blur">
                        <Star className="h-3 w-3 fill-amber text-amber" />
                        Destacado
                      </span>
                    )}
                    {!product.isVisible && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-espresso/80 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-cream backdrop-blur">
                        <EyeOff className="h-3 w-3" />
                        Oculto
                      </span>
                    )}
                    {product.isSoldOut && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-terracotta/90 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur">
                        <PackageX className="h-3 w-3" />
                        Agotado
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-xl font-semibold text-tonel">
                        {product.title}
                      </h2>
                      <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wide text-espresso/65">
                        {product.catSlug}
                        {product.options && product.options.length > 0
                          ? ` · ${product.options.length} opciones`
                          : ""}
                      </p>
                    </div>
                    {updating && (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-terracotta-deep" />
                    )}
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-espresso/65">
                    {product.desc}
                  </p>
                  <p className="mt-3 text-sm font-bold text-terracotta-deep">
                    {priceLabel(product)}
                  </p>

                  <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-sand/80 pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        updateProduct.mutate({
                          id: product.id,
                          data: { isVisible: !product.isVisible },
                        })
                      }
                      disabled={updating}
                      className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-2 text-xs font-bold transition disabled:opacity-50 ${
                        product.isVisible
                          ? "border-olive/40 bg-olive/10 text-tonel hover:bg-olive/20"
                          : "border-tonel/15 bg-white text-espresso/75 hover:bg-sand"
                      }`}
                    >
                      {product.isVisible ? (
                        <Eye className="h-4 w-4 shrink-0" />
                      ) : (
                        <EyeOff className="h-4 w-4 shrink-0" />
                      )}
                      {product.isVisible ? "Visible" : "Oculto"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateProduct.mutate({
                          id: product.id,
                          data: { isFeatured: !product.isFeatured },
                        })
                      }
                      disabled={updating}
                      className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-2 text-xs font-bold transition disabled:opacity-50 ${
                        product.isFeatured
                          ? "border-amber/60 bg-amber/15 text-terracotta-deep hover:bg-amber/25"
                          : "border-tonel/15 bg-white text-tonel hover:bg-sand"
                      }`}
                    >
                      <Star
                        className={`h-4 w-4 shrink-0 ${
                          product.isFeatured ? "fill-amber text-amber" : ""
                        }`}
                      />
                      {product.isFeatured ? "Destacado" : "Destacar"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!product.isSoldOut) {
                          setConfirmSoldOut(product);
                          return;
                        }
                        updateProduct.mutate({
                          id: product.id,
                          data: { isSoldOut: false },
                        });
                      }}
                      disabled={updating}
                      className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-2 text-xs font-bold transition disabled:opacity-50 ${
                        product.isSoldOut
                          ? "border-2 border-terracotta-deep bg-terracotta/10 text-terracotta-deep hover:bg-terracotta/15"
                          : "border-tonel/15 bg-white text-tonel hover:bg-sand"
                      }`}
                    >
                      <PackageX className="h-4 w-4 shrink-0" />
                      {product.isSoldOut ? "Agotado" : "Disponible"}
                    </button>

                    <Link
                      href={`/admin/products/edit-product/${product.id}`}
                      className="ml-auto inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full bg-tonel px-3.5 py-2 text-xs font-bold text-cream transition hover:bg-tonel-deep"
                    >
                      <Pencil className="h-4 w-4 shrink-0" />
                      Editar
                    </Link>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(product)}
                      disabled={deleting}
                      className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-terracotta-deep bg-terracotta/5 px-3.5 py-2 text-xs font-bold text-terracotta-deep transition hover:bg-terracotta/15 disabled:opacity-50"
                    >
                      {deleting ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4 shrink-0" />
                      )}
                      Eliminar
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {confirmDelete && (
        <ConfirmDialog
          title="¿Eliminar este producto?"
          message={`"${confirmDelete.title}" dejará de estar en el menú. Tienes unos segundos para deshacerlo; después no podrás recuperarlo. Tus ventas anteriores no se borran.`}
          confirmLabel="Sí, eliminar"
          onCancel={() => setConfirmDelete(null)}
          onConfirm={() => {
            const product = confirmDelete;
            setConfirmDelete(null);
            updateProduct.mutate({
              id: product.id,
              data: { isVisible: false },
              undoTitle: product.title,
            });
          }}
        />
      )}
      {confirmSoldOut && (
        <ConfirmDialog
          title="¿Marcar como agotado?"
          message={`"${confirmSoldOut.title}" se seguirá viendo en el menú, pero nadie podrá pedirlo hasta que lo marques disponible otra vez.`}
          confirmLabel="Sí, marcar agotado"
          onCancel={() => setConfirmSoldOut(null)}
          onConfirm={() => {
            const product = confirmSoldOut;
            setConfirmSoldOut(null);
            updateProduct.mutate({
              id: product.id,
              data: { isSoldOut: true },
            });
          }}
        />
      )}
    </div>
  );
};

export default AdminProductsPage;
