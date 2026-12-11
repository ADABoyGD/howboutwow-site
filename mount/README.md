# Mount kit: put the store at `/store` on your site

The store runs as its own Vercel project. Your website proxies `/store/*` to it, so customers stay on your domain
and nothing is copied into the site.

| File | For | What it does |
|------|-----|--------------|
| `nextjs/store-rewrites.ts` | Next.js sites | `beforeFiles` rewrites for `/store`, product, buy, cart, confirmation, api, admin, ship, signup |
| `nextjs/middleware.ts` | Next.js sites (optional) | Passes the visitor IP and `FP_PROXY_KEY` to `/store/api/subscribe` for signup rate limiting |
| `nextjs/shop-links.ts` | Any site | The `/store/product/<id>` and `/store/buy/<SKU>` link pattern for buttons on your pages |
| `nextjs/FooterSignup.tsx` | Next.js sites (optional) | "Get on the list." form posting to `/store/api/subscribe` |
| `vercel/vercel.json` | Static or other sites on Vercel | The same rewrites as plain `vercel.json` |

## Steps

1. Deploy this repo as its own Vercel project and note its URL (e.g. `https://your-store-project.vercel.app`).
2. In each mount file, replace `https://YOUR-STORE-PROJECT.vercel.app` with that URL.
3. Add the rewrites to your site: Next.js, merge `store-rewrites.ts` into `next.config` rewrites; anything else on
   Vercel, merge `vercel/vercel.json` into the site's `vercel.json`.
4. Put your site's origins (`https://www.your-site.com`, `https://your-site.com`) in `store/config.json`
   `allowed_origins`, main one first.
5. If your site sends a Content Security Policy, allow `https://checkout.stripe.com` in `form-action` and
   `connect-src`.
6. Optional: add `middleware.ts` and set the same `FP_PROXY_KEY` on both Vercel projects.
7. Deploy the site, then check with a browser User-Agent: `/store` is 200, `/store/buy/<SKU>` is a 303 to
   `checkout.stripe.com` (once a product is live).

Not on Vercel? Any host that can proxy a path works: point `/store/*` at the store project the same way.
