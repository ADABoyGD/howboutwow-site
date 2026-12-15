# Merch Store Kit

A complete online merch store you mount at `/store` on your own website: storefront, cart, Stripe Checkout,
an order book, an email list, and Printify print-on-demand fulfillment with tracking. Your store is two files,
`store/config.json` (name, colors, sections, shipping) and `store/catalog.json` (products). Everything else is
the program and stays as it is.

Bots: start with `START-HERE.md`. It walks setup end to end. Then `store/OPERATOR.md` for running the store and
making merch. Order and email details are in `store/ORDERS.md`; the email list is in `store/SUBSCRIBERS.md`.

## Quick start

1. Make your own copy of this repo (one private copy per store).
2. Open accounts: Vercel, Stripe, Upstash Redis (through the Vercel Marketplace), Printify. Resend is optional,
   for order emails.
3. Fill in `store/config.json`: name, tagline, headline, colors, sections, `allowed_origins`.
4. Import the repo into Vercel as its own project, add the env vars below, deploy.
5. Mount it at `/store` on your site with a rewrite from [`mount/`](mount/README.md).
6. Add the Stripe webhook (`https://www.your-site.com/store/api/stripe-webhook`) and the Printify webhook.
7. Make the first drop with the merch factory (`store/OPERATOR.md`), check it, and switch it live.

A bot with repo and terminal access can do all of this from `START-HERE.md`. The owner signs up for the accounts,
pastes keys into Vercel, and says go on anything that costs money or goes public.

## What you need

- Node 20 or newer (`npm test` and the tools need nothing else; there are no npm dependencies)
- A website you control, on Vercel or anywhere that can rewrite `/store/*` to another host
- Stripe account (payments), Upstash Redis (order book and email list), Printify account with a shop set up
  for API use and a Personal Access Token (fulfillment)
- An image tool for the art (Grok, ChatGPT, Midjourney or similar). Designs and model photos come from there.

## What you get

- **Storefront** at `/store`: hero line, one section per collection (Hoodies, Jackets, Sweatsuits, Jerseys,
  Hats by default), product pages at `/store/product/<id>` with share tags, suggested products from `pairs`.
- **Cart**: drawer plus `/store/cart`, quantities, subtotal.
- **Direct buy links**: `/store/buy/<SKU>` sends a customer straight to Stripe Checkout for one item. Put these
  on your site, in posts, on flyers.
- **Checkout**: Stripe Checkout. Printify merch is charged Printify's live US shipping rate at checkout, so
  you never eat postage.
- **Confirmation** page at `/store/confirmation`.
- **Order book**: every paid order is saved in Upstash Redis and numbered (`ST-1001`, `ST-1002`, or your own
  prefix). `/store/admin` lists orders, marks them shipped, retries Printify, and exports CSV.
- **Fulfillment**: Printify lines become Printify orders automatically. How Bout Wow sends paid orders
  directly to production (`send_to_production: true`), as authorized by the owner. Printing incurs Printify charges.
- **Tracking**: the Printify shipment webhook records tracking and, when emails are on, tells the customer.
- **Emails** (off until you switch them on): thank-you and shipping emails through Resend.
- **Email list**: footer signup form, CSV export, signed unsubscribe links.
- **Merch factory**: `tools/merch-factory.js` turns a design image into a Printify product and a catalog
  listing in one command. `store/merch-menu.json` is a ready menu of 50 clothing styles to pick from.

## How it fits together

```
your site (www.your-site.com)
   └─ /store/*  ── rewrite ──▶  your-store-project.vercel.app  (this repo)
                                  ├─ public/   storefront, cart, confirmation, admin, signup.js, store.css
                                  ├─ api/      Vercel functions (Web Request/Response handlers)
                                  ├─ lib/      Stripe, Printify, Upstash, email, ledger, subscribers
                                  ├─ store/    config.json + catalog.json (bundled into every function)
                                  └─ tools/    merch factory, catalog check, local dev server
Stripe ── webhook ──▶ /store/api/stripe-webhook      Printify ── webhook ──▶ /store/api/printify-webhook
```

| Path | Handler | What it does |
|------|---------|--------------|
| `/store`, `/store/cart`, `/store/confirmation` | `public/` | Static pages |
| `/store/product/<id>` | `api/product.js` | Server-rendered product page with share tags |
| `/store/buy/<SKU>` | `api/buy.js` | One unit to Stripe Checkout (303). Link previewers and bots get the product page. |
| `/store/api/checkout` | `api/checkout.js` | Cart to Stripe Checkout session |
| `/store/api/catalog` | `api/catalog.js` | Catalog JSON for the storefront |
| `/store/api/stripe-webhook` | `api/stripe-webhook.js` | Signed Stripe events to the order book, fulfillment, emails |
| `/store/api/printify-webhook` | `api/printify-webhook.js` | Signed Printify shipment events to tracking and email |
| `/store/api/order-status` | `api/order-status.js` | Confirmation page lookup |
| `/store/api/admin-orders` | `api/admin-orders.js` | Admin API (Bearer `ADMIN_TOKEN`), CSV export |
| `/store/api/stripe-sync` | `api/stripe-sync.js` | Admin: link catalog SKUs to Stripe prices |
| `/store/api/subscribe` | `api/subscribe.js` | Email list signup and unsubscribe |
| `/store/ship/<id>` | `api/ship.js` | Optional warehouse "mark shipped" page (signed link) |

Mount files for Next.js and plain `vercel.json` sites are in [`mount/`](mount/README.md).

## Your store settings (`store/config.json`)

| Key | What it does |
|-----|--------------|
| `name`, `tagline` | Store name (shows in the header, page titles, emails) and a one-liner |
| `headline`, `subhead` | Big hero text at the top of `/store` |
| `theme` | `accent`, `ink`, `paper`, `muted`, `line` as hex colors. The whole store restyles from these. |
| `sections` | Storefront sections in order: `{ "title", "collection", "blurb" }`. A product shows in the section whose `collection` matches its own. Products with no matching section still show, grouped by collection. |
| `allowed_origins` | Every origin that mounts the store, first one is your main site (e.g. `https://www.your-site.com`). Checkout returns customers there. |
| `shipping` | Countries and flat options. Printify merch adds Printify's live rate on top automatically. |
| `checkout` | `promo_codes`, `automatic_tax`, and promo `codes` if you add any (see OPERATOR.md) |
| `default_fulfiller`, `fulfillers` | `printify` by default. `warehouse` is a manual adapter for anything you ship yourself. |

## Products (`store/catalog.json`)

```jsonc
{
  "products": [
    {
      "id": "brand-hoodie",              // URL slug: /store/product/brand-hoodie
      "title": "Brand Hoodie",
      "brand": "Brand",
      "type": "Apparel",
      "collection": "Hoodies",           // which storefront section it lands in
      "description": "Heavy fleece, front print, made to order.",
      "images": ["https://.../model-wearing-it.webp"],
      "tags": ["hoodie"],
      "pairs": ["brand-cap"],            // suggested with it
      "fulfiller": "printify",
      "variants": [
        { "sku": "BR-HOODIE-BLACK-M", "title": "Black / M", "price_cents": 4999, "active": true,
          "printify_product_id": "<24-hex id>", "printify_variant_id": 12345 }
      ],
      "coming_soon": true                // optional: shows "Coming soon" with no buy button
    }
  ]
}
```

The merch factory writes the Printify fields for you. `npm run check` fails on a Printify variant with no Printify
IDs (it could be bought but never fulfilled) and warns on a listing with no photo.

Optional product fields: `size_chart` (`{ title, note, headers, rows }`), `button_label`, `card_line`,
`checkout_note`, `subscription` (monthly product, see ORDERS.md), `stripe_product_id`.

## Environment variables

Names only. Values live in Vercel (Project, Settings, Environment Variables) and are never committed, pasted
in chat or printed in logs. Generate random ones with `openssl rand -hex 32`.

| Name | Needed | What it does |
|------|--------|--------------|
| `STRIPE_SECRET_KEY` | yes | Secret key of your Stripe account |
| `STRIPE_WEBHOOK_SECRET` | yes | Signing secret of your Stripe webhook endpoint |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | yes | Upstash Redis (the Vercel Marketplace integration sets these; `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` also work) |
| `ADMIN_TOKEN` | yes | Password for `/store/admin` and the admin API. Long random string. |
| `UNSUBSCRIBE_SECRET` | yes | Signs unsubscribe links. Random string. |
| `STORE_PUBLIC_BASE` | yes | Public store URL used in emails and links, e.g. `https://www.your-site.com/store` |
| `STORE_ORIGIN` | recommended | This Vercel project's own origin, e.g. `https://your-store-project.vercel.app`, so signups work on the direct URL too |
| `ORDER_PREFIX` | optional | Order number prefix, default `ST` (`ST-1001`). Two or three letters from your brand. |
| `STORE_TIMEZONE` | optional | IANA time zone for the CSV ledger, default `America/Chicago` |
| `PRINTIFY_TOKEN` | for Printify | Printify Personal Access Token |
| `PRINTIFY_SHOP_ID` | for Printify | Printify shop ID |
| `PRINTIFY_WEBHOOK_SECRET` | for tracking | Secret used when registering the Printify webhook |
| `RESEND_API_KEY` | for emails | Resend API key |
| `ORDER_EMAIL_FROM` | for emails | Sender on a domain verified in Resend, e.g. `Your Brand <orders@your-site.com>` |
| `ORDER_EMAIL_REPLY_TO` | optional | Where customer replies go (defaults to `ORDER_EMAIL_FROM`) |
| `ORDER_EMAILS_ENABLED` | switch | `true` sends thank-you and shipping emails. Off by default. |
| `SIGNUP_NOTIFY_TO`, `SIGNUP_NOTIFY_ENABLED` | optional | Get an email for each new list signup |
| `CHECKOUT_PROMO_CONSENT` | optional | `dropdown` adds an "emails?" field at checkout; `stripe` uses Stripe's own checkbox (accept Stripe's Checkout terms first); unset means none |
| `FP_PROXY_KEY` | optional | Shared with your site's middleware so signups are rate-limited per visitor |
| `THREEPL_EMAIL`, `THREEPL_EMAILS_ENABLED`, `SHIP_LINK_SECRET` | optional | Only if a warehouse ships non-Printify items for you |
| `STORE_DIR` | dev/test | Use another folder instead of `store/` |

## Testing

```
npm test          # unit tests, no network, no secrets
npm run check     # validates store/config.json and store/catalog.json
npm run dev       # local preview at http://localhost:3000/store/
```

The tests run on a frozen sample store in `test/fixtures/store` (an older public catalog from the store this kit
came from). Leave it as it is; your store lives in `store/`.

After a deploy, check with a browser User-Agent (`/store/buy/<SKU>` sends bots to the product page on purpose):

```
UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36'
curl -s -o /dev/null -w '%{http_code}\n' -A "$UA" https://www.your-site.com/store                        # 200
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' -A "$UA" https://www.your-site.com/store/buy/<SKU> # 303 to checkout.stripe.com
```

Use Stripe test mode keys until the first real launch. Don't complete a live checkout to test.

## Security

- Never print, echo, commit or paste a secret: Stripe keys, webhook secrets, `ADMIN_TOKEN`, the Printify token,
  the Resend key. Names are fine; values are not.
- Secrets live only in Vercel env vars. `.env` is git-ignored.
- The owner has authorized automatic Printify production for paid orders. Emails remain off until switched on;
  other publication and spending decisions still require approval (see OPERATOR.md).

## Reselling and new stores

Nothing in this repo belongs to one store. Every store gets its own copy, its own accounts and its own keys, and
nothing is shared between copies. To hand the kit to a new owner:

1. Copy the repo (template, fork into their account, or a fresh push of the files).
2. Leave `store/config.json` and `store/catalog.json` as the blank slots, or fill them with the new brand.
3. Remove any owner-specific README files (named like `fri-morning-<name>-README.md`) from earlier hand-offs.
4. Point their bot at `START-HERE.md`.

The sample product in `store/catalog.json` is a placeholder marked Coming soon. It can't be bought, and the merch
factory replaces it with real listings.
