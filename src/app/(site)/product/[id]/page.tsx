import ProductCard from "@/components/site/ProductCard";
import ProductDetail from "@/components/site/ProductDetail";
import { getCategoryBySlug } from "@/data/categories";
import {
  getProductById,
  getProductsByCategory,
} from "@/lib/products";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const product = await getProductById(id);

  if (!product) {
    return { title: "Producto" };
  }

  return {
    title: product.title,
    description: product.desc,
    openGraph: {
      title: product.title,
      description: product.desc,
      type: "website",
      images: product.img ? [{ url: product.img, alt: product.title }] : undefined,
    },
  };
}

const SingleProductPage = async ({ params }: Props) => {
  const { id } = await params;
  const product = await getProductById(id);

  if (!product) {
    notFound();
  }

  const category = getCategoryBySlug(product.catSlug);
  const related = category
    ? (await getProductsByCategory(category.dbName))
        .filter((item) => item.id !== product.id)
        .slice(0, 3)
    : [];

  return (
    <>
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <nav className="flex flex-wrap items-center gap-2 text-xs font-semibold text-espresso/50">
          <Link href="/" className="transition hover:text-tonel">
            Inicio
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/menu" className="transition hover:text-tonel">
            Menú
          </Link>
          {category && (
            <>
              <span aria-hidden="true">/</span>
              <Link
                href={`/menu/${category.slug}`}
                className="transition hover:text-tonel"
              >
                {category.title}
              </Link>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span className="text-tonel">{product.title}</span>
        </nav>

        <ProductDetail
          product={product}
          category={
            category ? { slug: category.slug, title: category.title } : null
          }
        />
      </section>

      {related.length > 0 && (
        <section className="bg-sand/40 py-10 sm:py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.28em] text-terracotta">
                  <span className="h-px w-10 bg-terracotta/60" />
                  También te puede gustar
                </p>
                <h2 className="mt-3 font-display text-3xl font-semibold text-tonel sm:text-4xl">
                  Más de {category?.title.toLowerCase() ?? "la carta"}
                </h2>
              </div>
              {category && (
                <Link
                  href={`/menu/${category.slug}`}
                  className="hidden rounded-full border border-tonel/20 px-4 py-2 text-sm font-bold text-tonel transition hover:bg-tonel hover:text-cream sm:inline-flex"
                >
                  Ver categoría
                </Link>
              )}
            </div>

            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
};

export default SingleProductPage;
