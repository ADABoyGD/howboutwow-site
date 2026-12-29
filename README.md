# How Bout Wow

## Gavin standing rules (Dec 27-28, 2026, supersede older instructions)

- Canonical repos only: How Bout Wow is `ADABoyGD/howboutwow-site` main; standalone DraftCaster is `ADABoyGD/nfldraftcaster` main. `ozone503-maker/howboutwow-site` and `ADABoyGD/howboutwow-sim-machine` are dormant: never write, commit, or sync from them. If a canonical write fails, report the blocker; no fallback repo.
- Clutter rule: optimize every build for removing clutter. No footer, nav, disclaimer, duplicate label, or explanatory paragraph above or inside a working tool, game, or draft view. Controls and the actual task first, fully visible on phone and desktop; scrollable panels need mouse-wheel scroll with visible scrollbars. Verify the started/active state, not just the landing page. When in doubt, cut it.
- Approval gates: nothing public, posted, sent, paid, or irreversible without Gavin approval for that exact batch/copy, except clear breaking Cowboys News Feed items and pre-approved scheduled series under their stated rules. Shorts and long-form episode blogs need Gavin batch approval before upload/publish. Tier B news asks Gavin first.
- Cowboys News Feed: no daily story limit, no padding, dedupe. No live game-flow stories: no score, drive, halftime, momentum, or stat-line stories while a game is in progress, not even as Tier B asks. During games only breaking injury, roster, or concrete breaking news; postgame consequences after the final.
- Two-post story format on all channels: main post is the hottest quote or angle as a cliffhanger tease, not a headline label, no link in main, no byline or Howard name, ends "Link in replies." Reply carries the link. Independent @nfldraftcaster live draft-order event tweets are the single-post exception (graphic plus link).
- Buffer routing, separate accounts, never mix: @howboutwow X via its own Buffer account; @gbagnation X via its own Buffer account; @nfldraftcaster X via its own Buffer account; How Bout Wow YouTube/TikTok via the How Bout Wow Buffer account. Do as much Twitter posting via Buffer as possible (stories, promos, standalone insights, raw shorts if upload works). Replies to other accounts stay direct X only and are 403-blocked unless @howboutwow is mentioned or is the author. @gavindawson has no Buffer channel: retweets, quotes, and his DraftCaster promo stay direct.
- @gavindawson retweets Cowboys News Feed story mains max one per CT day: the strongest story, evening pick. Shorts and promo retweets are unchanged and do not count. No @gavindawson retweet of @howboutwow account-commenting replies or standalone insights.
- Draft news byline: no byline on any draft news unless written by actual Newbear Lesniewski. Newbair/NewbAIr is repurposed and is never an author; DraftCaster Staff is not a byline either. HBW Staff and Howard Boutwow, Site Host And News Reporter, remain the How Bout Wow Cowboys news bylines.
- Standalone nfldraftcaster.com is neutral all-32, credit Built by 32Nation, no How Bout Wow branding, header, nav, Howard, or Dallas default, including via ?from=howboutwow, referrer, or session. Our Verdict only.
- Draft order and pick numbers come from Tankathon only, rechecked every run. Never carry a stale pick number; if Tankathon and the site disagree, use a non-pick angle and report the mismatch.
- No em dashes or emojis in How Bout Wow copy. Verify live/posted/sent state before reporting it.


The new home of How Bout Wow: a stadium-style site with the video wall, the blog, daily headlines, reels and the merch store, all in one place. Built as a gift for Gavin.

## What's in it

- **The video wall.** The jumbotron on the home page plays the newest episode, and the wall shows the rest. It pulls new uploads straight from the How Bout Wow YouTube channel every few minutes, so there's nothing to upload. Every video plays in YouTube's own player when a fan taps it, so every play counts as a view on the channel.
- **The blog.** All 21 posts from the old Wix site are moved over with their original words, plus episode recaps. Old links like `/post/micah-s-minicamp-mamba` forward to the new pages, and the broken "LINK BLOG WHENCE LIVE" placeholder now links to the Micah holdout post.
- **Daily headlines.** They scroll across the top of every page like a stadium ribbon board and live at `/headlines/`.
- **Reels.** The best moments from each episode, playing right off the YouTube episode at the right second. Muse can also cut them as clips for the Facebook page and YouTube Shorts.
- **The store** at `/store`. Four original pieces are listed as coming soon: the How Bout Wow Hoodie, the Their Era Was An Aura Tee, the WOW Cap and the Bring The Wow Crewneck. The full store guide is in `STORE.md`, and `GAVIN-MERCH.md` walks through turning on sales.
- **Mike Irvin's Punchout** at `/mike-irvin-punchout/`. Play as 88 against a 14-fight Cowboys villain ladder with Coach Jimmy in the corner. The game file, design record, and Muse guardrails are in Section 15.
- **DraftCaster** lives at [https://nfldraftcaster.com/](https://nfldraftcaster.com/). howboutwow.com links out in a new tab to `https://nfldraftcaster.com/` and 301-redirects `/draftcaster/` and `/mock-draft/` there. The simulator is maintained solely in `ADABoyGD/nfldraftcaster`.
- **Talent, About and Team Up pages**, the newsletter signup in the footer, an RSS feed at `/feed.xml` and a sitemap.

## SEO and Click-Through (Google Search) Mission

Gavin Dawson standing rule, Dec 25, 2026. Muse, Lil Webby, and every other agent or contributor working on howboutwow.com must follow this on every blog post, news story, and game page. The full bot instructions live in `AGENTS.md`. Muse also has the daily version in `MUSE.md`.

howboutwow.com Cowboys stories already rank on Google page 1 (average position about 7.0, several posts at positions 3 to 6), but click-through is low (about 1.1%). Ranking is not enough. Headlines, `<title>` tags, and meta descriptions have to earn the click.

The build turns frontmatter into the live tags. `title` in `content/posts/*.md` becomes the on-page headline and `<title>{title} | How Bout Wow</title>`. `summary` becomes `<meta name="description">`. `tools/build-site.js` copies those into matching `og:title` and `og:description`. Canonical URLs always use `https://howboutwow.com/...` with no `www`.

- Lead with the player, team, or concrete Cowboys hook in the `<title>` tag. Keep the full `<title>` sharp and under about 60 characters so Google Search does not truncate it. That leaves about 40 to 45 characters for the frontmatter `title` before ` | How Bout Wow`. Skip flat wire-style headlines.
- Write a compelling, plain-English `<meta name="description">` (roughly 120 to 155 characters) for every blog post, news story, and game page. Give a clear reason to click. No clickbait, no fluff, no invented quotes or stats.
- Keep `og:title` and `og:description` aligned with the title and meta description. Canonical URLs always use `https://howboutwow.com/...` (non-`www`).

Before and after:

1. Flat: `Cowboys injury update`
   Sharp title: `CeeDee Lamb Fined Over $200K` (full `<title>`: `CeeDee Lamb Fined Over $200K | How Bout Wow`)
   Meta: `CeeDee Lamb says the NFL fined him in every game this season, totaling well over $200,000 for cleats, socks, blocks, and celebrations.`

2. Flat: `Practice report`
   Sharp title: `Jake Ferguson Back at Cowboys Practice` (full `<title>`: `Jake Ferguson Back at Cowboys Practice | How Bout Wow`)
   Meta: `Jake Ferguson is back at Cowboys practice after the bye, while KaVontae Turpin and Otito Ogbonnia sat out with injuries.`

3. Flat: `Jerry Jones comments`
   Sharp title: `Cowboys Not Interested in Belichick` (full `<title>`: `Cowboys Not Interested in Belichick | How Bout Wow`)
   Meta: `A report says Dallas is not interested in Bill Belichick. Gavin wanted him as the easy button. Newbear asks who else can make fans believe.`

`npm run check` fails if a built page is missing a `<title>` or meta description, and fails if a published post is missing `title` or `summary`.

## The daily content

Muse does the daily work. `MUSE.md` is the prompt: paste it into Muse each morning (or set it as a daily task). Muse writes three files and commits them to this repo:

- `content/posts/YYYY-MM-DD-slug.md` staff show blogs for Blog, `author: "How Bout Wow Staff"`
- `content/headlines/YYYY-MM-DD.json` five headlines for the ribbon board
- `content/reels/YYYY-MM-DD.json` the reel picks, with start and end seconds

Every commit rebuilds the site on Vercel in about a minute. If Muse can't commit to GitHub, the same files can be added on github.com with **Add file > Upload files**.

## README for Muse: the daily job

You are the agent for Gavin Dawson and Newbear Lesniewski and their daily Dallas Cowboys YouTube podcast, HowBoutWow (youtube.com/@HowBoutWow). This repo, `howboutwow-site`, is the website. You work in this repo, on the `main` branch.

The site is live at https://howboutwow.com/ on Vercel (How Bout Wow Pro team), deployed from ADABoyGD/howboutwow-site main. Every commit to `main` rebuilds the site on Vercel in about a minute.

Every day a new episode drops, do all of this, in this order, without waiting to be asked:

1. **Put the daily episode on the site.** Find the newest full episode on the HowBoutWow YouTube channel (the latest long upload, not a Short). The video wall pulls new uploads from YouTube by itself, so your job is to confirm today's episode is actually showing on the site's home page, playing in YouTube's player so the view counts on the channel. Never commit a video file to this repo. If the episode is not showing, fix the cause (check `content/videos.json`, the backup list) and re-check the live page.
2. **Turn the episode into text.** Get the full transcript with timestamps and work from the words they actually said. Never invent a quote, a stat, or a take. Keep who said what straight: Gavin's takes are Gavin's, Newbear's takes are Newbear's.
3. **Make 3 to 5 reels.** Pick the best moments: a hot take, an argument, a laugh, a mic drop. Each one 20 to 60 seconds, starting right on the hook. Cut each one vertical 9:16 with big burned-in captions that match the words exactly. Record the picks in `content/reels/YYYY-MM-DD.json` with start and end seconds.
4. **Repost every reel to YouTube as a Short.** Only after Gavin approves the batch (approval gate above). Title, description, and caption are keyword-rich and built to convert: name the player, coach, or topic fans are searching for, put Dallas Cowboys / Cowboys in the phrasing naturally, open with the fight or the curiosity gap, and end with a question that makes fans argue in the comments plus a call to watch the full episode and subscribe. Hashtags include #HowBoutWow and #DallasCowboys. Check each Short is live on the channel and keep the link.
5. **Write staff show blogs.** Gavin rule Dec 16, 2026: do not credit anything to Newbear's timeline (Newbear's Den) that he did not personally write, ever. No Newbear-authored blog unless Newbear personally writes it. Show blogs use `author: "How Bout Wow Staff"`, open with "This blog is a recap of the recent episode of How Bout Wow.", summarize Gavin and Newbear viewpoints separately, embed the episode, and land in Blog after every show. Newbear's Den only lists his personally written non-episode posts. Follow the SEO and Click-Through (Google Search) Mission above: sharp `title`, 120 to 155 character `summary`, player or Cowboys hook first.
6. **Post blogs after approval.** Long-form episode blog drafts go to Gavin for approval before publishing or tweeting. Verify live and report the live links.

Rules that never bend: only ever cut clips from HowBoutWow's own episodes. Never claim anything is posted until you have seen it live and can show the link. If an upload, a commit, or a deploy fails, say what failed and what you tried, in plain words, and bring the next option. Do not touch the store, merch, money, or account settings unless Gavin or Newbear brings that job to you directly; `STORE.md` and `GAVIN-MERCH.md` cover that side.

**DraftCaster lives in another repo.** Muse and every other contributor: DraftCaster is maintained solely in `ADABoyGD/nfldraftcaster` and is live at https://nfldraftcaster.com/. Do not rebuild, host, or edit a duplicate DraftCaster game in this repo. howboutwow.com links out to https://nfldraftcaster.com/ in a new tab (`target="_blank" rel="noopener noreferrer"`) and 301-redirects `/draftcaster/`, `/mock-draft/`, and the old wrapper routes there. draft stories mixed into the howboutwow.com news feed still read `public/mock-draft/news_hub_feed.json` in this repo, and those story links open News Central on nfldraftcaster.com with `?from=howboutwow`.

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
npm run check   # store catalog, DraftCaster redirects, and SEO tags
```

Content lives in `content/`: `site.json` has the hosts, socials, About text and sponsor; `videos.json` is a backup video list used only if YouTube can't be reached during a build. The stadium look is `public/css/site.css`, and the page templates are in `tools/build-site.js`.

## Monorepo layout

This repo is the canonical How Bout Wow home.

- `public/`: the live site. DraftCaster is not hosted here. Old `/draftcaster/` and `/mock-draft/` page routes 301 to https://nfldraftcaster.com/. `public/mock-draft/news_hub_feed.json` still feeds draft stories into the howboutwow.com news mix.
- `tools/`: site build, store checks, and local preview
- `pipelines/draftcaster/`: historical DraftCaster pipeline notes. Live DraftCaster work belongs in `ADABoyGD/nfldraftcaster`.
- `pipelines/shorts/`: shorts clipping, edit, QA scripts, assets, and playbook
- `pipelines/howbout20-0/`: howbout20-0 card builder (`build_cards.py`)

Vercel builds from `public/`. Files under `pipelines/` are source and workflow material, not static site output.

Independent fan show, not affiliated with the Dallas Cowboys or the NFL. All art is original.

## News Feed Production Elements (Embedded Tweets and Highlight Videos)

Gavin Dawson standing rule, Dec 21, 2026. The full agent instructions live in `AGENTS.md`. Muse and every other contributor must follow that section on every regular news story and every draft story.

All regular stories on the howboutwow.com news feed and all draft stories should include real, verified embedded X/Twitter posts (`embeds.tweets`) and YouTube highlight videos (`embeds.videos`) as production elements whenever relevant public ones exist. Never fabricate tweet URLs or YouTube video IDs. Verify each URL before adding it. Zero em-dashes (`\u2014`) anywhere in copy. Draft stories mixed into the news feed carry no byline unless written by actual Newbear Lesniewski.

Regular news story frontmatter uses one JSON line:

```json
embeds: {"tweets":[{"url":"https://x.com/HANDLE/status/POST_ID","author":"@HANDLE","caption":"Short written caption for the verified post."}],"videos":[{"youtube_id":"YOUTUBE_ID","title":"Highlight video title","channel":"Channel name"}]}
```

Draft `briefs[]` and `blogs[]` in `public/mock-draft/news_hub_feed.json` use the same `embeds` object. The shared renderer is `public/js/embeds.js`.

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
When a Cowboys News Feed story is live, post it @howboutwow via its Buffer account in the two-post format above (cliffhanger main ending "Link in replies.", link in reply). @gavindawson retweets only the strongest story main once per CT day, evening pick. Do not post until the story URL is verified live. No em dashes, no emojis.

### Embed recent show when relevant
If a recent How Bout Wow episode addresses the story topic, embed that show in the Cowboys News Feed story and cue it to the timestamp where Gavin and Newbear talk about it, using the episode transcript to find the exact start. Use YouTube embed with start time, label it clearly, like Watch Gavin and Newbear on this at 12:34. Never guess a timestamp, verify it in transcript or video.

### Byline
Cowboys News Feed articles use byline "HBW Staff". Source is credited in the story and original post is linked. Gavin quotes are labeled Gavin Dawson inside the story. Daily episode blogs use How Bout Wow Staff byline and recap line; never credit staff writing to Gavin or Newbear. Newbear's Den is only for writing Newbear personally wrote.

### Daily volume
No daily story limit. Publish real news, dedupe, no padding. Do not hold verified Tier A news to stay under a number.

### Tier B: ask Gavin first
Stories Muse is not sure of: unclear significance, single shaky source, rumor without a credible name behind it, viral clip with unclear context, opponent news outside game week, or anything that might be parody, satire, or fake. Send Gavin the source link, a two line summary, and ask: story or not. Do not publish until he answers.

### Cowboys Twitter Top 10
A running Top 10 of nothing but the most viral Cowboys-relevant tweets at the time, ranked by engagement. This is a separate section of the website with the Top 10 in it. There is no blog component to the Top 10. Each entry links to the original tweet, shows author and handle, and refreshes as engagement changes. Still doublecheck accounts so parody and fake accounts do not get presented as real news. Viral fan or influencer tweets can rank on engagement, labeled as what they are.

## howbout20-0 Data Pack

# howbout20-0 Data Pack
Cowboys-only 20-0 roster game for howboutwow.com (17-0 regular season + 3-game Playoff Boss Gauntlet)
Prepared by howbout20-0 for Gavin Dawson, Saturday Dec 12, 2026 (CT)
Status: research and design plan. No game code built yet.

Sourcing rule for this pack: every competitor fact cites where it came from. Every Cowboys stat was checked against Wikipedia (season list, season pages, player pages) or nflverse season data. Anything marked "design target" or "proposal" is our own tuning choice, not a fact about another game or about the Cowboys.

---------------------------------------------------------------------

## 0. Executive Summary

- Verdict: GO, with conditions. A Cowboys-only 20-0 game is a strong fit for How Bout Wow because the audience already argues about Cowboys history every day, and the franchise has a deep bench of legends, solid starters and famous disappointments across six decades.
- The biggest risk is real: single-franchise pool fatigue. League-wide games get variety from 32 teams. We only get Dallas, so variety has to come from seasons, roles, buckets, whammies, modes and a deep verified card pool.
- Core answer to fatigue: cards are player-SEASONS, not players. "1995 Emmitt Smith" and "2001 Emmitt Smith" are different cards with different real stats, so the same name can be a legend one spin and a trap the next.
- Target loop: about 60 seconds to draft 8 slots, about 8 to 10 seconds of season and playoff reveal, one tap to share or replay.
- Goal name: 20-0 means 17-0 in the regular season plus three playoff wins (Divisional or Wild Card style boss, NFC Championship boss, Super Bowl boss).

---------------------------------------------------------------------

## 1. Genre Benchmark Matrix

### 1.1 82-0.com (NBA)
Sources: 82-0.com page title and meta description; ESPN, Jun 5, 2026; DNVR interview with PlayVault CEO Bar Almog, Jun 16, 2026; Hans Cho "82-0: A User Guide", Jun 6, 2026; SportsMonkie guide; 82-0.com JavaScript bundles.
- Loop: five rounds. Each round spins a team and a decade. Pick one player from that team in that decade and slot him at PG, SG, SF, PF or C.
- Re-spins: one team re-spin and one era re-spin per game (DNVR, SportsMonkie).
- Modes: Classic (stats shown) and HoopIQ (stats hidden) per Hans Cho. SportsMonkie also lists 1v1.
- Scoring: points, rebounds, assists, blocks and steals per game combine into a "Strength Rating" that runs through a rapid season simulation (ESPN). Era-adjusted, non-linear win curve (SportsMonkie). Player stats are averaged across the player's tenure with that team in that decade (Hans Cho).
- Result tiers (Hans Cho): lottery (under 45 wins), playoff (about 45 to 53), contender (54 to 64), dynasty (65+), "historic" around 70+.
- Sharing: share buttons and share links of the form /s/<id> in the site code; players commonly post screenshots on X (ESPN, DNVR).
- Newer features seen in the site code: /playoff, /daily-tasks, /challenges, /1v1/challenge, booster ids for team, era and all respins, multi-pick, trade and prime. Exact rules for these were not visible without playing in a browser.
- Does well: dead simple rules, slot-machine suspense, the "top five" debate, near-impossible perfect score that keeps people retrying.
- Steal: one-screen loop, team plus era spin, stat-visible and stat-hidden modes, tier labels.
- Avoid: decade averages blur peak and decline years (Hans Cho flagged this). Use player-seasons instead.

### 1.2 Sleeper 17-0 (NFL fantasy)
Sources: Sleeper Support Center "17-0: How to Play & Rules", Jun 24, 2026; 17-0.sleeper.com page text.
- Loop: seven rounds. Each round assigns a random NFL team and season (1999 to 2025). Draft one player into an open slot.
- Roster: 1 QB, 2 RB, 2 WR, 1 TE, 1 FLEX (RB/WR/TE). Placed players can be moved to other eligible slots.
- Re-rolls: one team re-roll and one year re-roll per game.
- Chemistry: pairs earn bonuses, +1 past teammates, +1 same draft, +2 same team, +2 same college, plus curated Elite (+1) and Legendary (+2) duos (support article).
- Scoring note: the support article describes fantasy points per game plus chemistry. The in-game help text says starters are rated against others at their position in their era, the lineup average is the score, and the weakest starter caps the ceiling. Both point to balance mattering.
- Grades: S GOAT through F Toilet Bowl.
- Sharing: "Screenshot your final roster to share it."
- Web limit: the web version shows "You've used all 5 free plays for now" and points to the Sleeper app for unlimited plays.
- Does well: chemistry rewards real football knowledge; FLEX gives placement decisions.
- Steal: chemistry pairs, moveable flex slot, funny low grades.
- Avoid: limiting free web plays. Our audience should be able to replay endlessly.

### 1.3 First Down Studio, Build a 17-0 Team (NFL)
Sources: firstdown.studio/build-a-17-0-team page text and meta description; firstdown.studio home.
- Modes on page: Classic ("The original 6-pick challenge"), Ultimate ("The expanded roster challenge"), All-Time ("Build from any era since 1977"), Daily ("Three fixed All-Time challenges every day. Pick a difficulty, draft seven team-seasons, and chase today's optimal roster.").
- Slots shown: QB, RB, WR, TE, DEF, HC. Meta description lists QB, RB, WR, TE, DEF, OL and head coach.
- Spin gives a random NFL team. Search tip: type a position to find players.
- Other First Down Studio games listed: Build a 82-0 Team, Build a 162-0 Team, Build a 44-0 Team (WNBA), Build the GOAT Team.
- Does well: coach slot, multiple modes, daily with difficulty choice and optimal roster chase.
- Steal: head coach slot, difficulty tiers for the daily, personal best display.
- Note: I did not find a First Down Studio page specifically titled 20-0 (firstdown.studio/20-0 returned 404).

### 1.4 20-0.com, 20-0 Challenge (NFL)
Source: 20-0.com page and FAQ.
- Definition: perfect 20-0 is 17 regular-season wins plus 3 playoff wins.
- Loop: spin lands on an all-time NFL team and a roughly five-year era; draft the best available player into each position; full roster across offense and defense; 12 players.
- Modes: Solo Classic or Gridiron IQ (stats hidden), 2-Minute Drill (beat the clock), Daily (same spins for everyone, streak), Online ranked and casual, friend challenges with the same spins.
- Single-team mode: "lets you build the best roster in one franchise's history"; era filters for all-70s, all-90s or modern-only.
- Does well: clear 20-0 framing, daily streak, single-team mode proves demand for franchise-only play.
- Steal: 20-0 definition, daily streak, timed drill as a later mode.

### 1.5 HoopsHype 73-9 (NBA)
Sources: HoopsHype post by Jorge Sierra, Jul 13, 2026; 73-9.org strategy blog, Aug 10, 2026 (third-party site describing 73-9.org and HoopsMatic versions).
- HoopsHype: "$100 million to spend on players to try to beat the 2015-16 Warriors."
- 73-9.org description: five random team-season markets, one signing each, 82-game simulation compared against the 2015-16 Warriors; optional re-spins tax the bankroll; HoopsMatic shows "Re-spin for $10M"; after the simulation, compare with the strongest legal lineup from the same five markets.
- Does well: budget adds a real trade-off; a named historic opponent gives a clear target; best-possible comparison after the run.
- Steal: best-possible reveal, named boss opponents. Cap twist held for v2.

### 1.6 Databallr SixRings and SixRings Cube (NBA)
Sources: databallr.com/sixrings/how-to-play; databallr.com/sixrings/cube/faq; databallr.com/solocube.
- SixRings: pick five player-seasons; impact hidden until drafted; lineup bonuses (+3 for PG-SG-SF-PF-C, up to +2 balance, +4 Lockdown defense, health adjustment -1.5 to +1.5); percentile awards 0 to 6 rings; Trophy Case.
- Lifelines: Redeal (same team, fresh cast), Swap Teams, Position filter, Double Dip (two picks), Reveal (whole board), Flashbang (change seasons), Spyglass (reveal one card, 3 charges).
- Cube: 25-card board, five picks for $15 or less, rows priced $5 down to $1, board refills after every pick; one row reroll and one column reroll per run; rings by percentile (6 rings = better than 95% of finishes); daily boards reset midnight UTC.
- Does well: many small decisions, hidden values create reveal moments, trophy collection.
- Steal: Trophy Case style collection, reveal moment when ratings appear, many small lifelines later.
- Avoid: too many lifelines for a 60-second casual loop.

### 1.7 GoatLab GOAT Squad (NBA, with other sports editions)
Sources: goat-lab.app/goatsquad page; GoatLab "GOAT Squad Beginner's Guide", updated Sep 23, 2026.
- Spin: seven slots spin at once (PG, SG, SF, PF, C, sixth man, coach); hit STOP; keep one player; repeat. One do-over after the last lock.
- Coach modifies team overall by up to plus or minus five; sixth man counts three quarters.
- Boss series first to four against a boss from sixteen all-time teams; each boss has a quirk; comeback boost when down 3-1.
- Gauntlet: one life, forks, shops, relics, spoils wheel.
- Daily: same reels and boss for everyone, seeded from the date; attempt counts when you start; streaks run across GoatLab sports.
- Share Card and Copy Result buttons on the result screen.
- Does well: timing skill in the spin, boss personality, scouting report that names the star you passed on.
- Steal: boss quirks, "the one that got away" callout, daily attempt locked at start.

### 1.8 TrophyStreak Lift the Trophy (NFL, NBA, soccer)
Sources: trophystreak.com/games/sports/lift-the-trophy; trophystreak.com/games/sports.
- Daily draft from spun franchise eras. NFL Full Team (12) or Offense Only (6). Settings: stats on or knowledge only, schemes, salary cap.
- No dice rolls: "the same roster always gets the same record"; record compares your roster to the best roster your spins allowed, playoffs included.
- Everyone gets the same spins for the same day and settings. Challenge links send your exact spins to a friend. Free play is unlimited and does not count toward the daily.
- Results show each pick's rating and contribution, weakest link, and how close you came to the next grade.
- Daily puzzles unlock at midnight US Eastern.
- Does well: deterministic results make daily comparisons fair; best-possible comparison; challenge links; weakest link and near-miss messaging.
- Steal: deterministic daily, challenge links, "how close to next grade" line.

### 1.9 Do You Know Ball? (multiple unrelated games share this name)
- doyou-knowball.com: daily draft where each round uses the same daily teams and era for everyone; fill QB, RB, RB, WR, WR, TE; after each round your lineup is shown beside the Best Possible lineup; picks and Best Possible players are removed from future rounds in Survival; score is the sum of each round's ceiling percentage. Modes include Daily Draft, Battle, Challenges, Bullseye.
- trivelagames.com/dykb: soccer trivia gauntlet, daily ten questions, endless mode with three lives.
- do-you-know-ball.com: daily mystery player guessing from career stats.
- Steal: showing Best Possible side by side after every result; removing used stars in a survival-style run to force deeper cuts.

### 1.10 Single-franchise angle in the wild
Source: perfect170.com article "Can One Franchise Go 17-0?", Try Hard Studios, October 2026.
- In that game's pool the Cowboys had cards in every era except the 1980s, tied with the Rams for the most era coverage.
- Its best hypothetical all-Cowboys roster ranked 2nd of 31 franchises by strength, with +4 chemistry from Aikman, Irvin and Novacek (all DAL 1990s).
- Takeaway: the Cowboys catalog is deep enough to carry a single-franchise game, and the Cowboys name is a proven draw inside this genre.

### 1.11 Matrix summary
| Game | Spin unit | Slots | Lifelines | Daily | Best Possible | Share | Steal for howbout20-0 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 82-0.com | Team + decade | 5 | 1 team + 1 era re-spin | Newer features in code, rules not verified | Not verified | Share links, screenshots | Simple loop, hidden-stats mode |
| Sleeper 17-0 | Team + season | 7 | 1 team + 1 year re-roll | Leaderboard on page | Not verified | Screenshot | Chemistry, flex slot |
| First Down Studio 17-0 | Team | 6 (QB RB WR TE DEF HC) | Not verified | 3 fixed daily challenges | "today's optimal roster" | Not verified | Coach slot, daily difficulty |
| 20-0.com | Team + ~5-year era | 12 | Re-rolls (FAQ) | Shared daily + streak | Not verified | Friend challenges | 20-0 framing, streak |
| HoopsHype 73-9 | Team-season | 5 | Re-spin costs $10M | Not verified | Yes (per 73-9.org) | Not verified | Budget trade-off, best possible |
| SixRings / Cube | Board of player-seasons | 5 | Many lifelines | Daily boards | Not verified | Not verified | Trophy collection |
| GOAT Squad | All slots spin, STOP | 7 | One do-over | Seeded daily | Not verified | Share Card, Copy Result | Boss quirks, passed-star report |
| Lift the Trophy | Franchise + era | 6 or 12 NFL | 1 offense + 1 defense reroll (NFL) | Shared daily | Yes | Challenge links | Deterministic daily, near-miss line |
| Do You Know Ball? (doyou-knowball.com) | Team + era | 6 per round | Not verified | Shared daily | Yes, side by side | Challenge links | Best Possible side by side |

---------------------------------------------------------------------

## 2. Go / No-Go Verdict and Addiction Optimization Thesis

### 2.1 Verdict: GO, with conditions
Proceed to a playable v1 if these conditions are met:
1. Card pool of at least 600 verified Cowboys player-season cards at launch, covering 1966 to 2025, including defense, offensive line and coaches. Under about 400 cards, repetition will show within a few sessions.
2. Cards are player-seasons, so repeats of a name are still new decisions.
3. Anti-repetition spin rules (Section 7.5) are built into v1, not added later.
4. Unlimited replay with no play limits, plus a Daily for the show.
5. Every card stat is verified before it ships. A wrong Cowboys stat would hurt credibility with this audience fast.

### 2.2 What makes a Cowboys-only 20-0 game a hit
- Built-in identity: every spin is a Dallas season, so every result is a Cowboys argument. Fans do not need to know other franchises.
- Built-in villains: Cowboys heartbreak history supplies named bosses (2007 Giants, 2014 Packers, 1981 and 1994 49ers, 1975 and 1978 Steelers), all verified playoff results.
- Built-in comedy: famous disappointments and bad years (1989 went 1-15, 2001 Ryan Leaf) make whammies funny instead of frustrating.
- Built-in distribution: How Bout Wow episodes, shorts, 105.3 The Fan, and X. Gavin and Newbear can play the Daily on air.

### 2.3 Biggest risks and design answers
| Risk | Why it matters | Design answer |
| --- | --- | --- |
| Pool fatigue | Only one franchise | Player-season cards; 600+ cards at launch; season reel plus bucket reel; era-weighted spins; recent-spin memory; collection book |
| Solved meta | Players learn "always take X" | Positional chicken, lifeline timing, synergy choices, whammies, hidden-rating mode later |
| Repetitive results | Same record outcomes feel flat | Many tier labels, boss variety, weakest-link callouts, near-miss lines, Best Possible gap |
| Luck feels unfair | Bad spins cause rage quits | Guaranteed minimum quality per pool, two lifelines, pity rule after repeated bad spins, Best Possible shows what was possible |
| Too easy or too hard 20-0 | Either kills the chase | Tune with simulations (targets in Section 6.6) |
| Data errors | Credibility | Source column per stat, verification pass, feedback link on cards |
| Licensing and marks | Cowboys and NFL logos and names | Use text names and our own HBW art; add a fan-made, unofficial disclaimer; confirm with Gavin before launch |

### 2.4 Addiction optimization thesis
- Short loop: a full run in about 60 to 75 seconds, so "one more" is cheap.
- Variable reward: the spin is the slot machine moment; whammies and legend seasons are the jackpots.
- Near-miss tension: show losses by small margins and playoff exits late, and tell the player how close they were.
- Skill you can feel: lifelines, slot placement and synergy give players a reason to believe the next run will be better.
- Clear ceiling: Best Possible reveal turns every result into a puzzle to beat.
- Social proof: Daily shared seed lets listeners compare with Gavin and Newbear.
- Collection: a card book that fills over many runs gives long-term progress.

---------------------------------------------------------------------

## 3. Core Loop and Exact Roster Structure

### 3.1 Loop (design target: 60 to 75 seconds)
1. Tap SPIN. Season reel (or bucket reel) lands, about 1.5 seconds of animation, skippable by tap.
2. Pool appears: the Cowboys players from that season, grouped by slot, each with season stat line.
3. Tap a player, tap an open slot he fits. Optional lifeline before picking.
4. Repeat until 8 slots are filled.
5. Ratings reveal, then the 17-game season plays out quickly, then the Playoff Boss Gauntlet if qualified.
6. Result card: record, tier, weakest link, Best Possible, share and replay buttons.

### 3.2 Slots (8)
| # | Slot | Eligible positions | Why it is there |
| --- | --- | --- | --- |
| 1 | QB | QB | Face of the roster, biggest talk driver |
| 2 | RB | RB, FB | Emmitt, Dorsett, Murray, Elliott debates |
| 3 | WR | WR | Irvin, Pearson, Dez, Lamb debates |
| 4 | WR/TE | WR or TE | Flex slot, the positional chicken lever |
| 5 | OL Anchor | T, G, C | Honors the great lines (Larry Allen era); rated on honors and line reputation, see 7.4 |
| 6 | Front 7 | DE, DT, LB, Edge | Lilly, Randy White, Harvey Martin, Ware, Parsons |
| 7 | Secondary | CB, S | Renfro, Walls, Woodson, Diggs, Bland |
| 8 | Head Coach | Head coach season | Landry, Johnson, Switzer, Parcells and others |

Rule: one card per player per run. If "1995 Emmitt Smith" is drafted, no other Emmitt Smith card can be drafted in that run.

### 3.3 Why 8 slots
- League-wide games range from 5 (82-0.com) to 12 (Lift the Trophy full team, 20-0.com). Eight gives both sides of the ball plus a coach while staying near 60 seconds.
- Fewer than 7 makes results feel swingy; more than 9 slows the loop.

---------------------------------------------------------------------

## 4. Reel Mechanics, Spin Categories and Whammy Design

### 4.1 Reels
- Season Reel (default): lands on one Cowboys season from 1966 to 2025. Pool is that season's roster.
- Bucket Reel (v1 light, v2 full): lands on a category instead of a season, and the pool is Cowboys player-seasons that fit it. Proposed buckets: Ring of Honor, Undrafted Gems, Acquired by Trade, Drafted in the 2000s, Super Bowl Seasons (1971, 1977, 1992, 1993, 1995), Landry Era, 90s Dynasty, Heartbreak Seasons.
- Reel mix proposal for v1: 6 Season Reel spins and 2 Bucket Reel spins per run, order randomized. Bucket membership must be verified per card before use.

### 4.2 Season weighting (design target)
- Every season from 1966 to 2025 is eligible once its pool is verified.
- Base weight equal per season, then adjusted so that:
  - Legend-heavy seasons (for example 1971, 1977, 1992, 1993, 1995, 2007, 2014, 2016) appear often enough to feel exciting but not on most spins.
  - Whammy seasons (for example 1988 3-13, 1989 1-15, 2000 and 2001 5-11, 2015 4-12) appear at a controlled rate.
- Proposed target per spin: about 20% chance the landed pool contains at least one Legend tier card for an open slot; about 12% chance the pool is a whammy season. Tune after playtesting.

### 4.3 Pool quality guarantees (design target)
- Each pool must contain at least one playable card (Starter tier or better) for at least one open slot, otherwise respin automatically at no cost.
- Pity rule: if a player sees three straight pools with no Starter-or-better card for any open slot, the next spin is weighted toward stronger seasons.

### 4.4 Whammy design
- Whammy = a card or pool that looks tempting by name or season but is weak by real stats.
- Verified whammy examples:
  - 1989 season: 1-15. Michael Irvin played 6 games, 26 catches, 378 yards. Herschel Walker played 5 games, 81 carries, 246 yards.
  - 2000 season: 5-11. Troy Aikman 11 games, 1,632 yards, 7 TD, 14 INT.
  - 2001 season: 5-11. Ryan Leaf 4 games, 494 yards, 1 TD, 3 INT. Emmitt Smith 1,021 rush yards, 3 TD.
  - 2003 Quincy Carter: 3,302 yards, 17 TD, 21 INT.
- Whammy presentation: a funny label on the result card, for example "Whammy victim: 2001 Ryan Leaf", plus a callout during the season sim.
- Whammy fairness: whammies should be avoidable with knowledge or lifelines most of the time, so they feel like comedy, not punishment.

### 4.5 Near-miss pacing
- Season reveal shows each game quickly, slowing down on close games.
- If the run ends 16-1 or loses a playoff game, show the margin and the slot that hurt most.
- Result screen line examples: "One game from 17-0." "Lost the NFC title game by the secondary."

---------------------------------------------------------------------

## 5. Strategy Layer

### 5.1 Lifelines (2 per run in v1)
- Audible: respin the current reel once. Keeps already placed players.
- Jerry Trade: swap one already placed player for a player from the current pool who fits that slot. One use per run.
- Daily mode: same lifelines, same spins for everyone.

### 5.2 Positional chicken
- Players choose whether to fill a scarce slot now or save it.
- The WR/TE flex slot is the safety net. Scarcer slots in a Cowboys-only pool are likely OL Anchor, Secondary and Head Coach; confirm with pool counts during data build.
- UI hint: show which open slots the current pool can fill.

### 5.3 Synergy bonuses (small, capped)
Proposed bonuses, each verified against real Cowboys history before shipping:
- Triplets: Aikman, Smith and Irvin cards from 1990s seasons. Verified together on Super Bowl teams in 1992, 1993 and 1995.
- Same-season stack: 3 or more cards from the same season.
- QB and his top target from the same season, for example 1995 Aikman and 1995 Irvin (pairing to be verified by season stats).
- Coach fit: coach card from the same era as most of the roster.
- Cap: total synergy bonus limited so synergy cannot rescue a roster with a true weak link.

### 5.4 Skill vs luck balance (design target)
- Target feel: luck sets the menu, skill picks the meal.
- Measure in playtesting: compare average results of a "best available" strategy bot vs random picks vs real players. Skill should clearly beat random, but perfect play should not guarantee 20-0.

---------------------------------------------------------------------

## 6. Simulation and Scoring Engine

### 6.1 Card rating
- Each player-season card gets a 0 to 99 rating from its real season production relative to other Cowboys player-seasons at the same position, with era normalization.
- Offense: passing, rushing and receiving production, touchdowns, efficiency, games played.
- Defense: sacks, interceptions, tackles where available, honors. Pre-1999 defensive stats are less complete, so honors and reputation inputs will be documented per card.
- OL Anchor: no box score stats, so ratings use verified honors (Pro Bowl, All-Pro) and games started, documented per card.
- Head Coach: season record, playoff result, and coaching tenure success, with small bounded effect.

### 6.2 Team strength
- Offense score: weighted average of QB, RB, WR, WR/TE, OL Anchor (proposal: QB 35%, WR and WR/TE 30% combined, RB 15%, OL 20%).
- Defense score: Front 7 and Secondary (proposal: 50% each).
- Team Power = 55% Offense + 45% Defense + coach modifier + synergy, minus a weak-link penalty based on the lowest card.
- Weak-link penalty makes one bad slot matter, which is where whammies bite.

### 6.3 Regular season (17 games)
- Fixed schedule of opponent strength tiers, same structure every run.
- Win probability per game from Team Power vs opponent tier.
- Unlimited mode: random seed per run, so the same roster can vary slightly.
- Daily mode: seed from the date and roster, so identical rosters get identical seasons and comparisons are fair (Lift the Trophy uses deterministic results for this reason).

### 6.4 Playoff Boss Gauntlet (3 games)
- Qualification proposal: 10 or more regular-season wins.
- Boss 1 (Divisional round slot): one of the 2007 Giants (beat Dallas 21-17 in the Divisional round), 2014 Packers (beat Dallas 26-21 in the Divisional round), 2016 Packers (beat Dallas 34-31 in the Divisional round).
- Boss 2 (NFC Championship): 1981 49ers (beat Dallas 28-27) or 1994 49ers (beat Dallas 38-28).
- Boss 3 (Super Bowl): 1975 Steelers (beat Dallas 21-17 in Super Bowl X) or 1978 Steelers (beat Dallas 35-31 in Super Bowl XIII).
- Boss quirks (proposal, flavor only): for example a boss that punishes a weak secondary. Quirks must be explained on screen.
- Boss selection in Daily mode is seeded by date.

### 6.5 Result tiers
- 20-0: 17-0 plus Super Bowl win. Top prize.
- Super Bowl Champion with regular-season losses.
- Super Bowl loss.
- NFC Championship loss.
- Divisional loss.
- Missed playoffs.
- "1989 vibes" for very low win totals.

### 6.6 Tuning targets (design targets, to be validated by simulation)
- Random picks: median around 7 to 9 wins.
- Typical player: median around 10 to 12 wins.
- Strong play: 13 to 15 wins common, playoff runs frequent.
- 17-0 regular season: rare, roughly 1 to 3% of runs.
- 20-0: very rare, roughly 1 in 150 to 1 in 300 runs, so it stays a chase.
- Near misses: a meaningful share of strong runs should finish 16-1 or lose in the playoffs.

---------------------------------------------------------------------

## 7. Cowboys Historical Player-Season Database Plan

### 7.1 Pool size targets
- Launch v1: at least 600 verified cards. Stretch: 800.
- v2: 1,000+.
- Per season: about 10 to 16 cards across the 8 slots, including at least one OL, one Front 7, one Secondary and the head coach where verifiable.

### 7.2 Eras covered
- 1966 to 2025, grouped as: Landry early (1966 to 1970), Landry prime (1971 to 1982), Landry late (1983 to 1988), Johnson rebuild and rise (1989 to 1993), Switzer (1994 to 1997), Gailey (1998 to 1999), Campo (2000 to 2002), Parcells (2003 to 2006), Phillips (2007 to 2010), Garrett (2010 to 2019), McCarthy (2020 to 2024), Schottenheimer (2025).
- Coach tenures verified from Wikipedia "List of Dallas Cowboys head coaches". 2010 was split between Phillips and Garrett.
- Starting at 1966 includes the first playoff era; 1960 to 1965 can be added later if pools are deep enough.

### 7.3 Tier structure
| Tier | Meaning | Rating range (proposal) |
| --- | --- | --- |
| Legend | All-time great Cowboys season | 90 to 99 |
| Star | Pro Bowl level season | 82 to 89 |
| Starter | Solid starter | 72 to 81 |
| Role Player | Replacement level | 60 to 71 |
| Whammy | Weak or joke season | below 60 |

### 7.4 Data sources
- nflverse season stats (offense 1999 to 2024 available on the box; defensive season stats 1999 to 2024 available) and nflverse rosters (1981 onward available).
- Wikipedia season pages and player pages for 1966 to 1998 and for honors.
- Pro-Football-Reference for cross-checks (returned 403 to direct download during research, so use a browser or manual checks if needed).
- Each card stores: player, season, position, slot eligibility, stat line, honors, tier, rating, source.

### 7.5 Anti-repetition mechanics
- Recent-season memory: a season spun in the last 2 runs gets lower weight in Unlimited mode.
- Recent-card memory: cards drafted in recent runs are de-emphasized in pool ordering, never removed.
- Era spread: each run's spins are spread across at least 3 era groups where possible.
- Bucket spins add variety beyond seasons.
- Collection book: track unique cards drafted; milestones unlock badges.
- Rotating weekly bucket or theme (v2), for example "Doomsday Week".

### 7.6 Verified sample entries
Season records and playoff results: Wikipedia "List of Dallas Cowboys seasons". Player stats: Wikipedia player pages and nflverse.

| Card | Slot | Verified stats | Suggested tier |
| --- | --- | --- | --- |
| 1971 Roger Staubach | QB | 1,882 pass yds, 15 TD, 4 INT, 104.8 rating | Legend |
| 1977 Roger Staubach | QB | 2,720 pass yds, 18 TD, 9 INT | Star |
| 1977 Tony Dorsett | RB | 1,007 rush yds, 12 TD (rookie) | Star |
| 1981 Tony Dorsett | RB | 1,646 rush yds | Legend |
| 1977 Drew Pearson | WR | 48 rec, 870 yds, 2 TD | Star |
| 1991 Michael Irvin | WR | 93 rec, 1,523 yds, 8 TD | Legend |
| 1995 Michael Irvin | WR | 111 rec, 1,603 yds, 10 TD | Legend |
| 1992 Troy Aikman | QB | 3,445 pass yds, 23 TD, 14 INT | Star |
| 1992 Emmitt Smith | RB | 1,713 rush yds, 18 TD | Legend |
| 1995 Emmitt Smith | RB | 1,773 rush yds, 25 TD | Legend |
| 1992 Jay Novacek | WR/TE | 68 rec, 630 yds, 6 TD | Starter |
| 2007 Tony Romo | QB | 4,211 pass yds, 36 TD, 19 INT | Star |
| 2007 Terrell Owens | WR | 81 rec, 1,355 yds, 15 TD | Legend |
| 2007 Jason Witten | WR/TE | 96 rec, 1,145 yds, 7 TD | Star |
| 2008 DeMarcus Ware | Front 7 | 20.0 sacks | Legend |
| 2011 DeMarcus Ware | Front 7 | 19.5 sacks | Legend |
| 2014 DeMarco Murray | RB | 1,845 rush yds, 13 TD | Legend |
| 2014 Dez Bryant | WR | 88 rec, 1,320 yds, 16 TD | Legend |
| 2016 Dak Prescott | QB | 3,667 pass yds, 23 TD, 4 INT | Star |
| 2016 Ezekiel Elliott | RB | 1,631 rush yds, 15 TD | Legend |
| 2021 Trevon Diggs | Secondary | 11 INT | Legend |
| 2023 CeeDee Lamb | WR | 135 rec, 1,749 yds, 12 TD | Legend |
| 2023 Micah Parsons | Front 7 | 14.0 sacks | Legend |
| 2023 Daron Bland | Secondary | 9 INT | Star |
| 1995 Darren Woodson | Secondary | 94 combined tackles, 2 INT | Star |
| 1989 Michael Irvin | WR | 6 games, 26 rec, 378 yds | Whammy |
| 1989 Herschel Walker | RB | 5 games, 246 rush yds | Whammy |
| 2000 Troy Aikman | QB | 11 games, 1,632 yds, 7 TD, 14 INT | Whammy |
| 2001 Ryan Leaf | QB | 4 games, 494 yds, 1 TD, 3 INT | Whammy |
| 2003 Quincy Carter | QB | 3,302 yds, 17 TD, 21 INT | Whammy or Role Player |

Suggested tiers are proposals; final tiers come from the rating formula.

### 7.7 Verified season context
- Super Bowl champions: 1971 (SB VI, 24-3 vs Dolphins), 1977 (SB XII, 27-10 vs Broncos), 1992 (SB XXVII, 52-17 vs Bills), 1993 (SB XXVIII, 30-13 vs Bills), 1995 (SB XXX, 27-17 vs Steelers).
- Super Bowl losses: 1970 (SB V, 16-13 vs Colts), 1975 (SB X, 21-17 vs Steelers), 1978 (SB XIII, 35-31 vs Steelers).
- NFC Championship losses: 1981 (28-27 at 49ers), 1994 (38-28 at 49ers).
- Bad seasons: 1988 3-13, 1989 1-15, 2000 5-11, 2001 5-11, 2015 4-12.
- Recent playoff exits: 2021 Wild Card loss to 49ers 23-17, 2022 Divisional loss at 49ers 19-12, 2023 Wild Card loss to Packers 48-32.

---------------------------------------------------------------------

## 8. Retention, Modes and Viral Loop

### 8.1 Daily Challenge (for Gavin and Newbear)
- One shared set of spins per day, seeded by date, resetting at midnight CT.
- One official attempt; practice after that does not count.
- Daily number on the share card, for example "Daily #12".
- On-air use: Gavin and Newbear play the same Daily and compare records and picks.

### 8.2 Unlimited Grind
- Unlimited replays with fresh spins. No play caps.
- Personal best record, best tier, 20-0 count.

### 8.3 Best Possible reveal
- After each run, compute the best roster achievable from the same spins and lifelines, and its expected record.
- Show "You got 14-3. Best Possible from these spins: 17-0." plus the picks that differed.

### 8.4 Streaks, medals, achievements (stored in the browser for v1)
- Daily streak counter.
- Medals: first 17-0, first 20-0, first Super Bowl win, survived a whammy season and still made playoffs, Triplets assembled, all five Super Bowl seasons represented in the collection.
- Collection book progress.

### 8.5 Share card
- 1080x1350 portrait PNG generated in the browser.
- Contents: HBW logo, "HOWBOUT20-0", 8 picks with season tags, regular-season record, playoff path with boss names, tier badge, weakest link, Best Possible gap, Daily number, howboutwow.com watermark.
- One-tap share via mobile share sheet; download or copy on desktop; copy-text version for X, for example: "I went 16-1 and lost the Super Bowl to the '78 Steelers. Can you go 20-0? howboutwow.com"
- No emojis in share text, matching HBW copy rules.
- Challenge link (v2): send your exact spins to a friend, like Lift the Trophy challenge links.

---------------------------------------------------------------------

## 9. UX, Visual Identity and howboutwow.com Integration

### 9.1 What howboutwow.com is
- Wix site ("Wix.com Website Builder" in page code, static.wixstatic.com assets).
- Title "HOWBOUTWOW | Football Podcast". Description: "HowBoutWow is a Dallas Cowboys Podcast hosted by Gavin Dawson and Newbear Lesniewski."
- Navigation: WATCH, NEWS, FEATURES, TALENT, ABOUT, CONTACT.
- About page line: "Their era was an aura. We're here to talk about how they get it back."

### 9.2 Visual identity
- Logo: cream and silver line art (football, microphone, cowboy hat, star) on deep navy, about #001030 to #001942.
- Site palette also uses Cowboys blue #003594 and navy #041E42.
- Game palette proposal: navy background, cream text, silver card borders, Cowboys blue highlights, a gold accent for 20-0 and trophies.
- Fonts: Oswald for headlines (already in the HBW shorts pack), clean sans for stats.

### 9.3 Mobile UX
- Portrait first, one thumb reach: SPIN button at bottom, lifelines next to it.
- Pool list sorted by slot, tap player then tap slot; big tap targets.
- Fast animations with tap to skip.
- No account required; progress saved in the browser.
- Works inside an embedded frame if hosted on Wix.

### 9.4 Hosting plan
- Build as a static web app (HTML, CSS, JavaScript) with the card data as JSON.
- Option A: host the static app on a static host and link or embed it from howboutwow.com.
- Option B: embed via Wix embed or custom code element.
- Lil Webby manages howboutwow.com hosting and deployment. Coordinate the URL, for example howboutwow.com/howbout20-0, with Lil Webby and Gavin.
- Nothing gets published without Gavin's approval.

### 9.5 Naming
- Game name: howbout20-0.
- Note: 20-0.com describes itself as "the original 20-0 football roster-builder". Our name is clearly branded How Bout Wow and Cowboys-only, which keeps it distinct.

---------------------------------------------------------------------

## 10. Phased Build Roadmap

### v1 playable MVP
1. Data: build and verify at least 600 cards, 1966 to 2025, all 8 slots, with sources.
2. Engine: ratings, team strength, 17-game sim, qualification, 3-boss gauntlet, tiers.
3. Loop: Season Reel plus light Bucket Reel, 8 slots, Audible, Jerry Trade, synergy.
4. Results: animated season, boss gauntlet, Best Possible, share card.
5. Modes: Unlimited and Daily.
6. Local streaks and personal bests.
7. Simulation tuning to hit Section 6.6 targets.
8. Playtest on mobile, then Gavin and Newbear review.

### v2 polish
- Full Bucket Reel and weekly themes.
- Film Room mode (ratings hidden).
- Salary cap twist.
- Challenge links and simple leaderboard.
- Achievements and collection book expansion.
- Sound, haptics, richer animations.
- 2-Minute Drill timed mode.

### Decisions for Gavin before v1 build
1. Slots: confirm 8 slots (QB, RB, WR, WR/TE, OL Anchor, Front 7, Secondary, Head Coach) or adjust.
2. Reel mix: Season Reel only in v1, or 6 season spins plus 2 bucket spins.
3. Boss Gauntlet: include the 3 named heartbreak bosses in v1, or ship a simpler playoff sim first.
4. Branding and marks: confirm the unofficial fan-game disclaimer and whether any Cowboys marks can be used.

---------------------------------------------------------------------

## Appendix: Research files on the box
- /workspace/howbout20-0/research/ (competitor pages saved)
- /workspace/cowboys-17-0-game/research/ (82-0.com and howboutwow.com captures, nflverse data, Wikipedia season and player data)
- /workspace/cowboys-17-0-game/research-notes.md and /workspace/cowboys-17-0-game/v1-build-spec.md (earlier notes)

---------------------------------------------------------------------

## 11. Locked-In v1 Updates (Approved by Gavin Dawson, Dec 12, 2026)

These decisions supersede earlier open questions and Wix-only hosting notes in Sections 1 through 10:

### 11.1 Hosting & Repo Target
- howboutwow.com is moving to Vercel (`https://github.com/ADABoyGD/HowBoutWow`).
- Build `howbout20-0` directly into the Vercel site on a new branch and open a pull request (do not push to `main`).
- Match the existing repo's framework, styling, Cowboys navy/silver aesthetic, and navigation so `/howbout20-0` (or the repo's cleanest route structure) feels native to howboutwow.com.

### 11.2 Same rules for everybody (updated Dec 14, 2026)
No pre-game loadout and no lifelines. Every player gets 8 rounds, 6 season rounds and 2 Cowboys bucket rounds, and makes exactly 1 pick from each round to fill the 8 roster slots. Legend rarity, the injury roll, Target Season slates, chemistry, and the playoff bosses apply the same way to every run.

### 11.3 Target Season & Playoff Boss Matchup Vulnerabilities
- Every run drops the player's drafted squad into a specific **Target Season Slate** (e.g., 1978 Ground-and-Pound, 1995 Balanced Dynasty, 2007 Pass-Rush Gauntlet, 2014 Air Raid, 2023 Modern Shootout) plus the 3-game **Heartbreak Playoff Boss Gauntlet** (Divisional, NFC Championship, Super Bowl).
- Each Target Season and Playoff Boss has concrete matchup strengths and vulnerabilities so fans can discover counter-builds over repeat runs (for example, pass-rush slates and the 2007 Giants punish weak OL Anchor builds, QB-heavy slates and the 2014 Packers shred weak Secondary builds, and the 1978 Steelers punish one-dimensional offenses lacking Front 7 support).
- Do not spell out exact formulas up front; instead, surface a punchy post-game scouting note ("Your Secondary got exposed against Rodgers" or "Larry Allen neutralized the Giants front four") so fans discover and debate the meta on X and How Bout Wow.

### 11.4 Triplets & Doomsday Synergies
- Confirmed in v1: pairing a QB, RB, and WR/TE who played together in Dallas (Aikman/Emmitt/Irvin, Staubach/Dorsett/Pearson, Romo/Murray/Dez, Dak/Zeke/CeeDee) awards a capped **Triplets Bonus**, alongside defensive era stacks like **Doomsday**.

### 11.5 Email Last, Points, & Server-Verified Weekly 20-0 Merch Leaderboard
- **Email last:** Players play first with the rules visible at the start. After the draft, email is the last step before posting to the board. Copy explains the email makes the run eligible for the weekly leaderboard and prizes, stays private, and is never shown publicly. A display name or X handle is what the public board shows. Persist locally in the browser so returning players see it prefilled at that final step.
- **Points System:** Every completed run awards points based on regular-season wins, playoff wins, and a major bonus for hitting 20-0, encouraging repeat play all week.
- **Weekly 20-0 Tracking:** Track each email's total points, total runs, and verified 20-0 wins bucketed by week (Monday to Sunday, America/Chicago time) for weekly merch giveaways.
- **Server-Side Verification:** Because real merch is on the line, issue a signed/verifiable run seed from a Vercel API route and verify the player's 8 picks and 20-0 simulation result on the server before recording points or a 20-0 win.
- **Public vs Private Data:** Public Weekly Leaderboard shows only display names/handles, 20-0 count, and points (never email addresses). Provide a protected admin/export route (gated by an env secret) so Gavin can export weekly winner emails and stats. Support a clean Postgres/Supabase persistence layer via env vars with an automatic in-memory/local fallback when DB env vars are not yet set so Vercel preview deployments work immediately out of the box.

## 12. Elite boss pool (verified Dec 14, 2026)

Records below were checked against Pro Football Reference team pages and the Super Bowl / championship box scores. Anything that could not be checked was left out. The seven Cowboys heartbreak bosses stay in the gauntlet at their old ratings. Twelve all-time teams were added. Each run still draws one boss per round. Divisional elites are rated 88 to 91, NFC Championship elites 92 to 93, Super Bowl elites 94 to 97.

| Boss | Round | Rating | Record used in the scouting note |
| --- | --- | --- | --- |
| 2022 49ers | Divisional | 90 | 13-4, beat Dallas 19-12 in the divisional round, lost the NFC Championship 7-31 at Philadelphia (164 yards, 3 turnovers) |
| 1966 Packers | Divisional | 91 | 12-2, beat Dallas 34-27 for the NFL title (Dallas rushed for 187), won Super Bowl I 35-10. Defense led the NFL in points allowed (163). |
| 1970 Colts | NFC Championship | 92 | 11-2-1, won Super Bowl V 16-13 over Dallas. Baltimore turned it over 7 times. Jim O'Brien kicked a 32-yard field goal. |
| 2019 Chiefs | NFC Championship | 92 | 12-4, 451 points (5th), 308 allowed (7th), won Super Bowl LIV 31-20 |
| 1967 Packers | NFC Championship | 93 | 9-4-1, beat Dallas 21-17 for the NFL title. Bart Starr was sacked 8 times and scored the winner on a 1-yard rush. Won Super Bowl II 33-14. |
| 1991 Redskins | NFC Championship | 93 | 14-2 under Joe Gibbs, 485 points (1st), 224 allowed (2nd), won Super Bowl XXVI 37-24 |
| 2007 Patriots | Super Bowl | 94 | 16-0, 589 points (1st), 274 allowed (4th), lost Super Bowl XLII 14-17 |
| 1989 49ers | Super Bowl | 95 | 14-2 under George Seifert, 442 points (1st), lost 21-17 to Green Bay with 4 turnovers and 71 rushing yards, won Super Bowl XXIV 55-10 |
| 1984 49ers | Super Bowl | 95 | 15-1 under Bill Walsh, defense led the NFL in points allowed (227), only loss 20-17 to Pittsburgh (175 rush yards), won Super Bowl XIX 38-16 |
| 2013 Seahawks | Super Bowl | 95 | 13-3, first in points allowed (231), lost 17-10 to Arizona on 192 yards, won Super Bowl XLVIII 43-8 (Denver rushed for 27) |
| 1985 Bears | Super Bowl | 96 | 15-1, defense led the NFL in points allowed (198), only loss 38-24 at Miami, blanked Dallas 44-0, won Super Bowl XX 46-10 |
| 1972 Dolphins | Super Bowl | 97 | 14-0, then 17-0, led the NFL in points scored and points allowed, won Super Bowl VII 14-7 (184 rush yards, 69 pass yards) |

Heartbreak bosses that stay: 2007 Giants (Divisional 88), 2014 Packers (Divisional 89), 2016 Packers (Divisional 88), 1981 49ers (NFC Championship 90), 1994 49ers (NFC Championship 91), 1975 Steelers (Super Bowl 90, Super Bowl X was 21-17), 1978 Steelers (Super Bowl 91, Super Bowl XIII was 35-31). Each boss has a matchup vulnerability and a counter. The post-game note shows the one your roster actually hit.

## 13. Legend seasons (uncapped, rare)

A legend season is a card whose tier is Legend. The book has no Hall of Fame field. Pro Bowl and All-Pro honors are missing on famous peak years (1995 Emmitt Smith has an empty honors list), so those honors cannot define the pool. Tier Legend is the tag that already marks the peak seasons. Ring of Honor is a separate bucket: a Ring of Honor player in a quiet year is not a legend season.

Each reel keeps a real option at every position in that pool (a non-legend at that spot, plus a second player when the pool has one) so the draft can finish. One extra card is a legend with probability 0.42 when the roster has no legend yet. A position whose only cards are legends can also show one at that same probability. Each legend already drafted halves that probability. Nothing rejects a fourth or a sixth legend. Trap seasons stay in the pool, including 1989 Irvin. The browser asks the server for the current reel only. Future rounds are not in the seed payload.


## 14. No-loadout calibration (Dec 14, 2026)

Wild Cards were removed at Gavin's direction. The regular-season schedule was eased and boss games use a wider luck divisor than regular-season games. In 10,000 attempted runs per strategy, completed legal drafts finished at these rates: random median 6 wins and 0.01 percent 20-0, typical top-rated pick median 14 wins and 1.10 percent 20-0, sharp scarcity-aware pick median 14 wins and 1.34 percent 20-0. Four or more legends landed in 0.23 percent of typical and sharp runs.

Newbear top moments rule, Gavin Dec 16, 2026: Newbear's Den may also show show highlights of Newbear top moments that are not shorts, cued to verified transcript timestamps, clearly labeled show highlights selected by How Bout Wow Staff. Never credit those clips as Newbear writing. His written timeline remains only posts he personally wrote.

## 15. Mike Irvin's Punchout

Muse and anyone else working in this repo: this is the record of what Mike Irvin's Punchout is, what shipped, and the design thinking behind each call. Read it before changing `public/mike-irvin-punchout/game.html`.

### 15.1 What it is and where it lives

Mike Irvin's Punchout is a single-file HTML5 canvas arcade boxing game at `public/mike-irvin-punchout/game.html`. It is live at https://howboutwow.com/mike-irvin-punchout/. The page wrapper is built by `tools/build-site.js` and loads that file in an iframe. Coach Jimmy shout clips sit beside the game as `coach-dodge.mp3` and `coach-duck.mp3`. Promo art is `public/img/mike-irvin-punchout.webp`. The home page and `/arcade/` both link to the game.

The game is inspired by NES *Mike Tyson's Punch-Out!!*. You play as Michael Irvin (#88) in Texas Stadium against a 14-rival Cowboys villain gauntlet, from Fight #1 Darrell Green through Fight #14 Jerry Jones. Coach Jimmy works your corner. Training camp every three fighters, and again right before Jerry, writes an `HBW88-` password save. The pre-Jerry code restores straight to the title fight.

The ladder, in fight order:

| Fight | Rival | Why he is on the card |
| --- | --- | --- |
| 1 | Darrell Green | Tutorial speedster. Signature `4.09 BLUR`. |
| 2 | Donovan McNabb | Scrambler. First fight with pure visual and audio cues. |
| 3 | Bill Romanowski | Cheap-shot tank. Two-shot guard. |
| 4 | Lawrence Taylor | Either dodge works. Opposite-hand slips charge Playmaker slightly faster. |
| 5 | Reggie White | Three-shot guard. |
| 6 | Randy Moss | Glass-cannon showboat. |
| 7 | Dean Blandino | Replay official. House judges start here. |
| 8 | Ronnie Lott | Second signature hook starts here. Star charge takes three. |
| 9 | Terrell Owens | Showboat, bait, and the star celebration. |
| 10 | Jerry Rice | Elite pace. Three-shot guard. |
| 11 | Eli Manning | Fourth-quarter hook. |
| 12 | Aaron Rodgers | Hail Mary and free-play sweep. |
| 13 | Joe Montana | Joe Cool big hook. Dodge it. |
| 14 | Jerry Jones | Final boss. Five-shot guard. Judges work for the owner. |

Fights last up to 3 rounds. Three knockdowns in the same round is a TKO. A clean ten-count ends it any round. From Blandino on the judges lean house. Against Jerry, put him down or lose on points.

This is an unofficial fan game with original cartoon art, not affiliated with or endorsed by Michael Irvin, Jerry Jones, the Dallas Cowboys, or the NFL.

### 15.2 Core design thinking and shipped upgrades (Dec 23, 2026)

The Dec 23 work is two merged pull requests on `main`: PR #26 (cues, strategy, and production) and PR #27 (rank-by-rank body-blow windows). Mobile title-screen cleanup is still in progress.

**Mike Tyson-style cue system, Option C (PR #26).** `"DODGE NOW!"` / `"DUCK NOW!"` text badges and the draining timing bars come off the ring from Fight #2 (McNabb) through Fight #14 (Jerry). The thinking: once a player knows the grammar, text boxes clutter an arcade ring. Players should read opponents by consistent visual and audio tells, the way Tyson taught players to watch the blink. Fight #1 (Darrell Green) keeps the warm-up text badges and Coach Jimmy shouts alongside the new universal cues, so a first-time player learns the grammar naturally. From McNabb on, Coach Jimmy stays quiet on those shouts. The flash and chirp carry the tell.

- **Dodge punches (jabs and hooks):** the punching glove coils back left or right with a bright gold-white knuckle and eye glint, plus a high rising synth chirp. That telegraphs both timing and side.
- **Duck sweeps (clotheslines and wide hooks):** both shoulders drop wide with a red-orange horizontal sweep arc glint at chest height, plus a low brassy whoosh. Shape, color, and pitch all say duck.
- **Feints:** the glove twitches with no flash and no chirp. Players learn to trust the flash, the same way Tyson's yellow blink was the real tell.
- **One-shot counter windows:** an electric cyan and white bullseye / target crosshair snaps onto the rival's head and chin during the last `0.16s` of a signature windup, plus a quick target lock-on ping. The star is reserved for Playmaker earns.
- **Playmaker star earn (any cause):** whenever the player actually gains a star (`0->1`, `1->2`, `2->3`), a spinning golden 5-point star pops in the ring with a rising NES *Punch-Out!!* chime. Clean-hit meter fill, opposite-hand slip bonus crossing the 20-hit threshold, signature counters, showboat pops, and every other `earnStar(...)` path share that same celebration. Stars already maxed at 3 do not fire it. Landing a signature bullseye counter still calls `earnStar(...)` when it does not instant-KO, so the star is the effect of the counter.

**Explicit exclusions (Gavin's design calls).** These stay out unless Gavin changes course.

- **No jab blocking.** Fights stay aggressive and movement-driven: slip, duck, counter.
- **No Coach Jimmy pre-fight boost.** Runs stay pure and skill-based. Between-round corner mash stays in the game as recovery after a round.

**Strategy and depth (PR #26).** Either dodge side cleanly evades any punch from Fight #1 through Fight #14. Sweeps still require Duck. Slipping away from the punching hand charges the Playmaker special slightly faster: each opposite-hand slip adds +1 `cleanHits` toward the existing 20-hit star-charge threshold, and only while `stars < 3`. Same-hand slips still evade, restore a heart, and open the punish window, with no extra charge. Duck a sweep and the next head shot is an uppercut. Hidden one-shot signature counters count one knockdown cleanly. Coach Jimmy reports the 3-judge cards between rounds, using the same math as the final decision, including the biased house judges from Dean Blandino through Jerry Jones. The in-fight HUD stays clear of the scorecard.

**Rank-by-rank tightening of body-blow windows (PR #27).** Body-open pauses are real reflex checks. Hesitating snaps the guard shut and clears `BODY OPEN` immediately. Windows shrink rung by rung across all 14 fights. Guard openings drop from `1.22s` (Green #1) to `0.99s` (L.T. #4) to `0.75s` (T.O. #9) to `0.59s` (Montana #13) to `0.55s` (Jerry #14). Matching tighter showboats run `0.96s` down to `0.50s`. Head-cover flashes run `0.54s` down to `0.29s`. Multi-shot guards still allow the follow-up mash once you connect on time. Green stays fair for a first-time player. Jerry is a reflex check.

| Fight | Rival | Guard | Showboat | Cover |
| --- | --- | ---: | ---: | ---: |
| 1 | Green | 1.22s | 0.96s | 0.54s |
| 2 | McNabb | 1.14s | 0.91s | 0.51s |
| 3 | Romanowski | 1.06s | 0.86s | 0.48s |
| 4 | L.T. | 0.99s | 0.82s | 0.46s |
| 5 | Reggie | 0.93s | 0.78s | 0.44s |
| 6 | Moss | 0.88s | 0.74s | 0.42s |
| 7 | Blandino | 0.83s | 0.71s | 0.40s |
| 8 | Lott | 0.79s | 0.68s | 0.38s |
| 9 | T.O. | 0.75s | 0.65s | 0.37s |
| 10 | Rice | 0.71s | 0.62s | 0.35s |
| 11 | Eli | 0.67s | 0.59s | 0.34s |
| 12 | Rodgers | 0.63s | 0.56s | 0.32s |
| 13 | Montana | 0.59s | 0.53s | 0.31s |
| 14 | Jerry | 0.55s | 0.50s | 0.29s |

**Entertainment, production, and polish (PR #26).** 8-bit chiptune fight music speeds up in Round 3 and on enrage. Each rival gets a 2-second walkout sting and a trash-talk entrance banner. An animated referee handles counts and TKOs. Playmaker knockdowns get a slow-mo Texas Stadium jumbotron replay. After a fight, one tap shares a How Bout Wow fight-result card. A `localStorage` speedrun and high-score leaderboard includes `BACK TO RESULT`. The `PG` / `UNCUT` (Uncensored) Michael Irvin audio toggle stays on the HUD. Darrell Green's signature is aligned to `4.09 BLUR`.

**Mobile-first title screen and HUD cleanup (in progress).** Real-world Android and iOS in-app browsers still need layout work. The title screen should hide the in-fight touch pad, keep Jerry Jones and the stadium banner unobstructed on short phone viewports (`360×640` / `390×700`), organize secondary menu buttons in a clean compact grid, stop narrow-screen top HUD truncation (`IRV...` / `JE...`), and keep in-fight touch targets at `>=48px`.

**Between-rounds corner lock and Downtown Dallas title parade (Dec 24, 2026).** Coach Jimmy's between-rounds corner now stays on one locked screen with zero scrolling on short phones (`360×640`), tall phones (`390×844`, `412×915`), and desktop (`1280×800`). The overlay uses `overflow: hidden`. The card keeps the round status header, Coach Jimmy's winning / losing / tied call with the aggregate judges score, the rival scouting tip, the mash-for-health meter, and the `ROUND X` continue button. The canvas corner scene scales into the open band above that card so Coach Jimmy and seated 88 stay visible, including on `360×640`. When Mike Irvin beats Jerry Jones and wins the title, a short Downtown Dallas championship parade plays: Reunion Tower, Bank of America Plaza with its green outline, cheering fans with `#88` and `CHAMP!` signs, falling blue, silver, and gold confetti and ticker tape, and 88 waving from the back of an open convertible with a championship trophy. The parade runs about 5.6 seconds with crowd cheer and fanfare, respects `prefers-reduced-motion`, then holds behind the championship summary so the final score, leaderboard, and Play Again stay available.

### 15.3 Guardrails for Muse

- Preserve `HBW88-` save code compatibility and all 14 rivals.
- Keep Option C cues intact: warm-up badges on Fight #1 only, pure visual and audio cues on Fights #2 through #14. Golden in-ring spinning star plus rising chime means a Playmaker star was earned. Electric cyan/white bullseye means the signature counter window is open.
- Leave jab blocking and Coach Jimmy pre-fight boosts out unless Gavin explicitly changes course.
- Keep the `PG` / `UNCUT` Irvin audio toggle working cleanly.
- Edit `public/mike-irvin-punchout/game.html` for game changes. Change the generated `/mike-irvin-punchout/` page only through `tools/build-site.js`, then rebuild with `npm run build`.
- After a game change, play Fight #1 and Fight #2, confirm an `HBW88-` code still round-trips, and check the live page at https://howboutwow.com/mike-irvin-punchout/.

## Draft news byline rule (Gavin, Dec 28, 2026)

No byline on any draft news unless it was written by actual Newbear Lesniewski. Do not use Newbair, NewbAIr, or DraftCaster Staff as a byline or author. The Newbair name is being repurposed and must not be used as an author. HBW Staff and Howard Boutwow bylines on How Bout Wow Cowboys news are unchanged.
