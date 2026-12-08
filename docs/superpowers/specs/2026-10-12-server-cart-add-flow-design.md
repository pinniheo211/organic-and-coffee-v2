# Server-backed add-to-basket flow design

Date: 2026-10-12
Status: Awaiting user review

## Goal

Connect the existing shop add-to-basket entry points to the current server cart API so a successful add is reflected by the cart badge and basket view, with server-provided quantities and totals. The server remains authoritative for price and cart state.

## Current repository evidence

- `store/cart.ts` already exposes `useCartQuery` and `useAddCartLineMutation`; the add mutation posts to `/cart/lines` and caches the returned cart at `['cart', 'current']`.
- `store/types/cart.ts` currently models a cart as `items`, `subtotal`, and `itemCount`, but does not model `available` or the complete backend response contract.
- The current add controls in `components/add-to-basket.tsx` and `components/shop-catalog.tsx` use `CartProvider.add`, which writes `{slug, qty}` rows to `organic-market-basket` in localStorage.
- `components/header.tsx`, `components/mobile-navigation.tsx`, `components/basket-view.tsx`, and `components/checkout-form.tsx` also read that local provider. Basket and checkout totals are calculated using demo catalogue prices.
- API catalog products already include an `id`; the catalog UI currently maps the API product into a local `Product` shape and drops that ID. Product detail pages use a static catalogue.
- The current OpenAPI describes `POST /cart/lines` with a UUID `productId`, integer `quantity` from 1 to 99, and optional `kind` defaulting to `shop`. The user-confirmed live contract further specifies a complete updated cart response, server-owned prices, session-owned cart creation/retrieval, version increments, and error cases.

## Chosen approach

Use the server cart as the source of truth for the shop cart surfaces involved in this task: add controls, desktop/mobile cart counts, and basket view. Keep the existing TanStack Query API layer and cart query key. Preserve the existing localStorage key for compatibility, but do not hydrate it into or write server cart state from it. Do not implement local-cart import or migration in this change.

Catalog add controls must pass the backend product UUID, not a slug. The shop catalog should preserve the API `id` when adapting catalog results. Product detail add controls should use the product detail query's backend ID and should be unavailable while that ID is unresolved; they must not invent an ID from a slug. A missing ID produces a clear unavailable state or user-facing error rather than a malformed request.

For an add, validate and cap the selected quantity at the backend contract boundary (integer, 1–99), submit only `{productId, quantity, kind: 'shop'}` (or omit `kind` where existing API typing makes the default clearer), disable the initiating control while pending, and prevent repeated submits. On success, set the exact returned cart in the query cache and show a success message. Do not derive authoritative cart line totals or subtotal from local product prices.

The basket view reads the server cart response. It displays backend line names, quantities, line totals, subtotal, item count, and availability. Availability is a display signal only and must not be described as a reservation. Existing cart update/remove UI can be retained only where it can use server line IDs and server mutations; it must not silently mutate localStorage as a substitute. If those controls are not part of the add flow surface, they should be disabled or explicitly left outside this implementation rather than creating a second source of truth.

Translate structured API errors into concise user-facing messages, including unavailable product, invalid quantity, cart line/cart limit, and unsupported café kind. Preserve a useful generic message for unknown/network errors. No request should contain client price, subtotal, or total.

## Scope and non-goals

In scope:

- Connect product detail and shop catalog add actions to `POST /cart/lines`.
- Use returned cart data to update visible server-cart count and basket contents/totals.
- Prevent duplicate submissions while pending and show success/error feedback.
- Stop the legacy localStorage cart from overwriting the server cart.
- Represent/display backend `available` status without implying inventory reservation.
- Keep API errors actionable and friendly.

Out of scope:

- Reworking checkout/quote/order submission. The current checkout is a preview flow that reads the legacy local cart and is not a valid server-cart checkout; this must be surfaced as a known integration boundary in implementation/reporting, not silently treated as working with the new cart.
- Importing, merging, or deleting legacy localStorage basket contents.
- Café cart support. Café additions remain unsupported and should receive a clear message if any existing entry point attempts them.
- Inventory reservation; stock must be checked again by checkout per backend behavior.
- Broad catalogue or visual redesign.

## Data and error handling

- Add input is `{productId: string, quantity: number, kind?: 'shop'}`.
- Enforce quantity as a finite integer in `[1, 99]` in the UI and mutation boundary.
- Successful response replaces the cached current cart; no optimistic price or total calculation.
- Error code/status mapping should be based on actual `ApiError.code`, status, and response details found in repository contract or backend errors. At minimum, map unsupported café, invalid quantity, unavailable product, and cart limits; retain a fallback message.
- A successful add does not reserve stock. Show `available` as current status only.
- Query loading/error states must not report an empty cart as if the server had confirmed it.

## Verification criteria

- Shop catalog and product detail add actions submit backend product ID and selected integer quantity, without price fields.
- Pending state disables the relevant add button and prevents duplicate activation.
- A successful response becomes the exact cached cart and visible badge/basket totals use its values.
- Legacy `organic-market-basket` data cannot overwrite the server cart.
- Each required API failure has a readable message; unknown errors have a fallback.
- Availability is displayed without reservation language.
- No tests are to be added or run unless requested; use static inspection/build validation only if needed after implementation.

## Known limitation

After this change, checkout remains the existing local preview flow and will not consume server cart lines. The add/basket flow must not claim that checkout submits the server cart. A separate follow-up will be needed to integrate checkout with the server cart and revalidate inventory.
