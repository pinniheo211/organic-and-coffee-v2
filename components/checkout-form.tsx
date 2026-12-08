"use client";

import { useCart } from "@/components/cart-provider";
import { formatPrice } from "@/lib/format-price";
import { address } from "@/lib/site";
import { ApiError } from "@/store";
import { useCartQuery } from "@/store/cart";
import type { User } from "@/store/types/auth";
import { useCreateQuoteMutation, useSlotsQuery, useSubmitOrderMutation, useZonesQuery } from "@/store/order";
import type { CheckoutQuote, FulfilmentSlot, FulfilmentZone, PaymentMethod } from "@/store/types/order";
import { checkoutQuoteInputSchema } from "@/store/validations/order";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

const quoteStorageKey = "organic-market-checkout-quote";
const attemptStorageKey = "organic-market-checkout-attempt";
export const stripePendingOrderKey = "organic-market-stripe-pending-order";
const termsVersion = "demo-1";

type FormErrors = Record<string, string>;
type SubmitAttempt = { quoteId: string; idempotencyKey: string };

function readAttempt(): SubmitAttempt | null {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(attemptStorageKey) || "null");
    if (value && typeof value === "object" && "quoteId" in value && "idempotencyKey" in value &&
      typeof value.quoteId === "string" && typeof value.idempotencyKey === "string") return value as SubmitAttempt;
  } catch { /* Session storage can be unavailable. */ }
  return null;
}

function saveSession(key: string, value: unknown) {
  try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage is optional. */ }
}

function clearSession(key: string) {
  try { sessionStorage.removeItem(key); } catch { /* Storage is optional. */ }
}

function validSlot(slot: FulfilmentSlot) {
  return slot.availableSpots > 0 && new Date(slot.cutoffAt).getTime() > Date.now();
}

function slotDateKey(slot: Pick<FulfilmentSlot, "startsAt" | "timezone">) {
  const parts = new Intl.DateTimeFormat("en-AU", {
    timeZone: slot.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(slot.startsAt));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function formatSlotTime(slot: Pick<FulfilmentSlot, "startsAt" | "endsAt" | "timezone">) {
  return `${new Date(slot.startsAt).toLocaleTimeString("en-AU", { timeZone: slot.timezone, hour: "numeric", minute: "2-digit" })} – ${new Date(slot.endsAt).toLocaleTimeString("en-AU", { timeZone: slot.timezone, hour: "numeric", minute: "2-digit" })}`;
}

function detailErrors(error: ApiError): FormErrors {
  const mapped: FormErrors = {};
  if (!Array.isArray(error.details)) return mapped;
  for (const detail of error.details) {
    if (detail && typeof detail === "object" && "path" in detail && "message" in detail &&
      typeof detail.path === "string" && typeof detail.message === "string") mapped[detail.path] = detail.message;
  }
  return mapped;
}

export function CheckoutForm({ profile }: { profile?: User }) {
  const base = useId();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { lines: localLines } = useCart();
  const cartQuery = useCartQuery();
  const zonesQuery = useZonesQuery();
  const createQuote = useCreateQuoteMutation();
  const submitOrder = useSubmitOrderMutation();
  const [fulfilment, setFulfilment] = useState<"collect" | "delivery">("collect");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("manual");
  const [state, setState] = useState("");
  const [postcode, setPostcode] = useState("");
  const [selectedSlotDate, setSelectedSlotDate] = useState("");
  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [message, setMessage] = useState("");
  const [outcomeUnknown, setOutcomeUnknown] = useState(false);
  const [quoteExpired, setQuoteExpired] = useState(false);
  const [basketNeedsReview, setBasketNeedsReview] = useState(false);
  const [paymentAmountTooLow, setPaymentAmountTooLow] = useState(false);
  const attemptRef = useRef<SubmitAttempt | null>(null);
  const submittingRef = useRef(false);

  const cart = cartQuery.data;
  const zone: FulfilmentZone | undefined = fulfilment === "delivery"
    ? zonesQuery.data?.find((item) => item.postcodes.some((location) => location.state === state && location.postcode === postcode))
    : undefined;
  const slotsQuery = useSlotsQuery(
    fulfilment === "delivery" ? { service: "delivery", zoneId: zone?.id } : { service: "collect" },
    fulfilment === "collect" || Boolean(zone),
  );
  const slots = slotsQuery.data?.filter(validSlot) ?? [];
  const slotDates = [...new Set(slots.map(slotDateKey))].sort();
  const dateSlots = slots.filter((slot) => slotDateKey(slot) === selectedSlotDate);
  const selectedSlot = slots.find((slot) => slot.id === selectedSlotId);
  const deliveryMinimumNotMet = fulfilment === "delivery" && zone && cart && cart.goodsSubtotalMinor < zone.minimumSubtotalMinor;

  useEffect(() => {
    if (!cart) return;
    let restore: ReturnType<typeof setTimeout> | undefined;
    try {
      const stored: unknown = JSON.parse(sessionStorage.getItem(quoteStorageKey) || "null");
      if (stored && typeof stored === "object" && "id" in stored && "cartId" in stored && "cartVersion" in stored &&
        "expiresAt" in stored && "lines" in stored && "totals" in stored && typeof stored.id === "string" &&
        stored.cartId === cart.id && stored.cartVersion === cart.version && typeof stored.expiresAt === "string" &&
        Array.isArray(stored.lines) && stored.totals) {
        const pending = readAttempt()?.quoteId === stored.id;
        if (new Date(stored.expiresAt).getTime() > Date.now() || pending) {
          const restoredQuote = stored as CheckoutQuote;
          restore = setTimeout(() => {
            setQuote(restoredQuote);
            setOutcomeUnknown(pending);
            setQuoteExpired(new Date(restoredQuote.expiresAt).getTime() <= Date.now());
          }, 0);
        }
      }
    } catch { /* Ignore incomplete session data. */ }
    return () => clearTimeout(restore);
  }, [cart]);

  useEffect(() => {
    if (!quote) return;
    const remaining = new Date(quote.expiresAt).getTime() - Date.now();
    const timeout = setTimeout(() => {
      setQuoteExpired(true);
      if (outcomeUnknown) {
        setMessage("This quote expired while the order result was unclear. Contact the shop with your quote ID before starting another checkout.");
      } else if (submitOrder.isPending) {
        // Keep the quote visible until the in-flight request has a known result.
      } else {
        setQuote(null);
        setMessage("This quote has expired. Review current prices and availability again.");
        setBasketNeedsReview(true);
        clearSession(quoteStorageKey);
      }
    }, Math.max(0, remaining));
    return () => clearTimeout(timeout);
  }, [quote, outcomeUnknown, submitOrder.isPending]);

  function clearReview() {
    setQuote(null);
    setQuoteExpired(false);
    setOutcomeUnknown(false);
    setErrors({});
    setMessage("");
    setBasketNeedsReview(false);
    setPaymentAmountTooLow(false);
    attemptRef.current = null;
    clearSession(quoteStorageKey);
    clearSession(attemptStorageKey);
  }

  async function onReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cart || localLines.length || !selectedSlot) return;
    const form = new FormData(event.currentTarget);
    const input = {
      contact: {
        name: String(form.get("name") ?? "").trim(),
        email: String(form.get("email") ?? "").trim(),
        phone: String(form.get("phone") ?? "").trim(),
      },
      fulfilment,
      slotId: selectedSlot.id,
      paymentMethod,
      acceptedTerms: form.get("acceptedTerms") === "on",
      termsVersion,
      note: String(form.get("note") ?? "").trim() || null,
      ...(fulfilment === "delivery" ? { address: {
        line1: String(form.get("line1") ?? "").trim(),
        line2: String(form.get("line2") ?? "").trim() || null,
        suburb: String(form.get("suburb") ?? "").trim(),
        state,
        postcode,
        country: "AU" as const,
      } } : {}),
    };
    const parsed = checkoutQuoteInputSchema.safeParse(input);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [issue.path.join("."), issue.message])));
      setMessage("Check the highlighted fields before requesting a quote.");
      return;
    }
    if (fulfilment === "delivery" && (!zone || deliveryMinimumNotMet)) {
      setMessage("Delivery is unavailable for this address or basket subtotal.");
      return;
    }
    setErrors({});
    setMessage("");
    setBasketNeedsReview(false);
    try {
      const result = await createQuote.mutateAsync(parsed.data);
      setQuote(result);
      setQuoteExpired(false);
      setPaymentAmountTooLow(false);
      saveSession(quoteStorageKey, result);
      clearSession(attemptStorageKey);
      attemptRef.current = null;
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(detailErrors(error));
        if (error.code === "PAYMENT_AMOUNT_TOO_LOW") {
          setPaymentAmountTooLow(true);
          setBasketNeedsReview(true);
          setMessage("Card payments must total at least A$0.50. Return to your basket to adjust your order.");
        } else {
          setMessage(error.code === "OUT_OF_STOCK" ? `${error.message} Update your basket before trying again.` : error.message);
        }
      } else setMessage("The quote could not be created. Please try again.");
      if (error instanceof ApiError && ["OUT_OF_STOCK", "CART_MODIFIED"].includes(error.code ?? "")) {
        setBasketNeedsReview(true);
        void queryClient.invalidateQueries({ queryKey: ["cart"] });
      }
      if (error instanceof ApiError && ["SLOT_FULL", "SLOT_UNAVAILABLE"].includes(error.code ?? "")) {
        setSelectedSlotId("");
        void queryClient.invalidateQueries({ queryKey: ["fulfilment", "slots"] });
      }
    }
  }

  async function onPlaceOrder() {
    if (!quote || submitOrder.isPending || submittingRef.current) return;
    if (quote.paymentMethod === "stripe" && quote.totals.grandTotalMinor < 50) {
      setMessage("Card payments must total at least A$0.50. Return to your basket to adjust your order.");
      return;
    }
    if (new Date(quote.expiresAt).getTime() <= Date.now()) {
      if (outcomeUnknown) {
        setMessage("The result of the previous submit is unknown. Contact the shop with your quote ID before starting another checkout.");
        return;
      }
      setQuote(null);
      setMessage("This quote has expired. Create a new quote and review it again.");
      clearSession(quoteStorageKey);
      return;
    }
    const existing = attemptRef.current ?? readAttempt();
    const attempt = existing?.quoteId === quote.id ? existing : { quoteId: quote.id, idempotencyKey: crypto.randomUUID() };
    attemptRef.current = attempt;
    saveSession(attemptStorageKey, attempt);
    submittingRef.current = true;
    setMessage("");
    try {
      const order = await submitOrder.mutateAsync(attempt);
      const orderId = order.orderId;
      clearSession(attemptStorageKey);
      clearSession(quoteStorageKey);
      attemptRef.current = null;
      setOutcomeUnknown(false);
      if (quote.paymentMethod === "stripe") {
        saveSession(stripePendingOrderKey, orderId);
      }
      router.push(`/shop/confirmed?orderId=${encodeURIComponent(orderId)}`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 422) setErrors(detailErrors(error));
      const code = error instanceof ApiError ? error.code : undefined;
      if (code === "PAYMENT_AMOUNT_TOO_LOW") {
        setPaymentAmountTooLow(true);
        setBasketNeedsReview(true);
        setMessage("Card payments must total at least A$0.50. Return to your basket to adjust your order.");
        return;
      }
      if (code === "QUOTE_EXPIRED" || code === "CART_MODIFIED" || code === "OUT_OF_STOCK" || code === "SLOT_FULL" || code === "SLOT_UNAVAILABLE") {
        clearReview();
        if (code === "QUOTE_EXPIRED") setBasketNeedsReview(true);
        setMessage(`${error instanceof Error ? error.message : "Checkout changed."} ${code === "OUT_OF_STOCK" || code === "CART_MODIFIED" ? "Review your basket before creating a new quote." : code === "SLOT_FULL" || code === "SLOT_UNAVAILABLE" ? "Choose another time and create a new quote." : "Create a new quote and review it again."}`);
        if (code === "CART_MODIFIED" || code === "OUT_OF_STOCK") {
          setBasketNeedsReview(true);
          void queryClient.invalidateQueries({ queryKey: ["cart"] });
        }
        if (code === "SLOT_FULL" || code === "SLOT_UNAVAILABLE") {
          setSelectedSlotId("");
          void queryClient.invalidateQueries({ queryKey: ["fulfilment", "slots"] });
        }
      } else if (!(error instanceof ApiError) || error.status >= 500 || code === "QUOTE_ALREADY_USED") {
        setOutcomeUnknown(true);
        setMessage("We could not confirm whether the order was created. Retry this same request; do not start a new checkout.");
      } else {
        setMessage(error.message);
      }
    } finally {
      submittingRef.current = false;
    }
  }

  if (cartQuery.isPending) return <p role="status" className="text-ink/60">Loading your basket…</p>;
  if (cartQuery.isError || !cart) return <p role="alert" className="text-ember">We couldn’t load your basket. Refresh and try again.</p>;
  if (localLines.length) return (
    <div className="grid gap-4" role="alert">
      <p className="text-ember">This browser has local {localLines.some((line) => "kind" in line && line.kind === "cafe") ? "café" : "shop"} items that are not in the server basket. They cannot be included in this checkout yet.</p>
      <Link className="link w-fit" href="/shop/basket">Review the server basket</Link>
    </div>
  );
  if (!cart.lines.length) return <p className="text-ink/70">Your server basket is empty. <Link className="link" href="/shop">Browse the shop</Link>.</p>;

  if (quote) return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <section aria-labelledby={`${base}-review`} className="border border-line bg-white p-5 sm:p-8">
        <p className="eyebrow">Step 2 of 2</p>
        <h2 id={`${base}-review`} className="mt-3 font-serif text-3xl text-balance">Review your order</h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/65 text-pretty">
          These prices come from the shop. Check the details before placing your order.
        </p>

        <dl className="mt-8 grid gap-6 border-y border-line py-7 sm:grid-cols-2">
          <div>
            <dt className="eyebrow">Contact</dt>
            <dd className="mt-2 text-sm leading-6 text-ink/80">
              <span className="block font-medium text-ink">{quote.contact.name}</span>
              <span className="block">{quote.contact.email}</span>
              <span className="block">{quote.contact.phone}</span>
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Fulfilment</dt>
            <dd className="mt-2 text-sm leading-6 text-ink/80">
              <span className="block font-medium text-ink">{quote.fulfilment === "collect" ? "Click and collect" : "Home delivery"}</span>
              <span className="block">{quote.fulfilment === "collect" ? address.full : `${quote.address?.line1}, ${quote.address?.suburb} ${quote.address?.state} ${quote.address?.postcode}`}</span>
              <span className="mt-1 block">{new Date(quote.slot.startsAt).toLocaleString("en-AU", { timeZone: "Australia/Adelaide", dateStyle: "medium", timeStyle: "short" })} Adelaide time</span>
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="eyebrow">Payment</dt>
            <dd className="mt-2 text-sm text-ink/80">{quote.paymentMethod === "manual" ? "Manual payment · the shop will confirm next steps" : "Card payment via Stripe Checkout · Visa supported; other card brands may also be available"}</dd>
          </div>
        </dl>

        <div className="mt-6 bg-sage px-4 py-3 text-sm leading-relaxed text-forest">
          Quote valid until {new Date(quote.expiresAt).toLocaleTimeString("en-AU", { timeZone: "Australia/Adelaide", hour: "numeric", minute: "2-digit" })} Adelaide time. Prices and availability are checked again at submission.
        </div>
        {message ? <p role="alert" className="mt-5 border-l-2 border-ember bg-recess px-4 py-3 text-sm text-ember">{message}</p> : null}
        {paymentAmountTooLow ? <Link className="link mt-3 inline-block text-sm text-forest" href="/shop/basket">Go to basket to adjust your order</Link> : null}
        {quote.paymentMethod === "stripe" && quote.totals.grandTotalMinor < 50 ? (
          <div className="mt-5 border-l-2 border-ember bg-recess px-4 py-3 text-sm text-ember" role="alert">
            Card payments must total at least A$0.50. Return to your basket to adjust your order.
            <Link className="ml-2 font-medium underline" href="/shop/basket">Go to basket</Link>
          </div>
        ) : null}
        {outcomeUnknown ? <p className="mt-3 break-all text-xs text-ink/60">Quote reference: {quote.id}</p> : null}
        <div className="mt-7 flex flex-wrap items-center gap-5">
          <button type="button" className="btn gap-3 disabled:cursor-not-allowed disabled:opacity-50" disabled={submitOrder.isPending || submittingRef.current || (quote.paymentMethod === "stripe" && quote.totals.grandTotalMinor < 50) || (outcomeUnknown && quoteExpired)} onClick={() => void onPlaceOrder()}>
            {submitOrder.isPending ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : null}
            {submitOrder.isPending ? "Submitting…" : outcomeUnknown ? "Retry the same request" : "Place order"}
            {!submitOrder.isPending ? <ArrowRight size={15} aria-hidden="true" /> : null}
          </button>
          {!outcomeUnknown ? <button type="button" className="link text-sm text-forest" onClick={clearReview}>Edit details</button> : null}
        </div>
      </section>

      <aside className="basket-summary h-fit p-6 sm:p-7 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]" aria-label="Server quote">
        <p className="text-xs uppercase tracking-widest text-paper/65">Server quote</p>
        <h2 className="mt-2 font-serif text-2xl text-balance">Your total</h2>
        <ul className="mt-5 divide-y divide-paper/20 border-y border-paper/20">
          {quote.lines.map((line) => <li key={line.productId} className="flex justify-between gap-4 py-3 text-sm"><span className="min-w-0 text-paper/85">{line.name} <span className="text-paper/60">× {line.quantity}</span></span><span className="shrink-0 tabular-nums">{formatPrice(line.lineGrossMinor)}</span></li>)}
        </ul>
        <dl className="mt-5 grid grid-cols-2 gap-y-3 text-sm text-paper/75">
          <dt>Goods</dt><dd className="text-right tabular-nums">{formatPrice(quote.totals.goodsSubtotalMinor)}</dd>
          {quote.totals.discountMinor > 0 ? <><dt>Discount</dt><dd className="text-right tabular-nums">−{formatPrice(quote.totals.discountMinor)}</dd></> : null}
          <dt>Delivery</dt><dd className="text-right tabular-nums">{formatPrice(quote.totals.shippingMinor)}</dd>
          <dt>Tax included</dt><dd className="text-right tabular-nums">{formatPrice(quote.totals.taxTotalMinor)}</dd>
        </dl>
        <div className="mt-6 border-t border-paper/20 pt-5">
          <p className="text-sm text-paper/70">Total · {quote.totals.currency}</p>
          <p className="mt-1 font-serif text-4xl tabular-nums">{formatPrice(quote.totals.grandTotalMinor)}</p>
        </div>
      </aside>
    </div>
  );

  return (
    <form onSubmit={onReview} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <div className="grid gap-6">
        {message ? <p role="alert" className="border-l-2 border-ember bg-recess px-4 py-3 text-sm text-ember">{message}</p> : null}
        {basketNeedsReview ? <Link className="link w-fit text-sm text-forest" href="/shop/basket">Review basket</Link> : null}

        <section aria-labelledby={`${base}-contact-title`} className="border border-line bg-white p-5 sm:p-8">
          <p className="eyebrow">Step 1 of 2</p>
          <h2 id={`${base}-contact-title`} className="mt-3 font-serif text-2xl text-balance">Your details</h2>
          <p className="mt-2 text-sm text-ink/60 text-pretty">So the shop can reach you about this order.</p>
          <div className="mt-7 grid gap-x-5 gap-y-5 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field id={`${base}-name`} label="Name" name="name" autoComplete="name" defaultValue={profile?.name ?? ""} required error={errors["contact.name"]} /></div>
            <Field id={`${base}-email`} label="Email" name="email" type="email" autoComplete="email" defaultValue={profile?.email ?? ""} required error={errors["contact.email"]} />
            <Field id={`${base}-phone`} label="Phone" name="phone" type="tel" autoComplete="tel" defaultValue={profile?.phone ?? ""} required error={errors["contact.phone"]} />
          </div>
        </section>

        <section aria-labelledby={`${base}-fulfilment-title`} className="border border-line bg-white p-5 sm:p-8">
          <h2 id={`${base}-fulfilment-title`} className="font-serif text-2xl text-balance">How would you like it?</h2>
          <p className="mt-2 text-sm text-ink/60 text-pretty">Choose collection or delivery, then pick an available time.</p>
          <fieldset className="mt-6">
            <legend className="sr-only">Fulfilment method</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={`flex cursor-pointer items-start gap-3 border p-4 ${fulfilment === "collect" ? "border-forest bg-sage" : "border-line bg-paper"}`}>
                <input className="mt-1 accent-forest" type="radio" name="fulfilment" value="collect" checked={fulfilment === "collect"} onChange={() => { setFulfilment("collect"); setSelectedSlotDate(""); setSelectedSlotId(""); }} />
                <span><span className="block text-sm font-medium">Click and collect</span><span className="mt-1 block text-xs leading-5 text-ink/60">{address.full}</span></span>
              </label>
              <label className={`flex cursor-pointer items-start gap-3 border p-4 ${fulfilment === "delivery" ? "border-forest bg-sage" : "border-line bg-paper"}`}>
                <input className="mt-1 accent-forest" type="radio" name="fulfilment" value="delivery" checked={fulfilment === "delivery"} onChange={() => { setFulfilment("delivery"); setSelectedSlotDate(""); setSelectedSlotId(""); }} />
                <span><span className="block text-sm font-medium">Home delivery</span><span className="mt-1 block text-xs leading-5 text-ink/60">Availability and fee depend on your postcode.</span></span>
              </label>
            </div>
          </fieldset>

          {fulfilment === "delivery" ? (
            <div className="mt-7 border-t border-line pt-6">
              <h3 className="font-serif text-xl">Delivery address</h3>
              <div className="mt-5 grid gap-x-5 gap-y-5 sm:grid-cols-2">
                <div className="sm:col-span-2"><Field id={`${base}-line1`} label="Address line 1" name="line1" autoComplete="address-line1" required error={errors["address.line1"]} /></div>
                <div className="sm:col-span-2"><Field id={`${base}-line2`} label="Address line 2 (optional)" name="line2" autoComplete="address-line2" error={errors["address.line2"]} /></div>
                <Field id={`${base}-suburb`} label="Suburb" name="suburb" autoComplete="address-level2" required error={errors["address.suburb"]} />
                <div className="grid gap-5 grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-ink/80" htmlFor={`${base}-state`}>State</label>
                    <select id={`${base}-state`} name="state" className="input min-h-12" value={state} onChange={(event) => { setState(event.target.value); setSelectedSlotDate(""); setSelectedSlotId(""); }} required aria-invalid={Boolean(errors["address.state"])} aria-describedby={errors["address.state"] ? `${base}-state-error` : undefined}>
                      <option value="">Select</option>
                      {["ACT", "NSW", "NT", "QLD", "SA", "TAS", "VIC", "WA"].map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                    {errors["address.state"] ? <span id={`${base}-state-error`} role="alert" className="mt-1 block text-xs text-ember">{errors["address.state"]}</span> : null}
                  </div>
                  <Field id={`${base}-postcode`} label="Postcode" name="postcode" autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} value={postcode} onChange={(value) => { setPostcode(value); setSelectedSlotDate(""); setSelectedSlotId(""); }} required error={errors["address.postcode"]} />
                </div>
              </div>
              {zonesQuery.isError ? <p role="alert" className="mt-4 text-sm text-ember">Delivery areas could not be loaded. Try again later.</p> : null}
              {state && postcode.length === 4 && zonesQuery.isSuccess ? <p className={`mt-4 text-sm ${zone ? "text-forest" : "text-ember"}`} role="status">{zone ? `Delivery zone: ${zone.name}. Fee from ${formatPrice(zone.feeMinor)}.` : "Delivery is not available to this postcode."}</p> : null}
              {deliveryMinimumNotMet ? <p className="mt-3 text-sm text-ember" role="alert">Minimum goods subtotal for this zone is {formatPrice(zone.minimumSubtotalMinor)}.</p> : null}
            </div>
          ) : null}

          <div className="mt-7 border-t border-line pt-6">
            <p className="block text-sm font-medium text-ink/80">Fulfilment time</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink/60" htmlFor={`${base}-slot-date`}>Choose a date</label>
                <input id={`${base}-slot-date`} type="date" className="input min-h-12" value={selectedSlotDate} min={slotDates[0]} max={slotDates[slotDates.length - 1]} onChange={(event) => { setSelectedSlotDate(event.target.value); setSelectedSlotId(""); }} required disabled={slotsQuery.isPending || (fulfilment === "delivery" && !zone) || slotDates.length === 0} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink/60" htmlFor={`${base}-slot`}>Choose a time</label>
                <select id={`${base}-slot`} name="slotId" className="input min-h-12" value={selectedSlot?.id ?? ""} onChange={(event) => setSelectedSlotId(event.target.value)} required disabled={!selectedSlotDate || slotsQuery.isPending} aria-invalid={Boolean(errors.slotId)} aria-describedby={errors.slotId ? `${base}-slot-error` : undefined}>
                  <option value="">Select an available time</option>
                  {dateSlots.map((slot) => <option key={slot.id} value={slot.id}>{formatSlotTime(slot)} · {slot.availableSpots} left</option>)}
                </select>
              </div>
            </div>
            {selectedSlotDate && dateSlots.length === 0 ? <p role="status" className="mt-2 text-xs text-ember">No available times on this date. Choose another date.</p> : null}
            {errors.slotId ? <span id={`${base}-slot-error`} role="alert" className="mt-1 block text-xs text-ember">{errors.slotId}</span> : null}
            {slotsQuery.isError ? <p role="alert" className="mt-3 text-sm text-ember">Times could not be loaded. Try again later.</p> : slotsQuery.isSuccess && slots.length === 0 ? <p role="status" className="mt-3 text-sm text-ember">No available times for this selection.</p> : null}
          </div>
        </section>

        <section aria-labelledby={`${base}-payment-title`} className="border border-line bg-white p-5 sm:p-8">
          <h2 id={`${base}-payment-title`} className="font-serif text-2xl text-balance">Payment & notes</h2>
          <fieldset className="mt-6">
            <legend className="sr-only">Payment method</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={`flex cursor-pointer items-start gap-3 border p-4 ${paymentMethod === "manual" ? "border-forest bg-sage" : "border-line bg-paper"}`}>
                <input className="mt-1 accent-forest" type="radio" name="paymentMethod" value="manual" checked={paymentMethod === "manual"} onChange={() => setPaymentMethod("manual")} />
                <span><span className="block text-sm font-medium">Manual payment</span><span className="mt-1 block text-xs leading-5 text-ink/60">The shop will confirm next steps.</span></span>
              </label>
              <label className={`flex cursor-pointer items-start gap-3 border p-4 ${paymentMethod === "stripe" ? "border-forest bg-sage" : "border-line bg-paper"}`}>
                <input className="mt-1 accent-forest" type="radio" name="paymentMethod" value="stripe" checked={paymentMethod === "stripe"} onChange={() => setPaymentMethod("stripe")} />
                <span><span className="block text-sm font-medium">Card payment</span><span className="mt-1 block text-xs leading-5 text-ink/60">Visa is supported. Stripe Checkout may accept other card brands. Enter your card details on Stripe’s secure checkout page.</span></span>
              </label>
            </div>
          </fieldset>
          <div className="mt-7 border-t border-line pt-6">
            <label className="block text-sm font-medium text-ink/80" htmlFor={`${base}-note`}>Note for the shop <span className="font-normal text-ink/50">(optional)</span></label>
            <textarea id={`${base}-note`} name="note" maxLength={1000} rows={3} className="input min-h-28" aria-invalid={Boolean(errors.note)} aria-describedby={errors.note ? `${base}-note-error` : undefined} />
            {errors.note ? <span id={`${base}-note-error`} role="alert" className="mt-1 block text-xs text-ember">{errors.note}</span> : null}
          </div>
        </section>

        <div className="border border-line bg-white p-5 sm:p-6">
          <label className="flex items-start gap-3 text-sm leading-6">
            <input className="mt-1 accent-forest" type="checkbox" name="acceptedTerms" required aria-invalid={Boolean(errors.acceptedTerms)} aria-describedby={errors.acceptedTerms ? `${base}-terms-error` : undefined} />
            <span>I accept the store’s terms and conditions.</span>
          </label>
          {errors.acceptedTerms ? <p id={`${base}-terms-error`} role="alert" className="mt-2 text-xs text-ember">{errors.acceptedTerms}</p> : null}
          <button type="submit" className="btn mt-6 w-full gap-3 sm:w-auto disabled:cursor-not-allowed disabled:opacity-50" disabled={createQuote.isPending || !selectedSlot || Boolean(deliveryMinimumNotMet) || (fulfilment === "delivery" && !zone)}>
            {createQuote.isPending ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : null}
            {createQuote.isPending ? "Checking prices…" : "Review order"}
            {!createQuote.isPending ? <ArrowRight size={15} aria-hidden="true" /> : null}
          </button>
        </div>
      </div>

      <aside className="basket-summary h-fit p-6 sm:p-7 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]" aria-label="Basket summary">
        <p className="text-xs uppercase tracking-widest text-paper/65">Your basket</p>
        <h2 className="mt-2 font-serif text-2xl text-balance">Order summary</h2>
        <ul className="mt-5 divide-y divide-paper/20 border-y border-paper/20">
          {cart.lines.map((line) => <li key={line.id} className="flex justify-between gap-4 py-3 text-sm"><span className="min-w-0 text-paper/85">{line.name} <span className="text-paper/60">× {line.quantity}</span></span><span className="shrink-0 tabular-nums">{formatPrice(line.lineGrossMinor)}</span></li>)}
        </ul>
        <div className="mt-6">
          <p className="text-sm text-paper/70">Goods subtotal</p>
          <p className="mt-1 font-serif text-4xl tabular-nums">{formatPrice(cart.goodsSubtotalMinor)}</p>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-paper/70 text-pretty">Delivery, tax and the final total appear on the next step.</p>
      </aside>
    </form>
  );
}

function Field({ id, label, name, type = "text", autoComplete, required, error, inputMode, pattern, maxLength, value, defaultValue, onChange }: {
  id: string; label: string; name: string; type?: string; autoComplete?: string; required?: boolean; error?: string;
  inputMode?: "numeric"; pattern?: string; maxLength?: number; value?: string; defaultValue?: string; onChange?: (value: string) => void;
}) {
  const valueProps = value !== undefined ? { value } : { defaultValue };
  return (
    <div className="min-w-0">
      <label className="block text-sm font-medium text-ink/80" htmlFor={id}>{label}</label>
      <input id={id} name={name} type={type} autoComplete={autoComplete} required={required} className="input min-h-12" inputMode={inputMode} pattern={pattern} maxLength={maxLength} {...valueProps} onChange={onChange ? (event) => onChange(event.target.value) : undefined} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} />
      {error ? <span id={`${id}-error`} role="alert" className="mt-1 block text-xs text-ember">{error}</span> : null}
    </div>
  );
}
