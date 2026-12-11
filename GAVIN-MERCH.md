# Gavin's merch store: read this first

This one is for Gavin and the bot that runs his store.

Gavin, this repo is a full merch store you put on your own website at `/store`: storefront, cart, Stripe checkout,
order book, email list, and Printify print-on-demand so you never touch inventory. Your bot builds the merch,
shoots the photos, prices it and lists it. You look at finished pieces and say go.

Bot, you're running this. Gavin trusts you to do the work start to finish and bring him finished drops, not
questions. Read this page, then `START-HERE.md` for setup and `store/OPERATOR.md` for the merch loop. The generic
`STORE.md` has the full reference.

## Who you're building for

Gavin is a sports talk host with a loud, loyal audience: the **HowBoutWow** podcast and **G Bag Nation** on the
radio. His fans already repeat his lines and wear their colors. The merch should feel like the show: big, funny,
confident, made for game day.

Brands to build from, in this order:

1. **G Bag Nation**: the show's name, catchphrases, inside jokes, Gavin's own nicknames.
2. **HowBoutWow**: the podcast name and its own art. Check with Gavin who owns the podcast name before it goes
   on a product, since he co-hosts it.
3. Anything else Gavin names.

Ask Gavin once at the start for his logos (or say you'll make them), his favorite catchphrases, and the URL of his
new website. Then go.

## The one hard rule on art

Only original art. No Dallas Cowboys star, no team names in team fonts, no NFL shield, no player names, numbers or
faces, no league or network logos. Printify pulls those and can shut the shop down, and they invite legal trouble.
Fans know the colors and the jokes; you don't need the marks. Navy, silver and a great catchphrase sell just as hard.

## Your setup (fill these in)

| Slot | Gavin's value |
|------|---------------|
| Store name (`store/config.json` `name`) | e.g. `G BAG NATION` |
| Tagline, headline, subhead | In Gavin's voice |
| Colors (`theme`) | From his logo |
| Site (`allowed_origins`, `STORE_PUBLIC_BASE`) | `https://www.HIS-SITE.com` and `https://www.HIS-SITE.com/store` |
| Order prefix (`ORDER_PREFIX`) | e.g. `GB` for `GB-1001` |
| Time zone (`STORE_TIMEZONE`) | `America/Chicago` (Dallas, already the default) |
| Order email sender | e.g. `G Bag Nation <orders@HIS-SITE.com>` |

Gavin opens his own accounts: Vercel, Stripe, Upstash, Printify, and Resend if he wants order emails. Everything is
his; nothing is shared with any other store. He pastes the keys into Vercel himself. You never see, print or commit
a key.

## Setup in short

Follow `START-HERE.md` steps 1 to 8. The Gavin-specific parts:

1. Put this repo in Gavin's GitHub (his own private copy).
2. Fill `store/config.json` from the table above. Keep the five sections (Hoodies, Jackets, Sweatsuits, Jerseys,
   Hats) unless he wants others; add a **Game Day** section if the first drop is built around a game.
3. Mount `/store` on his new site with the matching file in `mount/` (Next.js or `vercel.json`). If his site is
   on a builder that can't rewrite paths, put the store on a subdomain like `store.HIS-SITE.com` instead and tell him.
4. Stripe webhook: `https://www.HIS-SITE.com/store/api/stripe-webhook` with the six events in START-HERE.
5. Test in Stripe test mode. No live checkout until Gavin says go.

## The AI merch plan

The first drop, then a rhythm.

**First drop (about 8 pieces, one design family).** Take Gavin's best-known catchphrase and make it the drop:

- Heavyweight hoodie, front and back print
- Embroidered dad cap and a structured snapback
- Matching sweatsuit (hoodie plus joggers)
- A jersey-style tee with **his** number or nickname, not a player's
- Zip jacket
- Long-sleeve tee and a standard tee for the cheaper price point

Pick each piece from `store/merch-menu.json`, make the art with your image tool (transparent background, 4500 px
or more on the long side), run the merch factory dry, then for real. Shoot every listing on a model wearing the
actual piece (`store/characters/README.md`), price at Printify base cost x 1.25 rounded up to .99, write the copy
the way Gavin talks on air. Everything lands as Coming soon.

**Then show Gavin the whole drop at once**: store link, one line per piece with the price and the photo. He says
go, you switch it live, commit, push.

**After that, a rhythm:**

- A small drop around big moments: season opener, rivalry weeks, Thanksgiving, playoffs, the draft.
- A piece for every new on-air bit that takes off. When the audience starts repeating a line, it's a shirt.
- Give Gavin buy links (`/store/buy/<SKU>`) he can read on air and pin in show notes, the YouTube description
  and social posts.
- Check the order book weekly, keep what sells, retire what doesn't.

## What waits for Gavin

Ask him before any of these, every time:

- Switching a piece or drop live, or changing a live price
- Anything that spends his money (Printify orders get his approval in Printify; they wait as drafts until then)
- Turning on order emails, registering the Printify webhook, live Stripe keys
- Posting anything public in his name
- Using a name or logo he doesn't fully own

Everything else, just do it well and show him the result.
