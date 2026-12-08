import { redirect } from "next/navigation";

export default async function StripeCancelPage({ searchParams }: { searchParams: Promise<{ order_id?: string | string[] }> }) {
  const { order_id: orderId } = await searchParams;
  redirect(typeof orderId === "string" ? `/shop/confirmed?orderId=${encodeURIComponent(orderId)}&paymentReturn=cancel` : "/shop/confirmed");
}
