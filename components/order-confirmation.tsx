"use client";

import { stripePendingOrderKey } from "@/components/checkout-form";
import { formatPrice } from "@/lib/format-price";
import { stripeCheckoutUrl } from "@/lib/stripe-checkout";
import { useInfiniteProductsQuery } from "@/store/product";
import { useOrderQuery } from "@/store/order";
import { AlertCircle, Check, CheckCircle2, Clock3, MapPin, Package, PackageCheck, ShoppingBag, Store, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import type { OrderDetail, OrderEvent, OrderStatus } from "@/store/types/order";

const statusText: Record<string, string> = {
  pending_payment: "Awaiting payment",
  pending_acceptance: "Awaiting shop acceptance",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready for collection",
  out_for_delivery: "Out for delivery",
  completed: "Completed",
  cancelled: "Cancelled",
  expired: "Expired",
};

function getProgressIndex(status: OrderStatus) {
  if (status === "pending_payment" || status === "pending_acceptance" || status === "confirmed") return 1;
  if (status === "preparing") return 2;
  if (status === "ready" || status === "out_for_delivery") return 3;
  if (status === "completed") return 4;
  return -1;
}

function shortDate(value?: string | null) {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toLocaleString("en-AU", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Australia/Adelaide",
  });
}

function eventDate(events: OrderEvent[], statuses: OrderStatus[]) {
  return events.find((event) => event.toStatus && statuses.includes(event.toStatus))?.createdAt;
}

function OrderProgress({ order }: { order: OrderDetail }) {
  const delivery = order.fulfilment === "delivery";
  const { status } = order;
  const events = order.events ?? [];
  const activeIndex = getProgressIndex(status);
  const terminal = status === "cancelled" || status === "expired";
  const labels = [
    "Order placed",
    status === "pending_payment" ? "Payment" : status === "pending_acceptance" ? "Shop confirmation" : "Accepted",
    "In progress",
    delivery ? status === "ready" ? "Ready to dispatch" : "On the way" : "Ready to collect",
    delivery ? "Delivered" : "Collected",
  ];
  const icons = [Package, CheckCircle2, ShoppingBag, delivery ? Truck : Store, PackageCheck];
  const dates = [
    order.createdAt,
    eventDate(events, ["confirmed", "preparing", "ready", "out_for_delivery", "completed"]),
    eventDate(events, ["preparing", "ready", "out_for_delivery", "completed"]),
    eventDate(events, delivery ? ["ready", "out_for_delivery", "completed"] : ["ready", "completed"]),
    eventDate(events, ["completed"]) ?? order.slot.startsAt,
  ];

  return (
    <section className="order-progress-panel" aria-labelledby="order-progress-title">
      <h2 id="order-progress-title" className="sr-only">Order progress</h2>
      {terminal ? (
        <p className="mb-5 flex items-start gap-2 text-sm text-ember" role="status">
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          Progress stopped because this order is {statusText[status]?.toLowerCase() ?? status}.
        </p>
      ) : null}
      <ol className="order-progress-steps">
        {labels.map((label, index) => {
          const complete = index === 0 || (!terminal && (index < activeIndex || status === "completed"));
          const current = !terminal && index === activeIndex;
          const Icon = icons[index];
          return (
            <li key={index} className="order-progress-step" aria-current={current ? "step" : undefined}>
              {index < labels.length - 1 ? <span aria-hidden="true" className={`order-progress-connector ${complete && index < activeIndex ? "is-complete" : ""}`} /> : null}
              <span className={`order-progress-icon ${complete || current ? "is-active" : ""}`}>
                {complete ? <Check aria-hidden="true" className="size-4" /> : <Icon aria-hidden="true" className="size-4" />}
              </span>
              <span className={`order-progress-label ${current || complete ? "is-active" : ""}`}>{label}</span>
              <span className="order-progress-date">{shortDate(dates[index]) ?? (index === activeIndex ? "In progress" : index < activeIndex ? "Complete" : "Expected")}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function OrderProducts({ order }: { order: OrderDetail }) {
  const productsQuery = useInfiniteProductsQuery({ pageSize: 100 });
  const products = productsQuery.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <section className="order-products-panel" aria-labelledby="order-products-title">
      <h2 id="order-products-title" className="order-panel-heading">Products</h2>
      <ul className="order-product-list">
        {order.lines.map((line) => {
          const product = products.find((item) => item.id === line.productId)
            ?? products.find((item) => item.name.toLowerCase() === line.name.toLowerCase());
          const image = line.sourceAssetPath || product?.image || product?.sourceAssetPath;

          return (
            <li key={line.id} className="order-product-row">
              <span className="order-product-image">
                {image ? <Image src={image} alt="" width={52} height={52} unoptimized /> : <Package aria-hidden="true" className="size-5 text-forest" />}
              </span>
              <span className="order-product-copy">
                <span className="order-product-name">{line.name}</span>
                <span className="order-product-meta">{line.unitLabel ? `${line.unitLabel} · ` : ""}Qty {line.quantity}</span>
              </span>
              <span className="order-product-price">{formatPrice(line.lineGrossMinor)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function OrderStatusCard({ order }: { order: OrderDetail }) {
  const { status, paymentStatus } = order;
  const delivery = order.fulfilment === "delivery";
  const shopConfirmed = ["confirmed", "preparing", "ready", "out_for_delivery", "completed"].includes(status);
  const received = status === "pending_payment" || status === "pending_acceptance";
  const stopped = status === "cancelled" || status === "expired";
  const currentStatus = status === "ready" && delivery ? "Ready for dispatch" : statusText[status] ?? status;
  const title = shopConfirmed ? "Order confirmed" : received ? "Order received" : currentStatus;
  const detail = status === "pending_payment"
    ? "Your order is in our system. The shop still needs to record your payment."
    : status === "pending_acceptance"
      ? "Your order has been submitted and is waiting for the shop to accept it."
      : stopped
        ? `This order is ${statusText[status]?.toLowerCase() ?? status}. Contact the shop if you need help.`
        : status === "confirmed"
          ? "The shop has confirmed your order. We’ll keep this page up to date as it moves forward."
          : `The shop has confirmed your order. Current status: ${currentStatus}.`;
  const Icon = stopped ? AlertCircle : shopConfirmed ? CheckCircle2 : received ? Clock3 : PackageCheck;
  const tone = stopped ? "is-stopped" : shopConfirmed ? "is-confirmed" : "is-pending";

  return (
    <section className={`order-status-summary ${tone}`} role="status" aria-live="polite">
      <div className="order-status-summary-top">
        <div>
          <p className="order-section-eyebrow">Order status</p>
          <p className="order-reference">Order ID: #{order.number}</p>
        </div>
        <span className="order-status-chip">
          <Icon aria-hidden="true" className="size-4" /> {currentStatus}
        </span>
      </div>
      <h2 className="sr-only">{title}</h2>
      <p className="order-status-detail">{detail}</p>
      <p className="order-payment-chip">
        <span className={`order-payment-dot ${paymentStatus === "paid" ? "is-paid" : ""}`} aria-hidden="true" />
        Payment: {paymentStatus.replaceAll("_", " ")}
      </p>
    </section>
  );
}

export function OrderConfirmation({ orderId, paymentReturn }: { orderId: string; paymentReturn?: "success" | "cancel" }) {
  const orderQuery = useOrderQuery(orderId, Boolean(paymentReturn));
  const order = orderQuery.data;
  const checkoutUrl = stripeCheckoutUrl(order?.latestPaymentAttempt?.checkoutUrl);

  useEffect(() => {
    if (!order || !checkoutUrl || order.status !== "pending_payment") return;
    try {
      if (sessionStorage.getItem(stripePendingOrderKey) === order.id) {
        sessionStorage.removeItem(stripePendingOrderKey);
        window.location.assign(checkoutUrl);
      }
    } catch { /* The payment link remains visible below. */ }
  }, [checkoutUrl, order]);

  if (!orderId) return <p className="text-ink/70">No order was selected. <Link className="link" href="/shop">Return to the shop</Link>.</p>;
  if (orderQuery.isPending) return <p role="status" className="text-ink/60">Loading the order from the shop…</p>;
  if (orderQuery.isError || !order) return <div className="grid gap-4"><p role="alert" className="text-ember">We couldn’t verify order {orderId}. Please check again before placing another order.</p><button className="link w-fit" type="button" onClick={() => void orderQuery.refetch()}>Check order status again</button></div>;

  return (
    <div className="order-confirmation">
      {paymentReturn === "success" && order.status === "pending_payment" ? <p className="mb-4 flex items-start gap-2 rounded-sm border border-line bg-paper p-4 text-sm leading-6 text-ink/75" role="status"><Clock3 aria-hidden="true" className="mt-1 size-4 shrink-0 text-forest" />You returned from Stripe. Payment is only confirmed when the shop records it below.</p> : null}
      {paymentReturn === "cancel" ? <p className="mb-4 flex items-start gap-2 rounded-sm border border-line bg-paper p-4 text-sm leading-6 text-ink/75" role="status"><AlertCircle aria-hidden="true" className="mt-1 size-4 shrink-0 text-ember" />Payment was cancelled before completion. Your order status is shown below; if the Stripe session is still open, you can continue payment.</p> : null}
      <OrderStatusCard order={order} />
      <OrderProgress order={order} />
      <OrderProducts order={order} />
      {order.status === "pending_payment" && (!order.latestPaymentAttempt || order.latestPaymentAttempt.status === "creating") ? <p className="mt-3 text-ink/70" role="status">The payment session is being prepared. This page checks for updates automatically while it is creating.</p> : null}
      {order.status === "pending_payment" && order.latestPaymentAttempt?.status === "open" && !checkoutUrl ? <p className="mt-3 text-ember" role="alert">The backend has not provided a Stripe checkout link. Contact the shop with your order reference.</p> : null}
      {order.status === "pending_payment" && paymentReturn === "success" ? <p className="mt-3 text-ink/70" role="status">Waiting for the shop to confirm payment. This page checks for updates automatically.</p> : null}
      {order.status === "pending_payment" && checkoutUrl && paymentReturn !== "success" ? <a className="btn mt-5 inline-flex" href={checkoutUrl}>Continue to Stripe payment</a> : null}
      {order.status === "pending_payment" && ["failed", "retryable"].includes(order.latestPaymentAttempt?.status ?? "") ? <p className="mt-3 text-ember" role="alert">The payment session could not be created. Please contact the shop with your order reference so the shop can help complete your payment.</p> : null}
      <div className="order-details-grid">
        <section className="order-detail-panel" aria-labelledby="order-delivery-title">
          <h2 id="order-delivery-title" className="order-panel-heading">{order.fulfilment === "collect" ? "Collection details" : "Delivery details"}</h2>
          <div className="order-detail-copy">
            <p className="font-medium text-ink">{order.contact.name}</p>
            <p>{order.contact.email}<br />{order.contact.phone}</p>
            {order.fulfilment === "delivery" && order.address ? (
              <p className="flex items-start gap-2"><MapPin aria-hidden="true" className="mt-1 size-4 shrink-0 text-forest" />{order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ""}, {order.address.suburb} {order.address.state} {order.address.postcode}</p>
            ) : null}
            <p className="order-slot-note">{order.fulfilment === "collect" ? "Collection" : "Delivery"} window<br />{new Date(order.slot.startsAt).toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short", timeZone: "Australia/Adelaide" })}{order.slot.endsAt ? ` – ${new Date(order.slot.endsAt).toLocaleTimeString("en-AU", { hour: "2-digit", minute: "2-digit", timeZone: "Australia/Adelaide" })}` : ""}</p>
          </div>
        </section>
        <section className="order-detail-panel order-total-panel" aria-labelledby="order-total-title">
          <h2 id="order-total-title" className="order-panel-heading">Payment summary</h2>
          <dl className="order-total-list">
            <dt>Products</dt><dd>{formatPrice(order.goodsSubtotalMinor)}</dd>
            <dt>Delivery</dt><dd>{formatPrice(order.shippingMinor)}</dd>
            <dt>Tax included</dt><dd>{formatPrice(order.taxTotalMinor)}</dd>
            <dt className="order-total-label">Total</dt><dd className="order-total-value">{formatPrice(order.grandTotalMinor)} {order.currency}</dd>
          </dl>
        </section>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-5"><button type="button" className="btn" onClick={() => void orderQuery.refetch()}>Refresh status</button></div>
    </div>
  );
}
