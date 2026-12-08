import { redirect } from "next/navigation";

export default async function StripeSuccessPage({ searchParams }: { searchParams: Promise<{ order_id?: string | string[] }> }) {
  const { order_id: orderId } = await searchParams;
  redirect(typeof orderId === "string" ? `/shop/confirmed?orderId=${encodeURIComponent(orderId)}&paymentReturn=success` : "/shop/confirmed");
}
