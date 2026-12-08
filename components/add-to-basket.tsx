"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useProductDetailQuery } from "@/store/product";
import { getCartMutationErrorMessage, useAddCartLineMutation } from "@/store/cart";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";

export function AddToBasket({ slug }: { slug: string }) {
  const productQuery = useProductDetailQuery(slug);
  const addCartLine = useAddCartLineMutation();
  const [qty, setQty] = useState(1);
  const [feedback, setFeedback] = useState<{ message: string; error: boolean } | null>(null);
  const addInFlight = useRef(false);

  async function addToBasket() {
    if (addInFlight.current) return;
    const productId = productQuery.data?.id;
    if (!productId) {
      setFeedback({ message: "This product isn’t available to add right now.", error: true });
      return;
    }

    addInFlight.current = true;
    try {
      await addCartLine.mutateAsync({ productId, quantity: qty, kind: "shop" });
      setFeedback({ message: "Added to basket.", error: false });
    } catch (error) {
      setFeedback({ message: getCartMutationErrorMessage(error), error: true });
    } finally {
      addInFlight.current = false;
    }
  }

  const unavailable = productQuery.data?.available === false;

  return (
    <div className="mt-8">
      <div className="flex items-center gap-4">
        <div className="flex items-center border border-line">
          <button
            type="button"
            className="grid size-11 place-items-center"
            aria-label="Decrease quantity"
            disabled={qty <= 1 || addCartLine.isPending}
            onClick={() => setQty((current) => Math.max(1, current - 1))}
          >
            −
          </button>
          <span className="w-8 text-center">{qty}</span>
          <button
            type="button"
            className="grid size-11 place-items-center disabled:opacity-40"
            aria-label="Increase quantity"
            disabled={qty >= 99 || addCartLine.isPending}
            onClick={() => setQty((current) => Math.min(99, current + 1))}
          >
            +
          </button>
        </div>
        <button
          type="button"
          className="btn"
          onClick={addToBasket}
          disabled={addCartLine.isPending || productQuery.isPending || !productQuery.data?.id}
        >
          {productQuery.isPending ? (
            <span className="inline-flex items-center justify-center gap-2">
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              Loading product…
            </span>
          ) : addCartLine.isPending ? (
            <span className="inline-flex items-center justify-center gap-2">
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              Adding…
            </span>
          ) : "Add to basket"}
        </button>
      </div>
      {unavailable ? <p className="mt-3 text-sm text-ember" role="status">This product is currently unavailable.</p> : null}
      {productQuery.data && !productQuery.data.id ? <p className="mt-3 text-sm text-ember" role="alert">This product can’t be added right now.</p> : null}
      {productQuery.isError ? <p className="mt-3 text-sm text-ember" role="alert">Product details couldn’t be loaded. Please try again later.</p> : null}
      {feedback?.error ? <p className="mt-3 text-sm text-ember" role="alert">{feedback.message}</p> : null}
      {feedback && !feedback.error ? (
        <div className="mt-4 flex flex-wrap items-center gap-3" role="status" aria-live="polite">
          <span className="inline-flex items-center gap-2 text-sm text-forest">
            <CheckCircle2 size={18} aria-hidden="true" />
            {feedback.message}
          </span>
          <Link className="btn inline-flex min-h-11 items-center gap-2 bg-forest px-5 py-2 text-sm font-medium text-paper shadow-lg transition hover:-translate-y-0.5 hover:bg-ink hover:shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest" href="/shop/basket">
            View basket <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </div>
  );
}
