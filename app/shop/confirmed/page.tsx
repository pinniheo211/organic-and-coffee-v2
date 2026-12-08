import { OrderConfirmation } from "@/components/order-confirmation";
import { BotanicalArt } from "@/components/botanical-art";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Order status",
  description: "Check the current status of your Organic Market order.",
};

export default async function ConfirmedPage({ searchParams }: { searchParams: Promise<{ orderId?: string | string[]; paymentReturn?: string | string[] }> }) {
  const params = await searchParams;
  return (
    <>
      <header className="order-tracking-banner">
        <div className="order-tracking-banner-art" aria-hidden="true">
          <BotanicalArt className="order-tracking-sprig order-tracking-sprig-left" />
          <BotanicalArt variant="coffee" className="order-tracking-sprig order-tracking-sprig-right" />
        </div>
        <p className="order-tracking-breadcrumb">Home <span aria-hidden="true">/</span> Track your order</p>
        <h1 className="font-serif text-4xl tracking-[-0.03em] sm:text-5xl">Track Your Order</h1>
      </header>
      <article className="order-tracking-page mx-auto max-w-5xl px-5 py-10 md:py-14">
        <div>
          <OrderConfirmation orderId={typeof params.orderId === "string" ? params.orderId : ""} paymentReturn={params.paymentReturn === "success" || params.paymentReturn === "cancel" ? params.paymentReturn : undefined} />
        </div>
      </article>
    </>
  );
}
