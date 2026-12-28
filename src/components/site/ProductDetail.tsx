"use client";

import FavoriteButton from "@/components/site/FavoriteButton";
import Price from "@/components/site/Price";
import type { Category } from "@/data/categories";
import type { ProductType } from "@/types/types";
import { ArrowLeft, Banknote, ChefHat, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

const ProductDetail = ({
  product,
  category,
}: {
  product: ProductType;
  category: Pick<Category, "slug" | "title"> | null;
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const options = product.options ?? [];
  const safeIndex = Math.min(selectedIndex, Math.max(0, options.length - 1));
  const selectedOption = options[safeIndex];
  const displayImg = selectedOption?.img ?? product.img;

  return (
    <div className="mt-5 grid items-start gap-8 lg:grid-cols-[1.05fr_1fr]">
      <div className="relative aspect-square overflow-hidden rounded-[2.5rem] border border-sand bg-gradient-to-br from-sand/80 via-cream to-sand/40 shadow-soft">
        {displayImg ? (
          <Image
            key={displayImg}
            src={displayImg}
            alt={selectedOption?.img ? `${product.title} — ${selectedOption.title}` : product.title}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-contain p-6 sm:p-10"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm font-semibold text-espresso/40">
            Foto próximamente
          </div>
        )}

        {product.isFeatured && (
          <span className="absolute left-5 top-5 inline-flex items-center gap-1.5 rounded-full bg-cream/90 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-tonel shadow-sm backdrop-blur">
            <Star className="h-3 w-3 fill-amber text-amber" />
            Favorito de la casa
          </span>
        )}
        {product.isSoldOut && (
          <span className="absolute inset-x-5 bottom-5 rounded-full bg-terracotta/95 px-4 py-2 text-center text-xs font-bold uppercase tracking-wide text-white shadow-sm backdrop-blur">
            Agotado por hoy
          </span>
        )}
      </div>

      <div className="lg:py-2">
        <div className="flex flex-wrap items-center gap-2">
          {category && (
            <Link
              href={`/menu/${category.slug}`}
              className="rounded-full bg-tonel/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-tonel transition hover:bg-tonel/15"
            >
              {category.title}
            </Link>
          )}
          <span
            className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide ${
              product.isSoldOut
                ? "bg-terracotta/10 text-terracotta-deep"
                : "bg-olive/10 text-olive"
            }`}
          >
            {product.isSoldOut ? "Agotado por hoy" : "Hecho al momento"}
          </span>
        </div>

        <div className="mt-4 flex items-start justify-between gap-4">
          <h1 className="text-balance font-display text-4xl font-semibold leading-[1.05] text-tonel sm:text-5xl">
            {product.title}
          </h1>
          <FavoriteButton
            productId={product.id}
            productTitle={product.title}
            className="mt-1 shrink-0"
          />
        </div>
        <p className="mt-4 text-pretty text-base leading-relaxed text-espresso/70">
          {product.desc}
        </p>

        <Price
          product={product}
          selectedIndex={safeIndex}
          onSelectedIndexChange={setSelectedIndex}
        />

        <div className="mt-6 grid gap-3 border-t border-sand pt-5 sm:grid-cols-2">
          <div className="flex items-start gap-3 rounded-2xl bg-white/60 p-4">
            <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-olive" />
            <div>
              <p className="text-sm font-bold text-tonel">Pago en efectivo</p>
              <p className="mt-1 text-xs leading-relaxed text-espresso/60">
                Sin tarjetas. Pagas al recoger tu pedido.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-2xl bg-white/60 p-4">
            <ChefHat className="mt-0.5 h-5 w-5 shrink-0 text-terracotta" />
            <div>
              <p className="text-sm font-bold text-tonel">Preparado al momento</p>
              <p className="mt-1 text-xs leading-relaxed text-espresso/60">
                Ingredientes frescos y recetas de familia.
              </p>
            </div>
          </div>
        </div>

        <Link
          href="/menu"
          className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-tonel transition hover:text-terracotta"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al menú
        </Link>
      </div>
    </div>
  );
};

export default ProductDetail;
