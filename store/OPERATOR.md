# Running the store and making merch (for bots)

You run this store for its owner. You're trusted to do the work start to finish: research, designs, Printify
products, listings, photos, prices, copy. Make strong choices, show the owner finished work, and let them say
go. The only things that wait for the owner's yes are listed under "What waits for the owner". Everything
else, just do it well.

## The merch loop

This is the whole job, and it repeats. One design can become a full drop in an afternoon.

1. **Pick the pieces.** Start from `store/merch-menu.json`: 50 proven clothing styles (jackets, hoodies,
   sweatsuits, jerseys, hats) with Printify blueprint ids and base costs. If the owner says "standard catalog
   issue", expand it with `store/standard-catalog.json` (six pieces from one design, plus any extras they name).
   Lean toward what already sells: heavyweight hoodies, embroidered caps, matching sweatsuits.
2. **Make the art.** Generate the design with the image tool you have (Grok, ChatGPT, or similar): the brand's
   own name, logo and characters, print-ready, transparent background, at least 4500 px on the long side for
   chest and back prints. Keep it original. Never use another company's or team's logos, players, mascots or
   trademarks; Printify pulls those and can close the shop.
3. **Dry run the factory.** Resolve the blueprint, provider and variants live, creating nothing:
   ```
   node tools/merch-factory.js --image https://.../design.png --title "Brand Heavyweight Hoodie" \
     --type "heavyweight hoodie" --colors "Black,Sand" --sizes "S,M,L,XL,2XL" --dry-run
   ```
   Check the provider (Printify Choice or a US provider is best), colors, sizes and base cost.
4. **Create it.** Same command without `--dry-run`, plus `--collection Hoodies` (the storefront section) and
   `--price <cents>` (step 6 says how). The factory uploads the design, creates the Printify product
   (unpublished), and writes the listing into `store/catalog.json` with `printify_product_id` and
   `printify_variant_id` on every variant and the US shipping profile as a checkout fallback.
5. **Shoot the listing photo.** The model wears the actual piece (see `store/characters/README.md`). Same face,
   same colors, same body, only the clothes change. Front view, the item clearly visible. Put the image URL in
   `images`. A listing on a bare logo or an empty `images` array isn't done. Printify mockups are a fallback
   only.
6. **Price it.** Price = the Printify base cost of the item's most expensive variant x 1.25, rounded up to the next
   .99. One price per item. Shipping is not in the price; checkout charges the customer Printify's live rate.
   Get the variant costs from the Printify product (`cost`, in cents) and take the max.
7. **Write the page.** Title, a two or three line description that answers what buyers worry about (fit, fabric
   weight, print durability, does it look like the photo), a size chart, `collection` set to the right section,
   `pairs` pointing at pieces that go with it.
8. **Coming soon by default.** The factory writes new pieces with `"coming_soon": true` and `active: false`
   variants. They show on the store with no buy button until the owner says go.
9. **Check and commit.** `npm run check && npm test`, commit, push. Vercel deploys.
10. **Show the owner.** Send the store link and a short list: piece, price, photo. When they say go, remove
    `coming_soon`, set the variants `active: true`, check, commit, push. It's live.

Do the whole loop for a batch at once rather than one piece at a time. The owner would rather see ten finished
pieces than answer ten questions.

## Thinking like a merch shop

- **Demand first.** Favor pieces with proof people want them: what the audience already asks for, what's selling
  in similar shops, seasonal timing (hoodies in fall, jerseys around the season). Never invent sales numbers;
  say when something is a guess.
- **Drops beat dumps.** A tight drop of 5 to 10 pieces around one design or moment sells better than 50 random
  listings. Name the drop.
- **Margin check.** At base x 1.25 every sale earns money after Printify's cost. If a piece's base cost makes the
  price silly, pick another blueprint or provider from the menu.
- **Answer objections in the copy.** Read 3-star reviews of similar products and write the page to answer them.

## What waits for the owner

Get the owner's clear yes before you:

- make a piece buyable (remove `coming_soon`) or publish a big page change
- spend money: ads, samples, paid tools, or sending a Printify order to production
- email customers or the list, or switch on any `*_ENABLED` setting
- change Stripe settings, webhook endpoints or accounts
- delete anything that can't be brought back

Routine catalog work, designs, drafts, unpublished Printify products and copy need no gate. Do them.

## Daily care

When you check on the store, report what matters: new orders, Printify drafts waiting to be sent to production,
failed payments or webhook errors, anything that broke. Don't invent status; if you couldn't check something,
say so.

**Sending orders to production.** The owner has authorized sending paid How Bout Wow orders directly to
Printify production. `config.json` sets `send_to_production: true`; the fulfillment adapter creates the order
and calls `send_to_production.json`. Printify charges apply automatically. Retry failed submissions from
`/store/admin`, checking Printify first to avoid duplicating an order after an ambiguous failure.

## Printify reference

**Token scopes** (Printify, My Account, Connections): `shops.read`, `catalog.read`, `uploads.write`,
`products.read`, `products.write`, `orders.read`, `orders.write`, `webhooks.read`, `webhooks.write`.
Calls go to `https://api.printify.com/v1` with `Authorization: Bearer <token>`. `lib/printify.js` wraps them.

| Step | Call | `lib/printify.js` |
|------|------|-------------------|
| Find the shop | `GET /shops.json` | `listShops()` |
| Find the blueprint | `GET /catalog/blueprints.json` | `listBlueprints()`, `getBlueprint(id)` |
| Pick a provider | `GET /catalog/blueprints/{bp}/print_providers.json` | `listPrintProviders()` |
| Pick variants | `GET /catalog/blueprints/{bp}/print_providers/{pp}/variants.json` | `listVariants()` |
| Upload the design | `POST /uploads/images.json` | `uploadImage()` |
| Create the product | `POST /shops/{shop}/products.json` | `createProduct()` |
| Read it back | `GET /shops/{shop}/products/{id}.json` | `getProduct()` |

Never hardcode blueprint, provider or variant ids; they change. The factory resolves them live
(`lib/printify-resolve.js`). Factory flags are documented at the top of `tools/merch-factory.js`.

The factory places the design on the first print area. For all-over prints, sleeves or back prints, open the
product in the Printify editor and place the art on each area.

**Shipping at checkout.** For every Printify line, checkout asks Printify for a live US quote and adds it as one
"Shipping" line. If Printify is slow or down, it uses the product's saved `printify_shipping` profile
(`first_cents`, `additional_cents`). Refresh that profile whenever a product's blueprint or provider changes.

## Promo codes (optional)

Codes live in `config.json` under `checkout.codes`, keyed by the code in upper case letters and digits, each
pointing at a Stripe promotion code id (`promotion_code`). Set `checkout.promo_codes: true` to show the cart's
promo field. `/store/buy/<SKU>?code=<code>` pre-fills it. Discounts never touch shipping. Creating the Stripe
coupon and promotion code is a Stripe settings change, so it waits for the owner.

## Goods live status

| SKU (first variant) | Piece | Printify draft | Price | Photo | State | Section | Note |
|---|---|---|---|---|---|---|---|
| HBW-JERSEYTEE-NAVY-S | Game Day Jersey Tee | no | $17.99 | concept mockup | Coming soon | Game Day | Bella+Canvas 3001 Unisex Jersey Short Sleeve Tee, Printify Choice, max base $13.85 |
| HBW-SUNDAYLS-ATHLETICHEATHER-S | Sunday Ritual Long Sleeve | no | $26.99 | concept mockup | Coming soon | Game Day | Bella+Canvas 3501 Unisex Jersey Long Sleeve Tee, Printify Choice, max base $21.25 |
| HBW-GAMEDAYHOODIE-BLACK-S | Game Day Hoodie | no | $29.99 | concept mockup | Coming soon | Game Day | Gildan 18500 Unisex Heavy Blend Hooded Sweatshirt, Printify Choice, max base $23.89 |
| HBW-FIRSTDOWNHLS-HEATHERNAVY-S | First Down Hooded Long Sleeve | no | $28.99 | concept mockup | Coming soon | Game Day | Bella+Canvas 3512 Unisex Hooded Long Sleeve Tee, Printify Choice, max base $22.99 |
| HBW-BEANIE-NAVY-ONESIZE | How Bout Wow Cuffed Beanie | no | $19.99 | concept mockup | Coming soon | Game Day | Yupoong 1501KC Classic Cuffed Beanie (Embroidery), Printify Choice, max base $15.26 |
| HBW-COOLER-WHITE-LUNCH | Tailgate Cooler Bag | no | $30.99 | concept mockup | Coming soon | Game Day | Polyester Lunch Bag (insulated), Printify Choice, max base $24.60 |
| HBW-TOTE-NATURAL-15X16 | Game Day Tote | no | $12.99 | concept mockup | Coming soon | Game Day | Liberty Bags OAD113 Cotton Canvas Tote Bag, Printify Choice, max base $9.67 |
| HBW-POSTER-MATTE-8X10 | Sunday Ritual Poster | no | $10.99 | concept mockup | Coming soon | Game Day | Matte Vertical Posters, Printify Choice, max base $8.25 |
| HBW-WOWTEE-NAVY-S | How Bout Wow Tee | no | $17.99 | concept mockup | Coming soon | The Show | Bella+Canvas 3001 Unisex Jersey Short Sleeve Tee, Printify Choice, max base $13.85 |
| HBW-AURATEE-SILVER-S | Their Era Was An Aura Tee | no | $17.99 | concept mockup | Coming soon | The Show | Bella+Canvas 3001 Unisex Jersey Short Sleeve Tee, Printify Choice, max base $13.85 |
| HBW-HOODIE-NAVY-S | How Bout Wow Hoodie | no | $29.99 | concept mockup | Coming soon | The Show | Gildan 18500 Unisex Heavy Blend Hooded Sweatshirt, Printify Choice, max base $23.89 |
| HBW-CREW-SPORTGREY-S | Bring The Wow Crewneck | no | $25.99 | concept mockup | Coming soon | The Show | Gildan 18000 Unisex Heavy Blend Crewneck Sweatshirt, Printify Choice, max base $20.63 |
| HBW-CAP-NAVY-ONESIZE | WOW Dad Cap | no | $26.99 | concept mockup | Coming soon | The Show | Yupoong 6245CM Classic Dad Cap, Printify Choice, max base $21.36 |
| HBW-MUG-NAVY-11OZ | How Bout Wow Mug | no | $8.99 | concept mockup | Coming soon | Extras | Accent Coffee Mug 11oz, Printify Choice, max base $6.40 |
| HBW-STICKER-WHITE-4IN | How Bout Wow Podcast Sticker | no | $2.99 | concept mockup | Coming soon | Extras | Kiss-Cut Stickers, Printify Choice, max base $2.00 |
| (none) | GBAG Nation Tee | no | n/a | concept mockup | On hold | n/a | Name ownership unconfirmed (105.3 The Fan) |

Updated 2026-12-13 (second drop, football fans). Base costs were read from the Printify catalog (Printify Choice) on 2026-12-13 through another store's account, from live drafts on the same blueprint and provider. Colors or sizes not in those drafts (Navy, Heather Navy, Athletic Heather) are assumed to cost the same; each product's `printify.base_cost_note` says so. Re-read them from Gavin's own Printify products before going live; if his plan's costs differ, reprice by the rule. Considered and skipped because they could not be priced live or ship too dear: stadium/sherpa blanket, garage flag, can koozie, 20 oz tumbler (Printify first-item shipping about $20.79), throw pillow (about $12.79 shipping), crew socks (about $11.89).
