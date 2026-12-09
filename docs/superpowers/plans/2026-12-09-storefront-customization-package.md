# Storefront Customization Package Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make buyer-editable storefront content easy to rebrand from one TypeScript configuration file and ship a Vietnamese customization guide plus paste-ready Gumroad Content copy.

**Architecture:** Add a data-only `config/storefront.ts` backed by stable types in `config/storefront.types.ts`. Frontend routes and components read brand, copy, SEO, and image data there; existing `lib/site.ts`, `lib/catalog.ts`, and `store/mock-api.ts` keep their current interfaces and local behavior while sourcing editable data from the config.

**Tech Stack:** Next.js 16.3.8 App Router, React 19, TypeScript 5, Tailwind CSS 4, GSAP, existing local mock store.

**Spec:** `docs/superpowers/specs/2026-12-09-storefront-customization-package-design.md`

## Global Constraints

- Keep every existing public route and local demo flow; do not remove or redesign the `store/` mock API.
- Do not add a CMS, database, runtime dependency, real payment processor, or production backend.
- Keep the config data-only: no JSX, rendering logic, server behavior, or API behavior.
- Store image references as public paths such as `/assets/hero.webp`; keep files under `public/assets/`.
- Centralize brand/business details, public-page copy and metadata, image references/alt text, catalogue seed data, and café-menu seed data.
- Keep generic form validation, account, and checkout interaction messages with their UI flows; document this boundary.
- Describe product prices and checkout as demo data/behavior in the guide and Gumroad copy.

## Review Focus

- A config image path with an incorrect filename or letter case must be caught by checking it against `public/assets/` before delivery.
- Product prices must remain integer minor units in the catalogue shape expected by the existing store adapter.
- Central data imports must not create a circular dependency between `config/`, `lib/catalog.ts`, and `store/mock-api.ts`.
- No buyer-editable copy or image list moved by the spec should remain duplicated in the pages/components that consume it.
- The Gumroad copy must not describe the local checkout as real payment processing or the local sample catalogue as live inventory.

---

### Task 1: Create the typed storefront configuration

**Files:**
- Create: `config/storefront.types.ts`
- Create: `config/storefront.ts`
- Modify: `lib/site.ts`
- Modify: `lib/catalog.ts`
- Modify: `store/mock-api.ts`

**Interfaces:**
- Produces: `storefront.brand`, `storefront.contact`, `storefront.navigation`, `storefront.seo`, `storefront.pages`, `storefront.images`, `storefront.catalog.categories`, `storefront.catalog.products`, and `storefront.cafeMenu`.
- Preserves: existing exports from `lib/site.ts` and `lib/catalog.ts`; existing `cafeSections` response shape and mock API routes.

- [ ] **Step 1: Define the config data types**

  In `config/storefront.types.ts`, define `StorefrontConfig`, `StorefrontProduct`, and the page/image data interfaces needed by the sections above. Reuse the existing product and café menu field names where possible so adapters can pass data through without changing the local mock API contract.

- [ ] **Step 2: Populate one source of truth**

  Create `config/storefront.ts`, export `storefront`, and check it with `satisfies StorefrontConfig`. Move the current brand/contact/navigation/SEO values from `lib/site.ts`, product categories/items from `lib/catalog.ts`, and café menu sections/items from `store/mock-api.ts` into clearly labeled sections. Keep existing sample values and integer-cent prices unchanged in this task.

- [ ] **Step 3: Keep existing imports compatible**

  Update `lib/site.ts` to re-export its current public constants from `storefront`. Update `lib/catalog.ts` to re-export current category/product types and values from `storefront` and keep `getProduct` and `formatPrice` available. Update `store/mock-api.ts` to source café sections from `storefront.cafeMenu` and the existing `/site` response's business name and normalized address from `storefront.brand` and `storefront.contact`. Preserve the current response shape and all mock request, auth, cart, order, and checkout logic.

- [ ] **Step 4: Check the data adapter integration**

  Run: `npm run lint`
  Expected: exit code 0.

  Run: `npm run build`
  Expected: all current routes compile and the local mock store keeps its existing type contracts.

- [ ] **Step 5: Commit Task 1**

  ```bash
  git add config/storefront.types.ts config/storefront.ts lib/site.ts lib/catalog.ts store/mock-api.ts
  git commit -m "refactor: centralize storefront seed configuration"
  ```

### Task 2: Move shared brand and image values into the config

**Files:**
- Modify: `components/header.tsx`
- Modify: `components/mobile-navigation.tsx`
- Modify: `components/footer.tsx`
- Modify: `components/contact-links.tsx`
- Modify: `components/site-intro.tsx`
- Modify: `components/cafe-hero.tsx`
- Modify: `components/hero-bowl-carousel.tsx`
- Modify: `components/account-page.tsx`
- Modify: `app/not-found.tsx`
- Modify: `config/storefront.types.ts`
- Modify: `config/storefront.ts`

**Interfaces:**
- Consumes: `storefront.brand`, `storefront.contact`, `storefront.navigation`, and named `storefront.images` entries created in Task 1.
- Produces: shared chrome and standalone UI art that use config values instead of hard-coded brand names, contact destinations, and image paths.

- [ ] **Step 1: Add any shared image and alt-text entries**

  Extend the config type and `storefront.images` with named references used by common UI, café hero, account/login/register art, not-found art, and the hero dish carousel. Keep current filenames and existing alt text as initial values.

- [ ] **Step 2: Wire shared chrome to the config**

  Update header, mobile navigation, footer, contact links, and site intro to read the brand name, navigation items, contact details, address, social URLs, and map URL from the config. Keep each component’s current layout and interaction behavior.

- [ ] **Step 3: Wire reusable image surfaces to named entries**

  Update `CafeHero`, `HeroBowlCarousel`, `AccountPage`, and the 404 page to read their image paths and alt text from the config. Preserve current image dimensions, `Image` props, carousel ordering, and account mode behavior.

- [ ] **Step 4: Check shared components**

  Run: `npm run lint`
  Expected: exit code 0.

  Run: `npm run build`
  Expected: shared layouts and all routes compile with the same navigation and interaction behavior.

- [ ] **Step 5: Commit Task 2**

  ```bash
  git add components/header.tsx components/mobile-navigation.tsx components/footer.tsx components/contact-links.tsx components/site-intro.tsx components/cafe-hero.tsx components/hero-bowl-carousel.tsx components/account-page.tsx app/not-found.tsx config/storefront.types.ts config/storefront.ts
  git commit -m "refactor: read shared storefront identity from config"
  ```

### Task 3: Centralize route copy, SEO, and page galleries

**Files:**
- Modify: `app/layout.tsx`
- Modify: `app/page.tsx`
- Modify: `app/about/page.tsx`
- Modify: `app/market/page.tsx`
- Modify: `app/cafe/page.tsx`
- Modify: `app/cafe/menu/page.tsx`
- Modify: `app/supply/page.tsx`
- Modify: `app/shop/page.tsx`
- Modify: `app/visit/page.tsx`
- Modify: `components/ingredient-story.tsx`
- Modify: `config/storefront.types.ts`
- Modify: `config/storefront.ts`

**Interfaces:**
- Consumes: page-specific config and image/gallery entries, including the home reasons, ingredient story, café gallery, and market gallery.
- Produces: routes that render the same current copy, metadata, image order, calls to action, and page behavior from `storefront` data.

- [ ] **Step 1: Add page content and SEO data**

  Extend `StorefrontConfig` with keys for home, about, market, café, café menu, supply, shop, and visit. Move each route’s headings, eyebrow labels, body copy, CTAs, metadata, and page-specific arrays into those keys. Preserve the current sample copy and CTA destinations.

- [ ] **Step 2: Replace route-local copies with config reads**

  Update the listed route files to read metadata and content from `storefront`. Keep JSX structure, animation hooks, responsive behavior, and existing links unchanged.

- [ ] **Step 3: Move the ingredient story caption and image data**

  Update `app/page.tsx` to pass the configured ingredient items and gallery arrays to `IngredientStory` and `PortfolioScrollGrid`. Move the café caption currently in `components/ingredient-story.tsx` into page content or a named config field and render it from props/config.

- [ ] **Step 4: Check route migration and data coverage**

  Run: `npm run lint`
  Expected: exit code 0.

  Run: `npm run build`
  Expected: every existing route compiles and no configuration data is missing from the current page rendering.

- [ ] **Step 5: Commit Task 3**

  ```bash
  git add app/layout.tsx app/page.tsx app/about/page.tsx app/market/page.tsx app/cafe/page.tsx app/cafe/menu/page.tsx app/supply/page.tsx app/shop/page.tsx app/visit/page.tsx components/ingredient-story.tsx config/storefront.types.ts config/storefront.ts
  git commit -m "refactor: centralize storefront page content"
  ```

### Task 4: Write buyer customization and Gumroad content docs

**Files:**
- Create: `docs/CUSTOMIZING.md`
- Create: `docs/GUMROAD-CONTENT.md`
- Modify: `README.md`

**Interfaces:**
- Consumes: final names and shapes in `config/storefront.ts`, asset locations under `public/assets/`, and the repository’s actual local-demo behavior.
- Produces: Vietnamese buyer instructions, English paste-ready Gumroad Content copy, and a README link to both documents.

- [ ] **Step 1: Write the customization guide**

  In `docs/CUSTOMIZING.md`, explain the fastest edit path through `config/storefront.ts`, how to replace an image while preserving its filename, how to add a new image and update its path and alt text, how to change catalogue/menu data, how to preview the site, and how to troubleshoot TypeScript and missing-image errors. Include format and practical dimensions for the real image layouts in this repository; note that public paths are case-sensitive on production hosts. State which generic interaction copy stays in UI files.

- [ ] **Step 2: Write paste-ready Gumroad Content**

  In `docs/GUMROAD-CONTENT.md`, provide a clean English buyer-facing content body with headings for included files/features, customization points, requirements, quick start, and demo limitations. State that catalogue prices are sample data and checkout is local demo behavior that does not charge a card or process a real order.

- [ ] **Step 3: Link the docs from the README**

  Add a concise “Customize this template” section in `README.md` that links to both files and points buyers to `config/storefront.ts` and `public/assets/` as their primary edit locations.

- [ ] **Step 4: Check documentation against the repository**

  Confirm every path, command, configuration key, image recommendation, and demo limitation in both documents matches the implemented code. Do not publish or upload anything to Gumroad.

- [ ] **Step 5: Commit Task 4**

  ```bash
  git add docs/CUSTOMIZING.md docs/GUMROAD-CONTENT.md README.md
  git commit -m "docs: add storefront customization and Gumroad copy"
  ```

### Task 5: Run final package checks

**Files:**
- Check: all files listed in Tasks 1–4.

- [ ] **Step 1: Check whitespace and remaining hard-coded content**

  Run: `git diff --check`
  Expected: no whitespace errors.

  Search `app`, `components`, `lib`, and `store` for the migrated brand, route copy, catalogue/menu data, and `/assets/` arrays. Expected: buyer-editable values live in the config; remaining UI interaction copy and non-config decorative references are limited to the boundary documented in `docs/CUSTOMIZING.md`.

- [ ] **Step 2: Check referenced assets**

  Compare every path in `storefront.images`, catalogue items, and café menu items with files under `public/assets/`. Expected: every configured path resolves to an existing file with matching filename case.

- [ ] **Step 3: Run the project checks**

  Run: `npm run lint`
  Expected: exit code 0.

  Run: `npm run build`
  Expected: exit code 0 and every current route remains available.

- [ ] **Step 4: Review the buyer-facing outputs**

  Read `docs/CUSTOMIZING.md` while following its steps against `config/storefront.ts`; confirm a buyer can change the brand, page copy, contact details, gallery image, catalogue, and café menu without editing page/component files. Read `docs/GUMROAD-CONTENT.md` as a paste-in artifact and verify all demo limitations are explicit.
