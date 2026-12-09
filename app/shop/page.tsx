import { PageHero } from "@/components/page-hero";
import { ShopCatalog } from "@/components/shop-catalog";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shop online",
  description:
    "A preview of the Organic Market online shop: fruit, vegetables, chilled and frozen foods, bakery and pantry staples, and drinks, for delivery or click and collect.",
};

export default function ShopPage() {
  return (
    <article>
      <PageHero title="Shop online">
        Whole foods from our Adelaide shelves. Choose home delivery or click and collect at
        Adelaide Central Market.
      </PageHero>
      <ShopCatalog />
    </article>
  );
}
