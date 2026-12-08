"use client";

import { formatPrice } from "@/lib/catalog";
import { getCartMutationErrorMessage, useCartQuery, useRemoveCartLineMutation, useUpdateCartLineMutation } from "@/store/cart";
import { ApiError } from "@/store";
import { Leaf, Loader2, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export function BasketView() {
  const cartQuery = useCartQuery();
  const updateLine = useUpdateCartLineMutation();
  const removeLine = useRemoveCartLineMutation();
  const cart = cartQuery.data;

  if (cartQuery.isPending) {
    return (
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start lg:gap-12" role="status" aria-label="Loading basket">
        <ul aria-hidden="true" className="divide-y divide-line border-y border-line">
          {Array.from({ length: 2 }, (_, index) => (
            <li key={index} className="grid grid-cols-[5rem_minmax(0,1fr)] gap-4 py-5 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:items-center sm:py-6">
              <span className="size-20 animate-pulse bg-sage sm:size-24 motion-reduce:animate-none" />
              <span className="grid gap-3">
                <span className="h-5 w-2/3 animate-pulse bg-sage motion-reduce:animate-none" />
                <span className="h-4 w-1/3 animate-pulse bg-sage motion-reduce:animate-none" />
              </span>
              <span className="col-span-2 h-10 w-full animate-pulse bg-sage sm:col-span-1 sm:w-40 motion-reduce:animate-none" />
            </li>
          ))}
        </ul>
        <div aria-hidden="true" className="basket-summary grid h-56 content-start gap-5 p-6 sm:p-7">
          <span className="h-7 w-2/3 animate-pulse bg-paper/20 motion-reduce:animate-none" />
          <span className="h-4 w-full animate-pulse bg-paper/20 motion-reduce:animate-none" />
          <span className="h-10 w-3/4 animate-pulse bg-paper/20 motion-reduce:animate-none" />
        </div>
        <span className="sr-only">Loading basket…</span>
      </div>
    );
  }
  if (cartQuery.isError || !cart) {
    return <p className="text-ember" role="alert">We couldn’t load your basket. Please refresh and try again.</p>;
  }

  const rows = cart.lines;
  const itemCount = cart.itemCount ?? rows.reduce((sum, row) => sum + row.quantity, 0);
  const mutationError = updateLine.error ?? removeLine.error;
  const busy = updateLine.isPending || removeLine.isPending;
  console.log(rows,'rows')
  if (rows.length === 0) {
    return (
      <div className="grid gap-5 bg-sage p-7 sm:p-10">
        <div>
          <p className="font-serif text-3xl tracking-[-0.03em]">Your basket is empty</p>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-ink/65">
            Find something good for your kitchen from the market shelves.
          </p>
        </div>
        <Link className="btn w-fit" href="/shop">
          Browse the shop
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start lg:gap-12">
      <section aria-label="Basket items">
        {mutationError ? (
          <p className="mb-4 text-sm text-ember" role="alert">
            {mutationError instanceof ApiError && mutationError.status === 412
              ? "Your basket changed elsewhere. Refresh the page and try again."
              : getCartMutationErrorMessage(mutationError) === "We couldn’t add this item right now. Please try again."
                ? "Your basket couldn’t be updated. Please try again."
                : getCartMutationErrorMessage(mutationError)}
          </p>
        ) : null}
        <ul className="divide-y divide-line border-y border-line">
          {rows.map((row) => {
            return (
            <li
              key={row.id}
              className="grid grid-cols-[5rem_minmax(0,1fr)] gap-x-4 gap-y-4 py-5 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:items-center sm:gap-x-5 sm:py-6"
            >
              <div className="relative size-20 overflow-hidden bg-sage sm:size-24">
                {row?.sourceAssetPath || row?.sourceAssetPath ? (
                  <Image
                    src={row.sourceAssetPath || row.sourceAssetPath || ""}
                    alt=""
                    fill
                    sizes="96px"
                    className={row.imageFit === "contain" ? "object-contain p-3 mix-blend-multiply" : "object-cover"}
                  />
                ) : (
                  <span className="grid size-full place-items-center text-forest" aria-hidden="true">
                    <Leaf size={24} strokeWidth={1.4} />
                  </span>
                )}
              </div>

              <div className="min-w-0 self-center">
                {row.slug ? (
                  <Link href={`/shop/${row.slug}`} className="font-serif text-xl leading-tight tracking-[-0.03em] hover:text-forest sm:text-2xl">
                    {row.name}
                  </Link>
                ) : (
                  <p className="font-serif text-xl leading-tight tracking-[-0.03em] sm:text-2xl">{row.name}</p>
                )}
                <p className="mt-1 text-sm text-ink/55">
                  {formatPrice(row.unitPriceMinor)} · {row.unitLabel ?? "each"}
                </p>
                {row.available === false ? (
                  <p className="mt-2 text-sm text-ember">Currently unavailable</p>
                ) : null}
              </div>

              <div className="col-span-2 flex items-center justify-between gap-3 sm:col-span-1 sm:justify-end sm:gap-4">
                <div className="flex items-center border border-line bg-paper" role="group" aria-label={`Quantity for ${row.name}`}>
                  <button
                    type="button"
                    className="grid size-10 place-items-center disabled:opacity-40"
                    aria-label={`Decrease ${row.name}`}
                    disabled={busy}
                    onClick={() => {
                      if (row.quantity <= 1) {
                        removeLine.mutate({ lineId: row.id, version: cart.version });
                      } else {
                        updateLine.mutate({ lineId: row.id, quantity: row.quantity - 1, version: cart.version });
                      }
                    }}
                  >
                    −
                  </button>
                  <span className="inline-flex min-w-8 items-center justify-center gap-1 text-center tabular-nums">
                    {row.quantity}
                    {busy && (updateLine.variables?.lineId === row.id || removeLine.variables?.lineId === row.id) ? (
                      <Loader2 size={12} className="animate-spin" aria-label="Updating item" />
                    ) : null}
                  </span>
                  <button
                    type="button"
                    className="grid size-10 place-items-center disabled:opacity-40"
                    aria-label={`Increase ${row.name}`}
                    disabled={busy || row.quantity >= 99}
                    onClick={() => updateLine.mutate({ lineId: row.id, quantity: row.quantity + 1, version: cart.version })}
                  >
                    +
                  </button>
                </div>
                <p className="font-medium tabular-nums">{formatPrice(row.lineGrossMinor)}</p>
                <button
                  type="button"
                  className="grid size-10 shrink-0 place-items-center text-ink/60 transition-colors hover:text-ember disabled:opacity-40"
                  aria-label={`Remove ${row.name} from basket`}
                  title={`Remove ${row.name} from basket`}
                  disabled={busy}
                  onClick={() => removeLine.mutate({ lineId: row.id, version: cart.version })}
                >
                  {removeLine.isPending && removeLine.variables?.lineId === row.id ? (
                    <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 size={18} strokeWidth={1.7} aria-hidden="true" />
                  )}
                </button>
              </div>
            </li>
          )
          })}
        </ul>
      </section>

      <aside className="basket-summary h-fit p-6 sm:p-7 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
        <h2 className="font-serif text-2xl tracking-[-0.03em]">Order summary</h2>
        <div className="mt-6 flex items-center justify-between border-b border-paper/20 pb-4 text-sm text-paper/75">
          <span>Items</span>
          <span className="tabular-nums">{itemCount}</span>
        </div>
        <div className="pt-5">
          <p className="text-sm text-paper/70">Total</p>
          <p className="mt-1 font-serif text-4xl tracking-[-0.03em] tabular-nums">{formatPrice(cart.goodsSubtotalMinor)}</p>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-paper/70">
          Adding items doesn’t reserve stock. Availability is checked again at checkout.
        </p>
        <Link className="btn basket-summary-action mt-7 w-full" href="/shop/checkout">
          Checkout
        </Link>
        <Link href="/shop" className="mt-4 block text-center text-sm text-paper/80 underline underline-offset-4 hover:text-paper">
          Continue shopping
        </Link>
      </aside>
    </div>
  );
}
