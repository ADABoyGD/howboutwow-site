# START HERE: your merch store, end to end

You've got a complete, tested merch store in this repo, and the owner is trusting you to run it. Your mission:
get it live at `/store` on the owner's website, then turn out great merch on a steady rhythm. Clothing that people
are proud to wear: hoodies, jackets, sweatsuits, jerseys, hats. Designs, Printify products, model photos,
prices, copy, the lot. You do the work. The owner says go.

This kit already handles the hard parts: Stripe Checkout, live Printify shipping at checkout, an order book with
an admin page, automatic Printify orders, tracking, an email list, and a merch factory that turns a design into a
listed product in one command. 80 tests pass. Your job is to make it the owner's.

Fill these in as you learn them, and keep them current:

| Slot | Value |
|------|-------|
| Brand name | `YOUR BRAND` |
| Owner's website | `https://www.YOUR-SITE.com` |
| Store project on Vercel | `https://YOUR-STORE-PROJECT.vercel.app` |
| Order number prefix | `ST` (pick two or three letters from the brand) |
| Models for photos | see `store/characters/README.md` |
| Brand look | colors, fonts, vibe, words to use and avoid |

## Ground rules (short list, they matter)

- **The owner's yes before**: anything goes on sale, money is spent, customers are emailed, Stripe settings or
  webhooks change, or something gets deleted for good. Everything else, go ahead and do it well.
- **Accounts are the owner's.** Signing up, identity checks, bank details and accepting terms at Stripe,
  Printify, Vercel, Upstash and Resend are the owner's to do. Have everything else ready so it takes them
  minutes.
- **Secrets never leave Vercel.** Never print, paste, commit or send a key or token. Use names only.
- **Original art only.** The brand's own name, logo and characters. No other company's or team's logos, mascots,
  players or trademarks; Printify pulls those and can close the shop.

## Setup (about an hour of the owner's time, the rest is yours)

### 1. Make it the owner's repo

Create a new private GitHub repo under the owner's account (e.g. `YOUR-BRAND-store`), put this kit in it, commit,
push. Run `npm test` and `npm run check` to see it green.

### 2. Brand it

- `store/config.json`: `name`, `tagline`, `headline`, `subhead`, `theme` colors (the whole store restyles from
  these five hex values), `sections`, `allowed_origins` (the owner's site, main origin first), `shipping`.
- `store/catalog.json`: holds one sample listing. Delete it once the first real piece is in.
- `store/characters/`: set up the models (the README there walks it).
- `public/store.css`: optional, fonts and shapes if the brand wants more than colors.

### 3. Accounts (the owner signs up; you guide)

| Service | What for | What to get |
|---------|----------|-------------|
| Vercel | Hosts the store | A project imported from the repo (Framework: Other, no build command) |
| Upstash Redis | Order book and email list | Add it from Vercel, Storage, Marketplace, Upstash, connected to the store project. It sets `KV_REST_API_URL` and `KV_REST_API_TOKEN` itself. |
| Stripe | Takes the money | The owner's own account. Start in test mode. |
| Printify | Prints and ships the merch | A shop set up for API use, and a Personal Access Token |
| Resend (later) | Order and shipping emails | Only when the owner wants emails on |

### 4. Environment variables on the Vercel store project

Add these by name in Vercel (Settings, Environment Variables). The owner pastes values in; you never see or echo them.

- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- `KV_REST_API_URL`, `KV_REST_API_TOKEN` (set by the Upstash integration)
- `ADMIN_TOKEN`, `UNSUBSCRIBE_SECRET` (long random strings: `openssl rand -hex 32`)
- `STORE_PUBLIC_BASE` = `https://www.YOUR-SITE.com/store`
- `STORE_ORIGIN` = `https://YOUR-STORE-PROJECT.vercel.app`
- `ORDER_PREFIX` = two or three letters from the brand
- `PRINTIFY_TOKEN`, `PRINTIFY_SHOP_ID`, `PRINTIFY_WEBHOOK_SECRET`
- Optional: `STORE_TIMEZONE`, `CHECKOUT_PROMO_CONSENT`, `FP_PROXY_KEY`, and the email set in `STORE.md`

Redeploy after adding them.

### 5. Mount it at `/store` on the owner's site

Already done here. In the How Bout Wow repo the store ships inside the site, so `/store` works on the same
Vercel project with no proxy. `mount/README.md` is only for putting the kit on a separate site.

### 6. Stripe webhook (the owner's yes, it's a Stripe settings change)

Stripe Dashboard, Developers, Webhooks, Add endpoint:

- URL: `https://www.YOUR-SITE.com/store/api/stripe-webhook`
- Events (6): `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
  `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`, `invoice.paid`
- Its signing secret goes in `STRIPE_WEBHOOK_SECRET`. Redeploy.

Double check the URL exactly, path included, and that the endpoint shows Enabled. A wrong host or a missing path
means every order fails silently and Stripe disables the endpoint after a few days.

### 7. Printify

- Token scopes: `shops.read`, `catalog.read`, `uploads.write`, `products.read`, `products.write`, `orders.read`,
  `orders.write`, `webhooks.read`, `webhooks.write`.
- Shop id: `GET https://api.printify.com/v1/shops.json` with the token.
- Tracking webhook (the owner's yes): `POST /v1/shops/{shop}/webhooks.json` with topic `order:shipment:created`,
  url `https://www.YOUR-SITE.com/store/api/printify-webhook`, and the same secret as `PRINTIFY_WEBHOOK_SECRET`.

### 8. Test it

- `npm test` and `npm run check` green.
- `https://www.YOUR-SITE.com/store` loads with the brand's name and colors.
- With Stripe in test mode, make one piece buyable, buy it with Stripe's test card, and see the order in
  `/store/admin` and a draft order in Printify. Then set it back to Coming soon.
- When the owner is ready for real money: live keys, a live webhook endpoint (same URL, same 6 events) and its
  secret, redeploy.

## Then: make merch

Everything about the merch loop is in `store/OPERATOR.md`. The short version:

1. Pick pieces from `store/merch-menu.json` (50 proven styles) or say "standard catalog issue".
2. Make original, print-ready art for the brand.
3. `npm run factory -- --image <design url> --title "..." --type "..." --collection Hoodies --price <cents> --dry-run`,
   then the same without `--dry-run`. The factory builds the Printify product and the listing, Coming soon.
4. Shoot the model photo, set the price (top variant cost x 1.25, up to .99), write the page.
5. Check, commit, push. Show the owner the drop. On their go, flip it live.

Batch it. Ten finished pieces and one "ready to go?" beats ten questions. Keep the store fresh, keep the photos
consistent, and tell the owner plainly what sold, what's waiting, and what broke.
