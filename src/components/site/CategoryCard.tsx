import type { Category } from "@/data/categories";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const accents = {
  terracotta: {
    circle: "group-hover:bg-terracotta-deep",
  },
  olive: {
    circle: "group-hover:bg-olive",
  },
  amber: {
    circle: "group-hover:bg-amber group-hover:text-espresso",
  },
} as const;

const CategoryCard = ({ category }: { category: Category }) => {
  const accent = accents[category.accent];

  return (
    <Link
      href={`/menu/${category.slug}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-sand bg-white/60 p-6 transition-colors duration-200 hover:border-sand-deep"
    >
      <div className="relative h-44 sm:h-52">
        <Image
          src={category.img}
          alt={category.title}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-contain"
        />
      </div>

      <div className="relative mt-4 flex flex-1 flex-col">
        <span className="w-fit rounded-md bg-sand/70 px-3 py-1 text-xs font-semibold text-espresso/80">
          {category.kicker}
        </span>
        <h3 className="mt-3 font-display text-3xl font-semibold text-tonel">
          {category.title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-espresso/65">
          {category.description}
        </p>

        <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-tonel">
          Ver {category.title.toLowerCase()}
          <span
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full bg-tonel text-cream transition-colors duration-200 ${accent.circle}`}
          >
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </span>
      </div>
    </Link>
  );
};

export default CategoryCard;
