"use client";

import Link from "next/link";
import { Activity, AlertCircle, ArrowLeft, CalendarDays, CheckCircle2, Clock3, CreditCard, Loader2, MapPin, Package, PackageCheck, RefreshCw, ShoppingBag, Truck, XCircle } from "lucide-react";
import { formatPrice } from "@/lib/format-price";
import { ApiError } from "@/store";
import { useOrderQuery } from "@/store/order";
import type { OrderEvent, OrderStatus } from "@/store/types/order";

const statusLabels: Record<OrderStatus, string> = {
  pending_payment: "Awaiting payment",
  pending_acceptance: "Awaiting shop confirmation",
  confirmed: "Confirmed",
  preparing: "Being prepared",
  ready: "Ready for collection",
  out_for_delivery: "Out for delivery",
  completed: "Completed",
  cancelled: "Cancelled",
  expired: "Expired",
};

const paymentLabels: Record<string, string> = {
  pending: "Payment pending",
  pending_payment: "Unpaid",
  unpaid: "Unpaid",
  not_paid: "Unpaid",
  paid: "Paid",
  collected: "Payment received",
  authorized: "Payment authorized",
  processing: "Payment processing",
  failed: "Payment failed",
  refunded: "Refunded",
  partially_refunded: "Partially refunded",
  requires_action: "Payment action required",
};

function formatDate(value?: string | null) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short", timeZone: "Australia/Adelaide" });
}

function readableStatus(status?: string | null) {
  if (!status) return "Order update";
  return statusLabels[status as OrderStatus] ?? status.replaceAll("_", " ");
}

function eventLabel(event: OrderEvent) {
  if (event.toStatus) return readableStatus(event.toStatus);
  const type = event.eventType.toLowerCase();
  const status = Object.keys(statusLabels).find((value) => type.includes(value));
  if (status) return readableStatus(status);
  const labels: Record<string, string> = {
    order_created: "Order placed",
    payment_collected: "Payment received",
    payment_received: "Payment received",
    order_cancelled: "Order cancelled",
  };
  return labels[type] ?? "Order update";
}

function paymentLabel(status: string) {
  return paymentLabels[status] ?? status.replaceAll("_", " ");
}

function statusIcon(status: OrderStatus) {
  switch (status) {
    case "pending_payment":
      return CreditCard;
    case "pending_acceptance":
      return Clock3;
    case "confirmed":
    case "completed":
      return CheckCircle2;
    case "preparing":
      return ShoppingBag;
    case "ready":
      return PackageCheck;
    case "out_for_delivery":
      return Truck;
    case "cancelled":
    case "expired":
      return XCircle;
    default:
      return Package;
  }
}

export function OrderTrackingDetails({ orderId }: { orderId: string }) {
  const query = useOrderQuery(orderId);
  const order = query.data;

  if (query.isPending) {
    return (
      <div className="flex items-center justify-center gap-3 py-20 text-ink/65" role="status">
        <Loader2 aria-hidden="true" className="size-5 animate-spin text-forest" />
        <span>Loading order details…</span>
      </div>
    );
  }

  if (query.isError || !order) {
    const notFound = query.error instanceof ApiError && query.error.status === 404;
    return (
      <div className="grid gap-4 border border-line bg-white p-6" role="alert">
        <p className="flex items-start gap-2 text-sm leading-6 text-ember">
          <AlertCircle aria-hidden="true" className="mt-1 size-4 shrink-0" />
          {notFound
            ? "This order could not be found, or you do not have permission to view it."
            : "We couldn’t load this order. Please try again."}
        </p>
        {!notFound ? (
          <button className="btn inline-flex w-fit items-center gap-2" type="button" onClick={() => void query.refetch()}>
            <RefreshCw aria-hidden="true" className="size-4" /> Try again
          </button>
        ) : null}
        <Link className="link w-fit" href="/account?tab=orders">Back to order history</Link>
      </div>
    );
  }

  const events = [...(order.events ?? [])].sort((a, b) => {
    const first = new Date(a.createdAt).getTime();
    const second = new Date(b.createdAt).getTime();
    return (Number.isNaN(first) ? 0 : first) - (Number.isNaN(second) ? 0 : second);
  });
  const address = order.address;
  const fulfilmentText = order.fulfilment === "delivery" ? "Home delivery" : "Store collection";
  const statusTone = order.status === "completed" || order.status === "confirmed" || order.status === "ready"
    ? "bg-forest/10 text-forest"
    : order.status === "cancelled" || order.status === "expired"
      ? "bg-ember/10 text-ember"
      : "bg-recess text-ink";
  const CurrentStatusIcon = statusIcon(order.status);

  return (
    <div className="grid gap-7">
      <Link href="/account?tab=orders" className="link inline-flex w-fit items-center gap-2 text-sm">
        <ArrowLeft aria-hidden="true" className="size-4" /> Back to orders
      </Link>

      <section className="border border-line bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-ink/55">Order number</p>
            <h2 className="mt-1 font-serif text-2xl">#{order.number}</h2>
          </div>
          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ${statusTone}`} role="status">
            <CurrentStatusIcon aria-hidden="true" className="size-4" />
            {readableStatus(order.status)}
          </span>
        </div>

        <div className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
          <p className="flex items-start gap-3 text-sm text-ink/75">
            <CalendarDays aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-forest" />
            <span><span className="block text-xs text-ink/55">Placed on</span>{formatDate(order.createdAt)}</span>
          </p>
          <p className="flex items-start gap-3 text-sm text-ink/75">
            <CreditCard aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-forest" />
            <span><span className="block text-xs text-ink/55">Payment</span>{paymentLabel(order.paymentStatus)}</span>
          </p>
        </div>
      </section>

      <section className="border border-line bg-white p-5 sm:p-7" aria-labelledby="order-timeline-title">
        <h2 id="order-timeline-title" className="flex items-center gap-2 font-serif text-2xl"><Activity aria-hidden="true" className="size-5 text-forest" /> Order progress</h2>
        {events.length > 0 ? (
          <ol className="mt-6">
            {events.map((event, index) => (
              <li key={event.id ?? `${event.createdAt}-${event.eventType}-${index}`} className="relative flex gap-4 pb-6 last:pb-0">
                {index < events.length - 1 ? <span aria-hidden="true" className="absolute bottom-0 left-[0.6875rem] top-6 w-px bg-line" /> : null}
                <span className="relative z-10 grid size-6 shrink-0 place-items-center rounded-full bg-sage text-forest">
                  {event.toStatus
                    ? (() => {
                        const EventIcon = statusIcon(event.toStatus);
                        return <EventIcon aria-hidden="true" className="size-3.5" />;
                      })()
                    : event.eventType.toLowerCase().includes("payment")
                      ? <CreditCard aria-hidden="true" className="size-3.5" />
                      : <Package aria-hidden="true" className="size-3.5" />}
                </span>
                <div className="min-w-0 pt-0.5">
                  <p className="font-medium">{eventLabel(event)}</p>
                  <p className="mt-1 text-xs text-ink/55">{formatDate(event.createdAt)}</p>
                  {event.reason ? <p className="mt-2 text-sm leading-6 text-ink/70">{event.reason}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-sm leading-6 text-ink/65">No progress updates yet. Current status: {readableStatus(order.status)}.</p>
        )}
      </section>

      <section className="grid gap-7 md:grid-cols-2">
        <div className="border border-line bg-white p-5 sm:p-7">
          <h2 className="flex items-center gap-2 font-serif text-2xl"><Package aria-hidden="true" className="size-5 text-forest" /> Items</h2>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {order.lines.map((line) => (
              <li key={line.id} className="flex justify-between gap-4 py-3 text-sm">
                <span className="min-w-0">{line.name} <span className="text-ink/55">× {line.quantity}</span></span>
                <span className="shrink-0 font-medium">{formatPrice(line.lineGrossMinor)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-ink/65">Subtotal</dt><dd className="text-right">{formatPrice(order.goodsSubtotalMinor)}</dd>
            <dt className="text-ink/65">Delivery</dt><dd className="text-right">{formatPrice(order.shippingMinor)}</dd>
            <dt className="text-ink/65">Tax</dt><dd className="text-right">{formatPrice(order.taxTotalMinor)}</dd>
            <dt className="mt-2 border-t border-line pt-3 font-serif text-xl">Total</dt>
            <dd className="mt-2 border-t border-line pt-3 text-right font-serif text-xl">{formatPrice(order.grandTotalMinor)} {order.currency}</dd>
          </dl>
        </div>

        <div className="border border-line bg-white p-5 sm:p-7">
          <h2 className="flex items-center gap-2 font-serif text-2xl"><MapPin aria-hidden="true" className="size-5 text-forest" /> {fulfilmentText}</h2>
          <div className="mt-4 border-t border-line pt-4 text-sm leading-6 text-ink/75">
            <p className="font-medium text-ink">{order.contact.name}</p>
            <p>{order.contact.phone}</p>
            {order.fulfilment === "delivery" && address ? (
              <p className="mt-3">{address.line1}{address.line2 ? `, ${address.line2}` : ""}<br />{address.suburb}, {address.state} {address.postcode}</p>
            ) : null}
            <p className="mt-3 text-ink/60">
              {order.fulfilment === "delivery" ? "Estimated delivery window" : "Collection window"}: {formatDate(order.slot.startsAt)}
              {order.slot.endsAt ? ` – ${new Date(order.slot.endsAt).toLocaleTimeString("en-AU", { hour: "2-digit", minute: "2-digit", timeZone: "Australia/Adelaide" })}` : ""}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
