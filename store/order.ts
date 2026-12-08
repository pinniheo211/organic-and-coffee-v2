"use client";

import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { apiRequest, unwrapApiData, type ApiEnvelope } from "./index";
import { cartKeys } from "./cart";
import type {
  CancelOrderInput,
  CheckoutQuote,
  CheckoutQuoteDetail,
  ClaimOrderInput,
  CreateQuoteInput,
  EnquiryInput,
  FulfilmentSlot,
  FulfilmentZone,
  Order,
  OrderDetail,
  SlotFilters,
  SubmitOrderInput,
  SubmittedOrder,
} from "./types/order";

export const orderKeys = {
  all: ["orders"] as const,
  detail: (id: string) => [...orderKeys.all, id] as const,
  quote: (id: string) => ["quotes", id] as const,
  zones: () => ["fulfilment", "zones"] as const,
  slots: (filters?: SlotFilters) =>
    ["fulfilment", "slots", filters ?? {}] as const,
};

/**
 * Query options for active delivery postcodes and fee policies.
 */
export const zonesQueryOptions = () =>
  queryOptions({
    queryKey: orderKeys.zones(),
    queryFn: async ({ signal }) =>
      unwrapApiData<FulfilmentZone[]>(await apiRequest<ApiEnvelope<FulfilmentZone[]>>("/fulfilment/zones", { signal })),
    staleTime: 5 * 60 * 1000,
  });

export function useZonesQuery() {
  return useQuery(zonesQueryOptions());
}

/**
 * Query options for rolling capacity-managed slots.
 */
export const slotsQueryOptions = (filters: SlotFilters = {}, enabled = true) =>
  queryOptions({
    queryKey: orderKeys.slots(filters),
    queryFn: async ({ signal }) =>
      unwrapApiData<FulfilmentSlot[]>(await apiRequest<ApiEnvelope<FulfilmentSlot[]>>("/fulfilment/slots", {
        signal,
        query: filters as Record<string, string | number | undefined>,
      })),
    enabled,
    staleTime: 0,
  });

export function useSlotsQuery(filters: SlotFilters = {}, enabled = true) {
  return useQuery(slotsQueryOptions(filters, enabled));
}

/**
 * Query options for fetching checkout quote details by ID.
 */
export const quoteQueryOptions = (id: string) =>
  queryOptions({
    queryKey: orderKeys.quote(id),
    queryFn: async ({ signal }) =>
      unwrapApiData<CheckoutQuoteDetail>(await apiRequest<ApiEnvelope<CheckoutQuoteDetail>>(`/checkout/quotes/${encodeURIComponent(id)}`, {
        signal,
      })),
    enabled: Boolean(id),
    staleTime: 10 * 1000,
  });

export function useQuoteQuery(id: string) {
  return useQuery(quoteQueryOptions(id));
}

/**
 * Hook to generate a 10-minute server-verified pricing and tax quote.
 */
export function useCreateQuoteMutation() {
  return useMutation({
    mutationFn: async (body: CreateQuoteInput) =>
      unwrapApiData<CheckoutQuote>(await apiRequest<ApiEnvelope<CheckoutQuote>>("/checkout/quotes", {
        method: "POST",
        body,
      })),
  });
}

/**
 * Hook to submit an order atomically with idempotency key.
 */
export function useSubmitOrderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ quoteId, idempotencyKey }: SubmitOrderInput) => {
      if (idempotencyKey.trim().length < 8) {
        throw new Error("A valid idempotency key is required to submit an order.");
      }
      return apiRequest<ApiEnvelope<SubmittedOrder>>("/checkout/orders", {
        method: "POST",
        idempotencyKey,
        body: { quoteId },
      }).then((response) => unwrapApiData<SubmittedOrder>(response));
    },
    onSuccess: async (order) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: cartKeys.all }),
        queryClient.invalidateQueries({ queryKey: orderKeys.all }),
        queryClient.invalidateQueries({ queryKey: ["fulfilment", "slots"] }),
      ]);
      return order;
    },
  });
}

/**
 * Query options for fetching order details by ID.
 */
export const orderQueryOptions = (id: string, pollPaymentStatus = false) =>
  queryOptions({
    queryKey: orderKeys.detail(id),
    queryFn: async ({ signal }) =>
      unwrapApiData<OrderDetail>(await apiRequest<ApiEnvelope<OrderDetail>>(`/orders/${encodeURIComponent(id)}`, { signal })),
    enabled: Boolean(id),
    staleTime: 10 * 1000,
    refetchInterval: (query) => {
      const order = query.state.data;
      return order?.status === "pending_payment" && (pollPaymentStatus || !order.latestPaymentAttempt || order.latestPaymentAttempt.status === "creating") ? 3_000 : false;
    },
  });

export function useOrderQuery(id: string, pollPaymentStatus = false) {
  return useQuery(orderQueryOptions(id, pollPaymentStatus));
}

/**
 * Hook to cancel an order before cutoff time.
 */
export function useCancelOrderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orderId, reason }: { orderId: string } & CancelOrderInput) =>
      apiRequest<Order>(`/orders/${encodeURIComponent(orderId)}/cancel`, {
        method: "POST",
        body: { reason },
      }),
    onSuccess: (_, { orderId }) => {
      queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderId) });
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      queryClient.invalidateQueries({ queryKey: ["fulfilment", "slots"] });
    },
  });
}

/**
 * Hook to claim guest order ownership to authenticated customer account.
 */
export function useClaimOrderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orderId, claimToken }: { orderId: string } & ClaimOrderInput) =>
      apiRequest<Order>(`/orders/${encodeURIComponent(orderId)}/claim`, {
        method: "POST",
        body: { claimToken },
      }),
    onSuccess: (_, { orderId }) => {
      queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderId) });
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
    },
  });
}

/**
 * Hook to submit customer or supplier enquiry.
 */
export function useSubmitEnquiryMutation() {
  return useMutation({
    mutationFn: (data: EnquiryInput) =>
      apiRequest<{ id?: string; referenceNumber?: string; message?: string }>("/enquiries", {
        method: "POST",
        body: data,
      }),
  });
}
