# How Bout Wow

The new home of How Bout Wow: a stadium-style site with the video wall, the blog, daily headlines, reels and the merch store, all in one place. Built as a gift for Gavin.

## What's in it

- **The video wall.** The jumbotron on the home page plays the newest episode, and the wall shows the rest. It pulls new uploads straight from the How Bout Wow YouTube channel every few minutes, so there's nothing to upload. Every video plays in YouTube's own player when a fan taps it, so every play counts as a view on the channel.
- **The blog.** All 21 posts from the old Wix site are moved over with their original words, plus episode recaps. Old links like `/post/micah-s-minicamp-mamba` forward to the new pages, and the broken "LINK BLOG WHENCE LIVE" placeholder now links to the Micah holdout post.
- **Daily headlines.** They scroll across the top of every page like a stadium ribbon board and live at `/headlines/`.
- **Reels.** The best moments from each episode, playing right off the YouTube episode at the right second. Muse can also cut them as clips for the Facebook page and YouTube Shorts.
- **The store** at `/store`. Four original pieces are listed as coming soon: the How Bout Wow Hoodie, the Their Era Was An Aura Tee, the WOW Cap and the Bring The Wow Crewneck. The full store guide is in `STORE.md`, and `GAVIN-MERCH.md` walks through turning on sales.
- **Talent, About and Team Up pages**, the newsletter signup in the footer, an RSS feed at `/feed.xml` and a sitemap.

## The daily content

Muse does the daily work. `MUSE.md` is the prompt: paste it into Muse each morning (or set it as a daily task). Muse writes three files and commits them to this repo:

- `content/posts/YYYY-MM-DD-slug.md` the episode recap
- `content/headlines/YYYY-MM-DD.json` five headlines for the ribbon board
- `content/reels/YYYY-MM-DD.json` the reel picks, with start and end seconds

Every commit rebuilds the site on Vercel in about a minute. If Muse can't commit to GitHub, the same files can be added on github.com with **Add file > Upload files**.

## Turning things on

These go in the Vercel project under **Settings > Environment Variables**. Nothing breaks without them; each feature just waits politely until it's set.

| What | Variables |
|---|---|
| Team Up form emails | `RESEND_API_KEY`, `ORDER_EMAIL_FROM` (a sender on a domain verified in Resend), `CONTACT_TO` (where messages land) |
| Newsletter signups | `KV_REST_API_URL` and `KV_REST_API_TOKEN` (an Upstash Redis database from the Vercel marketplace). On the preview address also set `STORE_ORIGIN` to that address. |
| Selling merch | Stripe, Printify and the rest, step by step in `GAVIN-MERCH.md` |

## Moving howboutwow.com over

1. In Vercel, open the project, go to **Settings > Domains** and add `howboutwow.com` and `www.howboutwow.com`.
2. Vercel shows the DNS records to set where the domain is registered. Once they're in, the new site is live.
3. Keep Wix running for now. The host headshots, logo and About photo still load from Wix's image servers. Before cancelling Wix, save those images into `public/img/` and update the links in `content/site.json`.

## Working on it

No dependencies. Node 20 or newer.

```
npm run build   # builds the pages into public/
npm test        # store tests
npm run check   # store catalog check
```

Content lives in `content/`: `site.json` has the hosts, socials, About text and sponsor; `videos.json` is a backup video list used only if YouTube can't be reached during a build. The stadium look is `public/css/site.css`, and the page templates are in `tools/build-site.js`.

Independent fan show, not affiliated with the Dallas Cowboys or the NFL. All art is original.
