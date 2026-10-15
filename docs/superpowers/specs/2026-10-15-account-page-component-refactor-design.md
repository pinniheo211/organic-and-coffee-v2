# Account page component refactor

## Goal

Make the account page easier to maintain by extracting its large tab and navigation interfaces into focused components. Preserve the current UI, copy, routing, API calls, authentication behavior, form behavior, and tab state.

## Current structure

`app/account/page.tsx` is a client page of roughly 1,050 lines. It owns account and address queries, profile/password/address mutations, form state and handlers, authentication guards, page loading and signed-out states, sidebar navigation, and five account panels. The credit-card panel is already a separate component. `components/account-page.tsx` is the login/register screen and is outside this refactor.

## Proposed structure

Keep `app/account/page.tsx` as the account container. It remains responsible for queries, mutations, form state, callbacks, session checks, routing, and the page-level layout.

Extract focused UI components under `components/account/`:

- `account-sidebar.tsx` — account identity, tab buttons, order count, and sign-out action.
- `profile-tab.tsx` — profile display and edit form.
- `orders-tab.tsx` — order list, loading/error/empty states, pagination, and tracking links.
- `addresses-tab.tsx` — saved addresses and address creation form.
- `security-tab.tsx` — password change form.
- `account-loading-state.tsx` and `account-signed-out.tsx` — the page-level loading and signed-out views.
- `types.ts` — the shared `AccountTab` type and sidebar props; keep other prop types local to their component files.

Continue using the existing `CreditCardPanel` for the credit-card tab. Do not introduce new API hooks or move data-fetching and mutation logic into extracted tabs.

## Data and interaction flow

The page passes each component only the data, state, and callbacks it currently uses. Inputs remain controlled by the same parent state and submit to the same handlers. Tab selection, the `?tab=orders` entry behavior, account links, logout routing, pagination requests, and mutation invalidation remain unchanged.

## Compatibility requirements

- Preserve rendered copy, DOM order, responsive layout, class names, and existing icon use.
- Preserve authentication and error handling, including the current account route protection.
- Preserve the currently configured order page size and API request behavior.
- Do not change order or profile data shapes, API endpoints, or backend assumptions.
- Keep the refactor limited to the account page and its extracted components.

## Verification

Review the before/after JSX and prop wiring for behavioral parity. Do not add or run tests as part of this refactor unless requested.
