# How Bout Wow merch: handoff packet for the site developer / bot

Self-contained instructions. You do not need any other context. Date prepared: 2026-12-13 (America/Chicago).

## 1. Goal

Replace the 15 "Coming soon" placeholder products in the store catalog with the 7 real products below, already created
(unpublished) in Printify. Keep everything coming-soon and inactive until Gavin (the owner) says go. Do all work on a
branch and a pull request with a Vercel preview. **Do not merge to main and do not flip anything live without Gavin's explicit yes.**

- Repo: `ozone503-maker/howboutwow-site` (live at https://howboutwow.com/store/, hosted on Vercel)
- Printify shop id: `30119460`
- Fulfillment: Printify drop shipping. Checkout charges the customer Printify's shipping as a separate line, US only.

## 2. What is in this packet

| Path | What it is |
|------|------------|
| `HANDOFF.md` | This file |
| `catalog.json` | Drop-in replacement for `store/catalog.json` (same schema as the repo, 7 products, 49 variants) |
| `img/` | Product images, 1080x1350 (4:5, the store card ratio). Copy to `public/store/img/` |
| `img-source/` | Same Printify mockups, untouched originals (reference only, do not deploy) |
| `art/hbw-logo-hires-transparent.png` | Print master (3723 x 2936 px, transparent, 300 DPI). Copy to `store/art/` |
| `lineup-printify.png` | Contact sheet of the Printify mockups |
| `products-summary.csv` | Product ids, variant ids, real base cost, price, margin |

No tokens or secrets are in this packet. Never commit any.

## 3. The 7 products (Printify, unpublished)

| Catalog id | Printify product id | Blank / provider | Variants | Price | Base cost (cents, min-max) |
|---|---|---|---|---|---|
| how-bout-wow-tee | 6b1f646ae6d0fa6e2e072eeb | Bella+Canvas 3001, Printify Choice, DTG | Navy, Athletic Heather, S-2XL (10) | $26.99 | 1129-1385 |
| how-bout-wow-long-sleeve | 6b1f646d3c9a0fc42a0bf2a3 | Bella+Canvas 3501, Printify Choice, DTG | Athletic Heather, Navy, S-2XL (10) | $40.99 | 1843-2125 |
| how-bout-wow-polo | 6b1f646ea186780c070a2f10 | Port Authority K500, Printify Choice, embroidery | Navy, White, Cool Grey, S-2XL (15) | $47.99 | 2302-2488 |
| how-bout-wow-hoodie | 6b1f6472e6d0fa6e2e072efb | Gildan 18500, Printify Choice, DTG | Navy, Black, S-2XL (10) | $59.99 | 2158-2389 |
| how-bout-wow-pint-glass | 6b1f64749450a9b2f40f2a52 | 16oz Pint Glass, Chill, UV | 16 oz (1) | $13.99 | 1059 |
| how-bout-wow-rope-snapback | 6b1f64756006e6251c0df431 | Port Authority C962 rope cap, Fulfill Engine, DTF | Navy/White (1) | $29.99 | 1525 |
| how-bout-wow-decal | 6b1f64779450a9b2f40f2a56 | Kiss-Cut Vinyl Decals, Printify Choice, Satin white vinyl | 4 x 6 sheet (laptop, 4 in logo), 6 x 8 sheet (back window, 5 in logo) (2) | $9.99 each | 214 / 424 |

Prices are Gavin's final retail prices and are already set on the Printify variants. Do not change them.
Retail price is the same for every variant of a product.

## 4. Steps

1. Create branch `merch-catalog-7` from main.
2. Read before editing, and match field names exactly: `store/catalog.json`, `store/config.json`, `lib/printify.js`,
   `lib/printify-shipping.js`, `lib/commerce.js`, `lib/store.js`, `api/checkout.js`, `tools/check-store.js`, `STORE.md`.
3. Replace `store/catalog.json` with this packet's `catalog.json` (all 15 placeholders are removed). It follows the repo schema:
   top level `{ "products": [...] }`; each product has `brand, fulfiller:"printify", coming_soon, id, title, type, collection, description, images[], tags[], pairs[], size_chart{title,note,headers,rows}, art{file,placement}, printify{...}, variants[{sku,title,price_cents,active,printify_product_id,printify_variant_id}], printify_shipping{first_cents,additional_cents,source}, design_copy[]`.
   Every variant is `"active": false` and every product is `"coming_soon": true` on purpose. Each variant is already linked to its Printify product id and variant id.
4. Copy `img/*` to `public/store/img/` (delete the 15 old placeholder images only if nothing else references them; `grep` first). Copy `art/hbw-logo-hires-transparent.png` to `store/art/`.
5. Size charts: the old internal note "Check the blank maker's chart in Printify before going live" must not appear anywhere (`grep -rn "Check the blank maker" store public` must find nothing). The new `size_chart` blocks are real measurements from Printify's size guide (converted from mm to inches). Spot check them against the blank maker's published chart if you want a second source. Hat, pint and decal have dimension tables instead.
6. `store/config.json` (small copy edits only, nothing structural):
   - `subhead` still mentions jersey tees, beanies and tailgate gear. Reword to the new lineup (tee, long sleeve, polo, hoodie, rope snapback, pint glass, decals).
   - `sections`: the catalog uses collections "The Show" (tee, long sleeve, polo, hoodie, cap) and "Extras" (pint glass, decal). Remove the empty "Game Day" section and update the "Extras" blurb ("Mug and sticker" becomes pint glass and decals).
   - Keep `checkout.promo_codes: false`, `stripe_code_box: false` and empty `codes`: **promo codes are off for merch.**
   - Keep `shipping.countries: ["US"]` and `fulfillers.printify.send_to_production: false`.
7. Shipping rule (already how the code works, verify, do not weaken): `api/checkout.js` adds ONE "Shipping" line equal to Printify's live US rate for the cart
   (`lib/printify-shipping.js`, POST /shops/{id}/orders/shipping.json), US only, never discounted, never free. The per-product `printify_shipping`
   block is only the fallback if the live quote fails (it holds Printify's "standard" US profile for each blank). The flat $8 `shipping.options` in config is not used by checkout.
   No free-shipping threshold. Confirm this on the preview with a 2-item cart.
8. Run `npm run check` (must print 0 errors, 0 warnings) and `npm test` (must pass). The packet catalog already passes `check` against the current config.
9. Open a PR to main, let Vercel build a preview, and share the preview URL with Gavin. All 7 products should show on /store/ and on their product pages as "Coming soon" with a disabled button.
10. Stop. Wait for Gavin's explicit yes before merging or going live.

### Going live (ONLY after Gavin says go)
In `store/catalog.json`: remove `coming_soon` (or set false) and set the variants' `active` to true, in a separate PR/commit so it is easy to review. Use the Stripe **live** keys only at that point (see checklist).
Printify products are still unpublished. Publishing them to a sales channel is not needed because this store creates Printify orders through the API; do not publish them.

## 5. Vercel environment variables to confirm (names only, never paste values)

Set for Production and for Preview (Preview must use Stripe TEST keys):

- `STRIPE_SECRET_KEY` (test key on Preview, live key on Production)
- `STRIPE_WEBHOOK_SECRET` (signing secret of the webhook endpoint for that environment)
- `KV_REST_API_URL`, `KV_REST_API_TOKEN` (Upstash Redis from the Vercel Marketplace)
- `ADMIN_TOKEN`
- `UNSUBSCRIBE_SECRET`
- `PRINTIFY_TOKEN`
- `PRINTIFY_SHOP_ID` = `30119460` (this value is not secret)
- `PRINTIFY_WEBHOOK_SECRET`
- `STORE_PUBLIC_BASE` (e.g. https://howboutwow.com/store; the preview base URL on Preview)
- `STORE_ORIGIN` (the Vercel project's own origin, so it also works on the preview URL)
- Email, if order emails are wanted: `RESEND_API_KEY`, `ORDER_EMAIL_FROM`, `ORDER_EMAIL_REPLY_TO` (optional), `ORDER_EMAILS_ENABLED` (leave unset or false until Gavin approves customer emails)
- Optional: `ORDER_PREFIX`, `STORE_TIMEZONE`, `CHECKOUT_PROMO_CONSENT`, `SIGNUP_NOTIFY_TO`, `SIGNUP_NOTIFY_ENABLED`

If any are missing, tell Gavin which names are missing. Do not ask him to paste secrets into chat; use the Vercel dashboard or a secure form.
The Printify token needs scopes: products.read, products.write, orders.read, orders.write, webhooks.read, webhooks.write.

### Webhooks
- **Stripe**: endpoint `https://howboutwow.com/store/api/stripe-webhook` (for the preview, the preview's own /store/api/stripe-webhook, in test mode). Listen for the events `api/stripe-webhook.js` handles: `checkout.session.*` (at least completed), `charge.refunded` and `invoice.paid`. The signing secret becomes `STRIPE_WEBHOOK_SECRET`.
- **Printify**: endpoint `https://howboutwow.com/store/api/printify-webhook`, topic `order:shipment:created`, registered with the secret in `PRINTIFY_WEBHOOK_SECRET`. It is signed with X-Pfy-Signature.

## 6. Test plan on the Vercel preview (Stripe TEST mode, no real money)

1. Preview env has Stripe TEST keys and `send_to_production: false`.
2. To test checkout the products must be purchasable, so on the preview branch only (a throwaway commit, never merged), set one product's variants `active: true` and `coming_soon: false`. Revert this before the real PR state is shared as final.
3. Add 2 different items to the cart. The shipping line must equal Printify's live quote (compare with a manual POST /shops/30119460/orders/shipping.json for the same lines) and be a separate "Shipping" line. No promo field should show.
4. Pay with Stripe test card 4242 4242 4242 4242, any future date, any CVC.
5. Confirm: the Stripe webhook fires, the order appears in /store/admin, and a Printify order is created as a **draft** (send_to_production false). Do NOT approve or send it to production in Printify. Delete or cancel the draft order afterwards in the Printify dashboard.
6. Revert the temporary activation. Confirm all 7 products are back to "Coming soon".
7. Report to Gavin: preview URL, results of steps 3 to 5, and the list of any env vars that were missing.

## 7. Things to know / flags

- **Polo is embroidered.** Printify digitizes the art itself. The badge's navy interior is the same navy as the polo, so on the Navy polo only the cream outline, lettering and star read clearly. White and Cool Grey show the full badge. Gavin may want a simplified one-color embroidery file; the Printify mockup for the polo looks distressed (a mockup artifact, not the stitch result).
- **Polo grey** is "Cool Grey" (K500 offers Cool Grey and Steel Grey, no plain "Silver").
- **Cap**: the C962 front DTF print area is 4.5 x 2.35 in, so the badge is about 3 in wide (not 3.5 to 4). Wider would crop the height.
- **Pint glass**: logo is about 3 in wide, near the top of the wrap area; at that width it is about 2.4 in tall, so it extends a little below the top third.
- **Decals**: 4 x 6 in and 6 x 8 in kiss-cut satin sheets (nearest sizes to 4 in and 5 in); the logo fills the sheet width (4 in and 5 in). Clear, glossy and holographic variants exist on the blank and are disabled.
- Hat rope colors, polo and tee blank details are in each product's `printify` block.
- Margin: every product clears the house rule (top variant cost x 1.25 below price). See `products-summary.csv`.
- `base_cost_max_cents` values come from the real Printify product on the account (not estimates); recheck before launch if the Printify plan changes.
- If a Printify product is edited or recreated, its ids change; update `printify_product_id` / `printify_variant_id` in the catalog.
- Never print, log or commit tokens or secrets. Do not call Printify publish endpoints. Do not create live orders.
