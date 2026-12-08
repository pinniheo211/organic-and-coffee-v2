import Link from "next/link";
import Image from "next/image";
import { Clock, ExternalLink, Package, ShoppingBag } from "lucide-react";
import { formatPrice } from "@/lib/format-price";
import { useInfiniteProductsQuery } from "@/store/product";
import type { MyOrdersPage, Order } from "@/store/types/order";

const orderStatusLabels: Record<Order["status"], string> = {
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

function OrdersLoadingSkeleton() {
  return (
    <div className="mt-6 grid gap-5" role="status" aria-label="Loading your orders">
      <span className="sr-only">Loading your orders…</span>
      <div className="grid gap-5" aria-hidden="true">
        {[0, 1].map((order) => (
          <div key={order} className="border border-line bg-paper/50 p-5">
            <div className="flex items-center justify-between gap-4 border-b border-line/60 pb-4">
              <div className="grid gap-2">
                <span className="h-3 w-24 animate-pulse rounded-sm bg-sage motion-reduce:animate-none" />
                <span className="h-5 w-32 animate-pulse rounded-sm bg-sage motion-reduce:animate-none" />
              </div>
              <span className="h-6 w-28 animate-pulse rounded-full bg-sage motion-reduce:animate-none" />
            </div>

            <div className="divide-y divide-line/40 py-2">
              {[0, 1].map((item) => (
                <div key={item} className="grid grid-cols-[3.25rem_minmax(0,1fr)_4rem] items-center gap-3 py-2">
                  <span className="size-[3.25rem] animate-pulse rounded-sm bg-sage motion-reduce:animate-none" />
                  <span className="grid gap-2">
                    <span className="h-3.5 w-3/4 animate-pulse rounded-sm bg-sage motion-reduce:animate-none" />
                    <span className="h-3 w-1/3 animate-pulse rounded-sm bg-sage motion-reduce:animate-none" />
                  </span>
                  <span className="h-3.5 w-14 animate-pulse rounded-sm bg-sage motion-reduce:animate-none" />
                </div>
              ))}
            </div>

            <div className="flex justify-between border-t border-line/60 pt-3">
              <span className="h-3 w-20 animate-pulse rounded-sm bg-sage motion-reduce:animate-none" />
              <span className="h-5 w-16 animate-pulse rounded-sm bg-sage motion-reduce:animate-none" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function OrdersTab({
  orders,
  ordersData,
  isLoading,
  isError,
  isFetching,
  onRetry,
  onPageChange,
}: {
  orders: Order[];
  ordersData?: MyOrdersPage;
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  onRetry: () => void;
  onPageChange: (page: number) => void;
}) {
  const ordersTotal = ordersData?.total ?? 0;
  const productsQuery = useInfiniteProductsQuery({ pageSize: 100 });
  const products = productsQuery.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <div className="border border-line bg-white p-6 md:p-8">
      <div className="pb-5 border-b border-line">
        <h2 className="font-serif text-2xl tracking-tight">Order History</h2>
        <p className="text-sm text-ink/60 mt-0.5">Track your past purchases and delivery statuses.</p>
      </div>

      {isLoading ? (
        <OrdersLoadingSkeleton />
      ) : isError ? (
        <div className="my-6 border border-ember/25 bg-ember/5 p-5" role="alert">
          <p className="text-sm text-ember">We couldn’t load your orders. Please try again.</p>
          <button type="button" className="link mt-3" onClick={onRetry}>Retry loading orders</button>
        </div>
      ) : orders.length === 0 ? (
        <div className="py-16 text-center max-w-md mx-auto">
          <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-recess text-ink/50">
            <ShoppingBag size={28} />
          </div>
          <h3 className="font-serif text-xl mb-2">No orders placed yet</h3>
          <p className="text-sm text-ink/65 mb-6">
            Explore our seasonal produce, artisanal cafe blends, and pantry provisions.
          </p>
          <Link href="/shop" className="btn inline-flex items-center gap-2">
            <ShoppingBag size={18} />
            <span>Start Shopping</span>
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-5">
          {orders.map((order) => {
            const dateStr = order.createdAt
              ? new Date(order.createdAt).toLocaleDateString("en-AU", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                  timeZone: "Australia/Adelaide",
                })
              : "Recent";

            return (
              <div key={order.id} className="border border-line bg-paper/50 p-5 transition-shadow hover:shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line/60">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-ink/50">Order Number</p>
                    <p className="font-serif text-base font-medium text-ink">#{order.number || order.id.slice(0, 8)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-ink/60">
                      <Clock size={14} />
                      {dateStr}
                    </span>
                    <span className={`rounded px-2.5 py-1 text-xs font-semibold uppercase tracking-wider ${order.status === "completed" || order.status === "confirmed"
                      ? "bg-forest/10 text-forest"
                      : order.status === "cancelled"
                        ? "bg-ember/10 text-ember"
                        : "bg-recess text-ink/80"
                      }`}>
                      {orderStatusLabels[order.status] ?? order.status}
                    </span>
                  </div>
                </div>

                {order.items && order.items.length > 0 && (
                  <ul className="py-3.5 divide-y divide-line/40 text-sm">
                    {order.items.map((item, index) => {
                      const product = products.find((entry) => entry.id === item.productId)
                        ?? products.find((entry) => entry.name.toLowerCase() === item.name.toLowerCase());
                      const image = product?.image || product?.sourceAssetPath;

                      return (
                        <li key={`${order.id}-${item.productId}-${index}`} className="grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-3 py-2">
                          <span className="order-product-image">
                            {image ? <Image src={image} alt="" width={44} height={44} unoptimized /> : <Package aria-hidden="true" className="size-5 text-forest" />}
                          </span>
                          <span className="order-product-copy">
                            <span className="order-product-name">{item.name}</span>
                            <span className="order-product-meta">Qty {item.quantity}</span>
                          </span>
                          <span className="font-medium text-ink">{formatPrice(Math.round((item.lineTotal ?? item.price) * 100))}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-line/60 text-sm">
                  <span className="text-xs uppercase tracking-wider font-semibold text-ink/60">Total Paid</span>
                  <span className="text-lg font-serif font-normal">
                    {order.grandTotalMinor !== undefined
                      ? formatPrice(order.grandTotalMinor)
                      : order.total !== undefined
                        ? formatPrice(Math.round(order.total * 100))
                        : "—"}
                  </span>
                </div>
                <div className="mt-4 flex justify-end">
                  <Link href={`/account/orders/${encodeURIComponent(order.id)}`} className="btn-line inline-flex items-center gap-2 text-sm">
                    Track order <ExternalLink aria-hidden="true" size={15} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!isLoading && !isError && ordersTotal > 0 && ordersData ? (
        <nav className="mt-6 flex items-center justify-between border-t border-line pt-5" aria-label="Order pages">
          <p className="text-xs text-ink/60">
            Orders {(ordersData.page - 1) * ordersData.pageSize + 1}–{Math.min(ordersData.page * ordersData.pageSize, ordersData.total)} of {ordersTotal}
            {ordersData.totalPages > 0 ? ` · Page ${ordersData.page} of ${ordersData.totalPages}` : ""}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn-line"
              disabled={isFetching || ordersData.page <= 1}
              onClick={() => onPageChange(Math.max(1, ordersData.page - 1))}
            >Previous</button>
            <button
              type="button"
              className="btn-line"
              disabled={isFetching || ordersData.page >= ordersData.totalPages}
              onClick={() => onPageChange(Math.min(ordersData.totalPages, ordersData.page + 1))}
            >Next</button>
          </div>
        </nav>
      ) : null}
    </div>
  );
}
