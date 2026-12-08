This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## API integration status

TanStack Query is provided by `components/query-provider.tsx` in the root layout.
Copy `.env.example` to `.env.local`, set `NEXT_PUBLIC_API_BASE_URL` to the actual
backend URL including `/api/v1`, and restart the development server.

`store/index.ts` sends cookies with requests, supports CSRF, version and
idempotency headers, and exposes structured API errors. Tokens are not stored in
localStorage. `store/` provides TanStack Query hooks, divided domain types (`store/types/`),
and Zod validation schemas (`store/validations/`).
Queries accept cancellation signals; mutations do not automatically retry.

**Integration is not complete:** the supplied OpenAPI has no response schemas or
auth endpoints, and the declared `/session` URL returned 404 when checked.
Query response values deliberately remain `unknown` until the real contract is
available. Existing screens still use their current demo data; the new queries
are not yet connected to those screens. Confirm the session response, cookie
name, CSRF flow, auth endpoints and their request/response schemas before
connecting account forms and route protection. The older backend blueprint has
different endpoint paths and must not be used as an assumed live API contract.

Next.js 16 names middleware `proxy.ts`. Adding an auth proxy also requires
removing `output: 'export'` from `next.config.ts` and deploying a Next.js server.
The proxy and that deployment change are pending the actual auth contract.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
