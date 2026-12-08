"use client";

import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { ApiError, apiRequest, unwrapApiData } from "./index";
import type {
  AddCartLineInput,
  Cart,
  ImportCartInput,
  UpdateCartLineInput,
} from "./types/cart";

export const cartKeys = {
  all: ["cart"] as const,
  detail: () => [...cartKeys.all, "current"] as const,
};

type ApiRecord = Record<string, unknown>;

function isApiRecord(value: unknown): value is ApiRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function unwrapCartResponse(response: unknown): Cart {
  if (!isApiRecord(response)) throw new ApiError("The server returned an invalid cart.", 0, "INVALID_CART_RESPONSE");
  const cart = unwrapApiData<unknown>(response);
  if (!isApiRecord(cart)) throw new ApiError("The server returned an invalid cart.", 0, "INVALID_CART_RESPONSE");
  if (!Array.isArray(cart.lines) || typeof cart.goodsSubtotalMinor !== "number") {
    throw new ApiError("The server returned an invalid cart.", 0, "INVALID_CART_RESPONSE");
  }
  return cart as unknown as Cart;
}

/**
 * Query options for fetching server-managed cart.
 */
export const cartQueryOptions = () =>
  queryOptions({
    queryKey: cartKeys.detail(),
    queryFn: async ({ signal }) => unwrapCartResponse(await apiRequest<unknown>("/cart", { signal })),
    staleTime: 10 * 1000,
  });

/**
 * Hook to retrieve server cart.
 */
export function useCartQuery() {
  return useQuery(cartQueryOptions());
}

/**
 * Hook to add a catalog product line to the cart.
 */
export function useAddCartLineMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    onMutate: () => queryClient.cancelQueries({ queryKey: cartKeys.detail() }),
    mutationFn: (input: AddCartLineInput) => {
      if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 99) {
        throw new ApiError("Choose a quantity from 1 to 99.", 400, "INVALID_QUANTITY");
      }
      if (!input.productId) {
        throw new ApiError("This product is not available to add right now.", 400, "PRODUCT_UNAVAILABLE");
      }

      return apiRequest<unknown>("/cart/lines", {
        method: "POST",
        body: {
          productId: input.productId,
          quantity: input.quantity,
          kind: input.kind ?? "shop",
        },
      }).then(unwrapCartResponse);
    },
    onSuccess: (updatedCart) => {
      queryClient.setQueryData(cartKeys.detail(), updatedCart);
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.detail() });
    },
  });
}

/** Convert known cart API failures into concise messages suitable for the shop UI. */
export function getCartMutationErrorMessage(error: unknown): string {
  const code = error instanceof ApiError ? error.code?.toUpperCase() ?? "" : "";
  const message = error instanceof Error ? error.message.toLowerCase() : "";

  if (code.includes("UNSUPPORTED_ITEM_KIND") || message.includes("cafe") || message.includes("café")) {
    return "Café items can’t be added to this basket yet.";
  }
  if (code.includes("QUANTITY") || message.includes("quantity")) {
    return "Choose a whole-number quantity from 1 to 99.";
  }
  if (
    /CART.*LIMIT|LIMIT.*CART|MAX.*LINES|LINE.*LIMIT|TOO_MANY.*LINES/.test(code) ||
    (message.includes("cart") && /limit|maximum|too many/.test(message))
  ) {
    return "Your basket has reached its item limit. Remove an item before adding more.";
  }
  if (
    /UNAVAILABLE|OUT_OF_STOCK|NOT_AVAILABLE|PRODUCT.*(NOT_FOUND|ARCHIVED|INACTIVE)/.test(code) ||
    /unavailable|not available|no longer available|out of stock/.test(message)
  ) {
    return "This product is no longer available. Please refresh the shop and try another item.";
  }
  if (error instanceof ApiError && error.status === 404) {
    return "This product is no longer available. Please refresh the shop and try another item.";
  }
  return "We couldn’t add this item right now. Please try again.";
}

/**
 * Hook to update a cart line's quantity with optional optimistic locking version.
 */
export function useUpdateCartLineMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ lineId, quantity, version }: UpdateCartLineInput) =>
      apiRequest<unknown>(`/cart/lines/${encodeURIComponent(lineId)}`, {
        method: "PUT",
        version,
        body: { quantity },
      }).then(unwrapCartResponse),
    onSuccess: (updatedCart) => {
      queryClient.setQueryData(cartKeys.detail(), updatedCart);
    },
  });
}

/**
 * Hook to remove a line item from the cart.
 */
export function useRemoveCartLineMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ lineId, version }: { lineId: string; version?: number }) =>
      apiRequest<unknown>(`/cart/lines/${encodeURIComponent(lineId)}`, {
        method: "DELETE",
        version,
      }).then(unwrapCartResponse),
    onSuccess: (updatedCart) => {
      queryClient.setQueryData(cartKeys.detail(), updatedCart);
    },
  });
}

/**
 * Hook to import local basket items into server-managed cart.
 */
export function useImportCartMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ImportCartInput) =>
      apiRequest<{ message?: string; cart?: Cart }>("/cart/import", {
        method: "POST",
        body: input,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
    },
  });
}
