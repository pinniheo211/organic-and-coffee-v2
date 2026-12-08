import type { Metadata } from "next";
import { OrderTrackingDetails } from "@/components/order-tracking-details";

export const metadata: Metadata = {
  title: "Track your order",
  description: "View your order status and progress.",
};

export default async function OrderTrackingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <article className="mx-auto max-w-5xl px-5 py-12 md:py-20">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-forest">My account</p>
      <h1 className="mt-3 font-serif text-4xl tracking-[-0.03em] sm:text-5xl">Track your order</h1>
      <div className="mt-8">
        <OrderTrackingDetails orderId={id} />
      </div>
    </article>
  );
}
