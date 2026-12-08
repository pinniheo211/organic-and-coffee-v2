"use client";

import { CafeMenuNav } from "@/components/cafe-menu-nav";
import { CafeMenuSectionGrid } from "@/components/cafe-menu-section";
import type { CafeMenuSection } from "@/lib/cafe-menu";
import { useCafeSectionsQuery } from "@/store/product";
import type { CafeSection } from "@/store/types/product";
import { Loader2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

const INITIAL_ITEMS_PER_SECTION = 6;
const ITEMS_PER_LOAD = 6;

function toMenuSections(sections: CafeSection[]): CafeMenuSection[] {
  return sections.map((section) => {
    const id = section.slug || section.id || section.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    return {
      id,
      title: section.title,
      note: section.note,
      imageSrc: section.imageSrc,
      imageAlt: section.imageAlt,
      items: section.items.map((item) => {
        const priceMinor = item.priceMinor ?? (item.price === undefined ? undefined : Math.round(item.price * 100));

        return {
          name: item.name,
          description: item.description,
          price: priceMinor === undefined
            ? undefined
            : `${item.priceMode === "from" ? "from " : ""}${(priceMinor / 100).toFixed(2)}`,
          imageSrc: item.imageSrc,
          dietary: item.dietaryJson,
        };
      }),
    };
  });
}

export function CafeMenuCatalog({ sidebar }: { sidebar: ReactNode }) {
  const { data, isError, isLoading } = useCafeSectionsQuery();
  const [itemsPerSection, setItemsPerSection] = useState(INITIAL_ITEMS_PER_SECTION);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const sections = useMemo(() => {
    return data ? toMenuSections(data) : [];
  }, [data]);
  const hasMore = sections.some((section) => section.items.length > itemsPerSection);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || !hasMore) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setItemsPerSection((current) => current + ITEMS_PER_LOAD);
        }
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore]);

  return (
    <>
      {isError ? (
        <p className="mb-4 text-sm text-ember" role="alert">
          Couldn’t load the café menu. Please try again later.
        </p>
      ) : null}
      {isLoading && !data ? (
        <p className="flex min-h-24 items-center justify-center gap-2 text-sm text-ink/60" role="status">
          <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Loading café menu
        </p>
      ) : sections.length ? <CafeMenuNav sections={sections} /> : data ? (
        <p className="py-12 text-sm text-ink/60">There are no café menu sections available.</p>
      ) : null}
      <div className="grid gap-12 py-12 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-20 md:py-16">
        <aside data-reveal-group className="h-fit md:sticky md:top-24">{sidebar}</aside>
        <div className="min-w-0">
          {sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-title`}
              className="scroll-mt-16 border-t border-line py-8 first:border-t-0 first:pt-0 md:py-10"
            >
              <div data-pair className="mb-5 grid items-center gap-4 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-6">
                {section.imageSrc ? (
                  <div className="relative aspect-[4/3] overflow-hidden bg-recess">
                    <Image
                      src={section.imageSrc}
                      alt={section.imageAlt ?? ""}
                      fill
                      sizes="(min-width: 640px) 8.5rem, 100vw"
                      className="object-cover"
                    />
                  </div>
                ) : null}
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h2 id={`${section.id}-title`} className="font-serif text-3xl tracking-[-0.025em] md:text-4xl">
                    {section.title}
                  </h2>
                  {section.note ? <p className="text-sm text-ink/55">{section.note}</p> : null}
                </div>
              </div>
              <CafeMenuSectionGrid section={{ ...section, items: section.items.slice(0, itemsPerSection) }} />
            </section>
          ))}
          {hasMore ? <div ref={loadMoreRef} className="min-h-12" aria-hidden="true" /> : null}
        </div>
      </div>
    </>
  );
}
