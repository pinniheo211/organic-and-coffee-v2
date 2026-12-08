"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CreditCard, Leaf, Loader2, Plus, Trash2, X } from "lucide-react";
import { ApiError, apiRequest } from "@/store";

interface SavedPaymentMethod {
  id: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  name: string;
}

interface ApiEnvelope<T> {
  data: T;
}

const paymentMethodsKey = ["account", "payment-methods"] as const;

function unwrapData<T>(response: ApiEnvelope<T> | T): T {
  if (response && typeof response === "object" && "data" in response) {
    return response.data as T;
  }
  return response as T;
}

function getPaymentMethods(response: ApiEnvelope<unknown> | unknown): SavedPaymentMethod[] {
  const data = unwrapData<unknown>(response as ApiEnvelope<unknown>);
  if (Array.isArray(data)) return data as SavedPaymentMethod[];
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (Array.isArray(record.paymentMethods)) return record.paymentMethods as SavedPaymentMethod[];
    if (Array.isArray(record.items)) return record.items as SavedPaymentMethod[];
  }
  return [];
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : error instanceof Error ? error.message : fallback;
}

export function CreditCardPanel() {
  const queryClient = useQueryClient();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);

  const methodsQuery = useQuery({
    queryKey: paymentMethodsKey,
    queryFn: async ({ signal }) => getPaymentMethods(await apiRequest<ApiEnvelope<unknown>>(
      "/me/payment-methods",
      { signal },
    )),
    staleTime: 0,
    refetchOnMount: "always",
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/me/payment-methods/${encodeURIComponent(id)}`, { method: "DELETE" }),
    onSuccess: async () => {
      setPageError(null);
      await queryClient.invalidateQueries({ queryKey: paymentMethodsKey });
    },
    onError: (error) => setPageError(errorMessage(error, "We couldn’t remove this card. Please try again.")),
  });

  async function handleDelete(id: string) {
    if (!window.confirm("Remove this saved card from your account?")) return;
    setPageError(null);
    await deleteMutation.mutateAsync(id).catch(() => undefined);
  }

  return (
    <section className="border border-line bg-white p-6 md:p-8" aria-labelledby="payment-methods-heading">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <div>
          <h2 id="payment-methods-heading" className="font-serif text-2xl tracking-tight">Credit Card</h2>
          <p className="mt-1 text-sm text-ink/60">Manage the cards saved to your account.</p>
        </div>
        <button type="button" onClick={() => { setPageError(null); setIsFormOpen(true); }} className="btn inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-wider">
          <Plus size={16} /> Add a card
        </button>
      </div>

      <p className="mt-5 border-l-2 border-forest/40 bg-recess px-4 py-3 text-sm leading-6 text-ink/75">
        Saved cards are sample data for this local demo. They cannot be used to make a payment.
      </p>

      {pageError ? <p className="mt-5 flex items-start gap-2 text-sm text-ember" role="alert"><AlertCircle size={17} className="mt-0.5 shrink-0" />{pageError}</p> : null}

      {methodsQuery.isPending ? (
        <div className="flex min-h-36 items-center justify-center gap-3 text-sm text-ink/60" role="status" aria-live="polite">
          <Loader2 className="animate-spin text-forest" size={20} /> Loading saved cards…
        </div>
      ) : methodsQuery.isError ? (
        <div className="mt-6 border border-ember/30 bg-ember/5 p-5 text-sm text-ember" role="alert">
          <p>{errorMessage(methodsQuery.error, "We couldn’t load your saved cards.")}</p>
          <button type="button" className="link mt-3" onClick={() => void methodsQuery.refetch()}>Try again</button>
        </div>
      ) : methodsQuery.data?.length ? (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {methodsQuery.data.map((method) => (
            <li key={method.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
              <div className="flex min-w-0 items-center gap-4">
                <span className="grid size-11 shrink-0 place-items-center bg-recess text-forest"><CreditCard size={21} /></span>
                <div className="min-w-0">
                  <p className="font-medium text-ink">{method.brand} ending in {method.last4}</p>
                  <p className="mt-1 text-xs text-ink/60">{method.name} · Expires {String(method.expMonth).padStart(2, "0")}/{method.expYear}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleDelete(method.id)}
                disabled={deleteMutation.isPending}
                aria-label={`Remove ${method.brand} ending in ${method.last4}`}
                className="inline-flex items-center gap-2 px-2 py-2 text-sm text-ember transition-colors hover:bg-ember/10 disabled:opacity-50"
              >
                {deleteMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : <Trash2 size={16} />}
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex min-h-44 flex-col items-center justify-center px-4 py-10 text-center" role="status">
          <CreditCard className="mb-3 text-ink/35" size={28} />
          <p className="font-serif text-lg text-ink">No cards saved yet</p>
          <p className="mt-1 text-sm text-ink/60">Add a card to make it available as an option at checkout.</p>
        </div>
      )}

      {isFormOpen ? (
        <div className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-ink/55 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsFormOpen(false); }}>
          <div role="dialog" aria-modal="true" aria-labelledby="add-card-heading" className="my-auto max-h-[calc(100dvh-2rem)] w-full max-w-4xl overflow-y-auto border border-line bg-paper p-5 shadow-xl sm:p-6 md:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-line pb-5">
              <div>
                <h3 id="add-card-heading" className="font-serif text-2xl">Add a card</h3>
                <p className="mt-1 text-sm text-ink/60">This is a local demo. Card details are not sent or charged.</p>
              </div>
              <button type="button" onClick={() => setIsFormOpen(false)} className="p-2 text-ink/60 hover:bg-recess" aria-label="Close add card form"><X size={20} /></button>
            </div>
            <AddCardForm onClose={() => setIsFormOpen(false)} onAdded={() => queryClient.invalidateQueries({ queryKey: paymentMethodsKey })} />
          </div>
        </div>
      ) : null}
    </section>
  );
}

function AddCardForm({ onClose, onAdded }: { onClose: () => void; onAdded: () => Promise<unknown> }) {
  const submittingRef = useRef(false);
  const [consent, setConsent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cardholderName, setCardholderName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [isCvcFocused, setIsCvcFocused] = useState(false);

  const canSubmit = useMemo(() => Boolean(consent && cardholderName.trim() && cardNumber.replace(/\D/g, "").length >= 12 && expiry.trim() && cvc.trim() && !isSubmitting), [consent, cardholderName, cardNumber, expiry, cvc, isSubmitting]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current || !canSubmit || !cardholderName.trim()) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setError(null);
    try {
      const setupResponse = await apiRequest<ApiEnvelope<{ clientSecret: string }>>(
        "/me/payment-methods/setup-intent",
        { method: "POST", body: { consent: true } },
      );
      const { clientSecret } = unwrapData(setupResponse);
      await apiRequest("/me/payment-methods/confirm-setup", {
        method: "POST",
        body: { setupIntentId: clientSecret, cardholderName: cardholderName.trim(), last4: cardNumber.replace(/\D/g, "").slice(-4), expiry },
      });
      await onAdded();
      onClose();
    } catch (submitError) {
      setError(errorMessage(submitError, "We couldn’t save this card. Please try again."));
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 grid gap-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:items-start md:gap-8">
      <div className="add-card-preview-wrap md:pt-1">
        <div className={`add-card-preview${isCvcFocused ? " is-flipped" : ""}`} aria-hidden="true">
          <div className="add-card-preview__face add-card-preview__front">
            <div className="add-card-preview__header">
              <span className="add-card-preview__brand"><Leaf size={18} strokeWidth={1.7} /> Organic Market</span>
              <span className="add-card-preview__contactless" aria-hidden="true"><i /><i /><i /></span>
            </div>
            <div className="add-card-preview__chip" aria-hidden="true"><span /><span /><span /><span /></div>
            <div className="add-card-preview__number">
              •••• •••• •••• ••••
            </div>
            <div className="add-card-preview__footer">
              <div className="add-card-preview__holder">
                <span className="add-card-preview__caption">Cardholder</span>
                <span className="add-card-preview__value">{cardholderName.trim() || "NAME ON CARD"}</span>
              </div>
              <div className="add-card-preview__expiry">
                <span className="add-card-preview__caption">Expires</span>
                <span className="add-card-preview__value">{expiry || "MM / YY"}</span>
              </div>
            </div>
          </div>
          <div className="add-card-preview__face add-card-preview__back">
            <div className="add-card-preview__stripe" />
            <div className="add-card-preview__signature">
              <span className="add-card-preview__caption">Security code</span>
              <span className="add-card-preview__signature-field">•••</span>
            </div>
            <span className="add-card-preview__back-mark"><Leaf size={18} strokeWidth={1.7} /> Organic Market</span>
          </div>
        </div>
        <p className="add-card-preview__note">Use sample values only. Do not enter real card details.</p>
      </div>

      <div className="grid min-w-0 gap-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink/75">Card number</label>
          <input aria-label="Card number" inputMode="numeric" autoComplete="off" required value={cardNumber} onChange={(event) => setCardNumber(event.target.value)} placeholder="4242 4242 4242 4242" className="w-full border border-line bg-white px-3.5 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-forest" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink/75">Expiry date</label>
            <input aria-label="Expiry date" autoComplete="off" required value={expiry} onChange={(event) => setExpiry(event.target.value)} placeholder="MM / YY" className="w-full border border-line bg-white px-3.5 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-forest" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink/75">CVC</label>
            <input aria-label="CVC" inputMode="numeric" autoComplete="off" required value={cvc} onChange={(event) => setCvc(event.target.value)} onFocus={() => setIsCvcFocused(true)} onBlur={() => setIsCvcFocused(false)} placeholder="CVC" className="w-full border border-line bg-white px-3.5 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-forest" />
          </div>
        </div>
        <div>
          <label htmlFor="saved-card-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink/75">Cardholder name</label>
          <input id="saved-card-name" type="text" autoComplete="cc-name" required maxLength={120} value={cardholderName} onChange={(event) => setCardholderName(event.target.value)} className="w-full border border-line bg-white px-3.5 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-forest" />
        </div>
        <label className="flex cursor-pointer items-start gap-3 border border-line bg-white p-3 text-sm leading-6 text-ink/75">
          <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 accent-forest" />
          <span>I agree to save this card for future payments.</span>
        </label>
        <p className="text-xs leading-5 text-ink/60">Saved cards are sample data for this local demo. No payment method is created with a real payment provider.</p>
        {error ? <p className="flex items-start gap-2 text-sm text-ember" role="alert"><AlertCircle size={17} className="mt-0.5 shrink-0" />{error}</p> : null}
        <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-4">
          <button type="button" onClick={onClose} disabled={isSubmitting} className="btn-line px-4 py-2 text-sm">Cancel</button>
          <button type="submit" disabled={!canSubmit} className="btn inline-flex items-center gap-2 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50">
            {isSubmitting ? <Loader2 className="animate-spin" size={16} /> : null}
            {isSubmitting ? "Saving card…" : "Save card"}
          </button>
        </div>
      </div>
    </form>
  );
}
