import { categories } from "@/data/categories";
import type { ProductType } from "@/types/types";
import { Plus, Search } from "lucide-react";
import Image from "next/image";
import type { RefObject } from "react";
import { useMemo } from "react";

import { formatMoney } from "@/lib/money";
import { getProductUnitPrice } from "@/lib/product-price";

const categoryOrder = new Map(
  categories.map((category, index) => [category.dbName, index])
);

type CatalogPanelProps = {
  products: ProductType[];
  search: string;
  onSearchChange: (value: string) => void;
  activeCategory: string;
  onCategoryChange: (category: string) => void;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onAddProduct: (product: ProductType) => void;
  searchRef: RefObject<HTMLInputElement | null>;
};

export const CatalogPanel = ({
  products,
  search,
  onSearchChange,
  activeCategory,
  onCategoryChange,
  isLoading,
  isError,
  onRetry,
  onAddProduct,
  searchRef,
}: CatalogPanelProps) => {
  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products
      .filter((product) => {
        const matchesCategory =
          activeCategory === "Todo" || product.catSlug === activeCategory;
        const matchesSearch =
          !term ||
          product.title.toLowerCase().includes(term) ||
          product.desc.toLowerCase().includes(term);
        return matchesCategory && matchesSearch;
      })
      .sort((a, b) => {
        if (a.isSoldOut !== b.isSoldOut) {
          return a.isSoldOut ? 1 : -1;
        }

        const categoryDifference =
          (categoryOrder.get(a.catSlug) ?? 99) -
          (categoryOrder.get(b.catSlug) ?? 99);

        if (categoryDifference !== 0) return categoryDifference;

        return a.title.localeCompare(b.title, "es");
      });
  }, [products, search, activeCategory]);

  return (
    <section className="flex min-h-0 flex-col rounded-2xl border border-sand bg-white/70 p-3">
      <div className="flex shrink-0 items-center gap-2 rounded-xl border border-sand bg-cream/70 px-3 py-2">
        <Search className="h-4 w-4 shrink-0 text-espresso/65" />
        <input
          ref={searchRef}
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Buscar producto..."
          autoFocus
          className="w-full bg-transparent text-sm text-espresso outline-none placeholder:text-espresso/65"
        />
      </div>

      <div className="no-scrollbar mt-2 flex shrink-0 gap-1.5 overflow-x-auto pb-0.5">
        {["Todo", ...categories.map((category) => category.dbName)].map(
          (category) => (
            <button
              key={category}
              type="button"
              onClick={() => onCategoryChange(category)}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                activeCategory === category
                  ? "bg-tonel text-cream"
                  : "border border-tonel/15 bg-white text-tonel hover:bg-sand"
              }`}
            >
              {category}
            </button>
          )
        )}
      </div>

      <div className="mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
        {isError ? (
          <div className="rounded-xl border border-terracotta/20 bg-terracotta/5 px-4 py-6 text-center">
            <p className="text-sm font-semibold text-terracotta-deep">
              No se pudieron cargar los productos.
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 rounded-full bg-tonel px-4 py-2 text-xs font-bold text-cream"
            >
              Reintentar
            </button>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="h-[136px] animate-pulse rounded-xl bg-sand/60 sm:h-[74px]"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <p className="rounded-xl border border-dashed border-sand-deep px-4 py-6 text-center text-sm text-espresso/65">
            No encontramos productos con esa búsqueda.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => onAddProduct(product)}
                disabled={product.isSoldOut}
                className="group flex min-w-0 flex-col gap-2 overflow-hidden rounded-xl border border-sand bg-white p-2 text-left transition hover:border-terracotta/40 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:border-sand disabled:hover:shadow-none sm:flex-row sm:items-center"
              >
                <div className="relative h-20 w-full shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-sand/60 to-cream sm:h-14 sm:w-14">
                  {product.img ? (
                    <Image
                      src={product.img}
                      alt={product.title}
                      fill
                      sizes="(max-width: 639px) 160px, 56px"
                      className="object-contain p-1.5 transition group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[9px] font-semibold text-espresso/65">
                      Sin foto
                    </div>
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="line-clamp-2 text-xs font-bold leading-tight text-tonel sm:text-[11px]">
                    {product.title}
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-1">
                    <p className="whitespace-nowrap text-sm font-bold text-terracotta-deep sm:text-xs">
                      {formatMoney(getProductUnitPrice(product))}
                    </p>
                    {product.isSoldOut ? (
                      <span className="shrink-0 rounded-full bg-terracotta/10 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-terracotta-deep">
                        Agotado
                      </span>
                    ) : product.options && product.options.length > 0 ? (
                      <span className="shrink-0 rounded-full bg-sand px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-espresso/65">
                        Opc.
                      </span>
                    ) : (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-terracotta/10 text-terracotta-deep">
                        <Plus className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
