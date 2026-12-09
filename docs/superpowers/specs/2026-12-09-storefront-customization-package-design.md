# Storefront Customization Package Design

## Goal

Prepare the front end of this Next.js storefront as a source-code product that a
buyer can rebrand without hunting through route and component files. The buyer's
main editing surface will be one typed TypeScript configuration file. The
deliverables are:

1. A centralized storefront configuration for brand details, contact/location,
   page copy, image references, product catalogue, and café menu.
2. A practical guide for replacing images and editing the configuration.
3. A Gumroad product-content draft the seller can paste into the Content editor.

The Gumroad draft will describe the repository honestly as a customizable
Next.js storefront starter. The existing checkout is local demo behavior; it
does not process real payments or connect to a production backend.

Keep every existing route and local demo flow. The `store/` folder is a local
mock API/data layer and currently does not send requests to an external backend.
This work does not remove that folder or change its request behavior; it only
centralizes its buyer-editable catalogue/menu seed data alongside the front-end
content.

## Current State

- Brand and contact data live in `lib/site.ts`.
- Marketing copy, metadata, and image arrays are defined across `app/**/page.tsx`
  and components such as `components/ingredient-story.tsx`.
- Product catalogue data is in `lib/catalog.ts`.
- Café menu seed data is in `store/mock-api.ts`.
- Image files live under `public/assets/`; page and component code references
  them with public paths such as `/assets/store.webp`.
- The README describes the local mock API and demo checkout behavior.

## Approaches Considered

### A. One typed storefront configuration — recommended

Create one clearly sectioned `config/storefront.ts`. Move the buyer-editable
brand details, public page copy, image paths and alt text, catalogue, and café
menu into it. Route and component files keep layout and behavior but read their
editable values from this configuration. This best matches the requested
single-file editing workflow and lets TypeScript flag malformed data.

### B. Keep per-page data files

Leave content near each route and document where each part lives. This requires
less migration but leaves buyers searching across many files, which conflicts
with the requested simple editing experience.

### C. Add a CMS

A CMS would remove the need to edit code, but adds a service, setup, and runtime
dependencies. The seller selected a code configuration file, so this is out of
scope.

## Proposed Design

### Configuration surface

Add `config/storefront.ts` as a data-only module. Keep its sections in a stable,
documented order:

1. `brand`: display name and concise brand description.
2. `contact`: email, phone, social URLs, address, map URL, and opening hours.
3. `navigation` and `seo`: public navigation labels and page titles/descriptions.
4. `pages`: editable headings, eyebrow text, body copy, calls to action, and
   section copy for the marketing pages.
5. `images`: named image references and alt text for the home, about, market,
   café, visit, and shared galleries.
6. `catalog`: categories and demo products, including price, unit, summary,
   image path, and image fit.
7. `cafeMenu`: menu sections and items, including price, description, dietary
   labels, and image references.

Type the object with `satisfies` against a small shared config type. Keep the
type definition outside the editable data file so buyers can edit values without
having to understand application internals. Do not put React elements, rendering
logic, or server behavior in the configuration.

The configuration covers brand/business details, marketing-page copy and
metadata, photo galleries and alt text, product catalogue, and café menu. Generic
interaction copy such as validation errors, account labels, and checkout status
messages stays with the relevant UI flow; the customization guide will identify
this boundary so the package does not imply every string is in the config.

Images remain files under `public/assets/`. The configuration stores public
paths (for example `/assets/hero.webp`), not filesystem paths. A buyer can either
replace an existing file while keeping its name or add a file and change the
matching path and alt text in the configuration. Decorative CSS textures that
are not part of the editorial image sets will be listed separately in the guide.

### Application integration

- Marketing routes and shared content components read public copy and image
  entries from `config/storefront.ts`.
- `lib/catalog.ts` preserves its existing exports while re-exporting catalogue
  values from the configuration, so store consumers do not need a new data API.
- `store/mock-api.ts` reads café menu seed data from the configuration; request,
  cart, account, and checkout behavior remains where it is.
- `lib/site.ts` preserves its existing exports for contact/address consumers,
  but sources those values from the central configuration. This avoids changing
  unrelated consumers while keeping one editable source of truth.
- The central config is the source of truth. Do not leave duplicate buyer-facing
  copies of the same brand, address, menu, or image list in components.

### Customization documentation

Add `docs/CUSTOMIZING.md` with a short, task-first workflow:

1. Find the relevant named section in `config/storefront.ts`.
2. Replace the sample text and business details.
3. Add or replace images in `public/assets/` and update the image path and alt
   text together.
4. Edit product and café menu sample data in the same configuration.
5. Run the documented local preview and check all public pages, image crops,
   links, and mobile layouts before deployment.

Include recommended image formats and practical dimensions based on the actual
layouts, explain that paths are case-sensitive on production hosts, and provide
a troubleshooting checklist for missing images and TypeScript errors.

### Gumroad content

Add `docs/GUMROAD-CONTENT.md` containing ready-to-paste English copy for the
Gumroad Content field shown in the supplied screenshot. Organize it with clear
headings and short sections: what the buyer receives, what can be customized,
requirements, quick-start steps, and demo limitations. Avoid claims of real
payments, production backend, or business-ready live inventory.

The screenshot is reference context for the target editor only. No Gumroad
account changes, uploads, publishing, or external messages are part of this
work.

## Behavior and Error Handling

- This change is limited to the editable front-end content/data source. It does
  not add a CMS, database, or new runtime dependency.
- Existing routes and storefront interactions continue to render from local
  configuration data.
- Keep `store/` and its local mock request behavior in place. No API transport,
  auth, cart, checkout, or order-flow behavior is changed.
- TypeScript should catch incorrect configuration shapes during validation.
- A misspelled or missing public image path still results in a missing asset;
  the guide must show the expected path format and a way to check every image.
- Product prices remain sample data unless the buyer updates them. The guide and
  Gumroad copy must say so.
- Demo checkout and local storage behavior remain clearly identified as demo
  behavior.

## Verification

- Run the repository lint command and production build after integration.
- Search for remaining hard-coded copies of the migrated brand, page, catalogue,
  menu, and image content in routes/components.
- Confirm all referenced public assets exist.
- Review the customization guide against the actual configuration structure.
- Review the Gumroad draft for paste-ready formatting and honest feature claims.

## Scope Exclusions

- No CMS or visual admin editor.
- No real payment processor, backend, hosting, or deployment setup.
- No removal of `store/`, public routes, or local demo interactions.
- No changes to Gumroad itself.
- No visual redesign of the existing storefront.
- No removal of the demo flows; only their buyer-facing limitations are
  documented accurately.
