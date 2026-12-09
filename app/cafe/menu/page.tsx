import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/page-hero";
import { CafeMenuCatalog } from "@/components/cafe-menu-catalog";

export const metadata: Metadata = {
  title: "Café menu",
  description:
    "Breakfast, lunch, cakes, organic coffee and drinks at The Organic Market and Café in Adelaide.",
};

export default function CafeMenuPage() {
  return (
    <article>
      <PageHero title="Café menu" eyebrow="The Organic Market and Café">
        Breakfast, lunch and something from the cabinet, with organic coffee and fresh drinks.
        Made for the table in Adelaide.
      </PageHero>

      <div className="mx-auto mt-9 max-w-[76rem] px-5 py-10">
        <CafeMenuCatalog
          sidebar={
            <>
              <p className="eyebrow">Made in the café</p>
              <p className="mt-3 font-serif text-2xl leading-tight">A vegetarian kitchen, using the season as its guide.</p>
              <p className="mt-4 text-sm leading-relaxed text-ink/65">
                Many dishes can be adapted. Ask our team about ingredients and dietary needs.
              </p>
              <Link href="/cafe" className="link mt-5 inline-block text-sm">
                About the café
              </Link>
            </>
          }
        />

        <div className="mt-12">
          <p data-reveal className="border-t border-line pt-5 text-sm leading-relaxed text-ink/60">
            Prices and availability can change; the cake cabinet and seasonal dishes vary. For the
            current selection, dietary questions or takeaway orders, check the live menu or ask us
            at the café.
          </p>
          <div data-reveal className="mt-6 flex flex-wrap gap-3">
            <a className="btn" href="/shop" target="_blank" rel="noreferrer">
              Shop online
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
