import { getProductPriceLabel } from "@/lib/product-price";
import type { ProductType } from "@/types/types";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import FavoriteButton from "./FavoriteButton";

type Props = {
  product: ProductType;
  priority?: boolean;
};

const ProductCard = ({ product, priority = false }: Props) => {
  return (
    <article
      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border border-sand bg-white/70 transition-colors duration-200 hover:border-sand-deep ${
        product.isSoldOut ? "opacity-80" : ""
      }`}
    >
      <FavoriteButton
        productId={product.id}
        productTitle={product.title}
        className="absolute right-4 top-4 z-10"
      />
      <Link href={`/product/${product.id}`} className="flex h-full flex-col">
        <div className="relative aspect-[4/3] overflow-hidden bg-sand/40">
          {product.img ? (
            <Image
              src={product.img}
              alt={product.title}
              fill
              priority={priority}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-contain p-6"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm font-semibold text-espresso/40">
              Foto próximamente
            </div>
          )}

          {product.isFeatured && (
            <span className="absolute left-4 top-4 rounded-md bg-cream/90 px-3 py-1 text-xs font-semibold text-tonel">
              Favorito
            </span>
          )}

          {product.isSoldOut && (
            <span className="absolute inset-x-4 bottom-4 rounded-lg bg-terracotta-deep px-3 py-1.5 text-center text-xs font-semibold text-white">
              Agotado por hoy
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-6">
          <p className="text-xs font-semibold tracking-wide text-terracotta-deep">
            {product.catSlug}
          </p>
          <h3 className="mt-1.5 font-display text-2xl font-semibold leading-tight text-tonel">
            {product.title}
          </h3>
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-espresso/65">
            {product.desc}
          </p>

          <div className="mt-auto flex items-center justify-between border-t border-sand/80 pt-4">
            <span className="text-base font-semibold tabular-nums text-tonel">
              {getProductPriceLabel(product)}
            </span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-tonel text-cream transition-colors duration-200 group-hover:bg-terracotta-deep">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
};

export default ProductCard;
