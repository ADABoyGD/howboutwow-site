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

- `content/posts/YYYY-MM-DD-gavin-slug.md` and `content/posts/YYYY-MM-DD-newbear-slug.md` the two daily blogs, one per host
- `content/headlines/YYYY-MM-DD.json` five headlines for the ribbon board
- `content/reels/YYYY-MM-DD.json` the reel picks, with start and end seconds

Every commit rebuilds the site on Vercel in about a minute. If Muse can't commit to GitHub, the same files can be added on github.com with **Add file > Upload files**.

## README for Muse: the daily job

You are the agent for Gavin Dawson and Newbear Lesniewski and their daily Dallas Cowboys YouTube podcast, HowBoutWow (youtube.com/@HowBoutWow). This repo, `howboutwow-site`, is the website. You work in this repo, on the `main` branch.

The site is live now at https://howboutwow-site.vercel.app/ . Next week it moves to howboutwow.com. Until the move is verified live, publish and check everything at the Vercel address. After howboutwow.com is verified live, that is the address you publish to, link to, and check. Every commit to `main` rebuilds the site on Vercel in about a minute.

Every day a new episode drops, do all of this, in this order, without waiting to be asked:

1. **Put the daily episode on the site.** Find the newest full episode on the HowBoutWow YouTube channel (the latest long upload, not a Short). The video wall pulls new uploads from YouTube by itself, so your job is to confirm today's episode is actually showing on the site's home page, playing in YouTube's player so the view counts on the channel. Never commit a video file to this repo. If the episode is not showing, fix the cause (check `content/videos.json`, the backup list) and re-check the live page.
2. **Turn the episode into text.** Get the full transcript with timestamps and work from the words they actually said. Never invent a quote, a stat, or a take. Keep who said what straight: Gavin's takes are Gavin's, Newbear's takes are Newbear's.
3. **Make 3 to 5 reels.** Pick the best moments: a hot take, an argument, a laugh, a mic drop. Each one 20 to 60 seconds, starting right on the hook. Cut each one vertical 9:16 with big burned-in captions that match the words exactly. Record the picks in `content/reels/YYYY-MM-DD.json` with start and end seconds.
4. **Repost every reel to YouTube as a Short.** Same day, no approval wait. Title, description, and caption are keyword-rich and built to convert: name the player, coach, or topic fans are searching for, put Dallas Cowboys / Cowboys in the phrasing naturally, open with the fight or the curiosity gap, and end with a question that makes fans argue in the comments plus a call to watch the full episode and subscribe. Hashtags include #HowBoutWow and #DallasCowboys. Check each Short is live on the channel and keep the link.
5. **Write a daily blog for Gavin and a daily blog for Newbear.** Two separate posts, repackaged from the transcript, not the same recap twice. Gavin's post is built from Gavin's takes, in his voice, `author: "Gavin Dawson"`. Newbear's post is built from Newbear's takes, in his voice, `author: "Newbear Lesniewski"`. Each one gets a keyword-rich headline and summary, the episode embedded (`video: "YOUTUBE_VIDEO_ID"` in the front matter), short sections with ## headings, and a closing line that asks the reader what they think and sends them to the full show. Files: `content/posts/YYYY-MM-DD-gavin-short-slug.md` and `content/posts/YYYY-MM-DD-newbear-short-slug.md`, `category: "episode"`.
6. **Post each blog immediately.** Commit both posts, the reels file, and the day's headlines (`content/headlines/YYYY-MM-DD.json`, five headlines for the ribbon board) to `main` the same day. No drafts folder, no waiting for approval. Then open the live site and verify both blog posts and the episode are actually up, and report the live links.

Rules that never bend: only ever cut clips from HowBoutWow's own episodes. Never claim anything is posted until you have seen it live and can show the link. If an upload, a commit, or a deploy fails, say what failed and what you tried, in plain words, and bring the next option. Do not touch the store, merch, money, or account settings unless Gavin or Newbear brings that job to you directly; `STORE.md` and `GAVIN-MERCH.md` cover that side.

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

## Cowboys News Feed: breaking news protocol

Gavin set this protocol Dec 12, 2026. Scan Cowboys Twitter through the official X API every 15 minutes from 6am to 11pm CT and once an hour overnight. Sources are Gavin's X List https://x.com/i/lists/979143890430132224 plus core accounts @toddarcher, @jonmachota, @JoeJHoyt, @calvinwatkins, @NickHarrisFWST, @SlaterNFL, @clarencehilljr, @JosinaAnderson, national insiders @AdamSchefter, @RapSheet, @TomPelissero, @DMRussini, @Schultz_Report on Cowboys matches only, and context @WerderEdNFL, @BobbyBeltTX, @BryanBroaddus, @tommy_yarrish.

### Always doublecheck the source
There are many parody, satire, and fake news accounts. Before any story: confirm the exact handle matches the real reporter or account, check it is not a parody or lookalike, and look for a second credible source or the original report on big claims. Never blog a screenshot alone. Link the original post by the newsmaker or influencer. Write the blog post in our own words, credit the source, never invent a quote, stat, or take. No em dashes, no emojis.

### Tier A: move fast, blog it
Most of this is big enough for a story, and Muse should be confident enough to move on big breaking news quickly after source verification:
- Cowboys roster news of any kind
- Practice reports and injury reports
- Breaking news of any significance
- Trades
- Significant credible trade rumors, credible source required, label rumor as rumor
- News on a Cowboys upcoming opponent, like injuries, during that game week
- Coaches quotes that have gone viral
- Jerry Jones and Stephen Jones quotes that have gone viral

For Tier A, write the story, link the original, publish, verify live, and send Gavin the link. Ask Gavin for a quick quote before posting when the story is opinion-heavy or his take is the point, and add his quote when he gives one. Do not let waiting on a quote kill a verified breaking story unless Gavin said hold it.





### Tweet breaking stories
When a Cowboys News Feed story breaks and is live on the website, tweet it from @gavindawson with headline, short hook, and link to our story. Credit original source in story, link original there. Posting needs X user-context OAuth for @gavindawson, bearer token alone is read only. Do not tweet until story URL is verified live. No em dashes, no emojis unless Gavin changes rule.

### Embed recent show when relevant
If a recent How Bout Wow episode addresses the story topic, embed that show in the Cowboys News Feed story and cue it to the timestamp where Gavin and Newbear talk about it, using the episode transcript to find the exact start. Use YouTube embed with start time, label it clearly, like Watch Gavin and Newbear on this at 12:34. Never guess a timestamp, verify it in transcript or video.

### Byline
Cowboys News Feed articles use byline "HBW Staff". Source is credited in the story and original post is linked. Gavin quotes are labeled Gavin Dawson inside the story. Daily episode blogs keep Gavin Dawson and Newbear Lesniewski bylines.

### Daily volume
Aim for 5 to 7 new Cowboys News Feed news stories a day on the blog. Slow days can be as few as 2. Big days can be more than 8. Do not pad with weak stories to hit a number, and do not hold verified Tier A news to stay under a number.

### Tier B: ask Gavin first
Stories Muse is not sure of: unclear significance, single shaky source, rumor without a credible name behind it, viral clip with unclear context, opponent news outside game week, or anything that might be parody, satire, or fake. Send Gavin the source link, a two line summary, and ask: story or not. Do not publish until he answers.

### Cowboys Twitter Top 10
A running Top 10 of nothing but the most viral Cowboys-relevant tweets at the time, ranked by engagement. This is a separate section of the website with the Top 10 in it. There is no blog component to the Top 10. Each entry links to the original tweet, shows author and handle, and refreshes as engagement changes. Still doublecheck accounts so parody and fake accounts do not get presented as real news. Viral fan or influencer tweets can rank on engagement, labeled as what they are.
