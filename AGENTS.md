# For bots

## Gavin standing rules (Dec 27-28, 2026, supersede older instructions)

- Story preview images (Gavin Dec 29, 2026): every story gets a subject preview, never logo-only. Set frontmatter og_image to a relevant rights-safe subject image (verified source/video thumbnail or generated editorial art, no fake faces, no team/other logos or trademarks). Generate with `python3 tools/make-story-preview.py <slug> "<title>" <category>` (writes public/img/previews/<slug>.png.b64, build decodes it), then og_image: "/img/previews/<slug>.png". Fallback order in build: og_image, episode/embed video thumbnail, subject initials on cards, brand logo only as last resort for social.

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


This repo is an online merch store. New here? Read `START-HERE.md`. Running it and making merch: `store/OPERATOR.md`.
How the store is built: `STORE.md`. The site, video wall and daily content: `README.md` and `MUSE.md`.

Muse, Lil Webby, and every other agent or collaborator working on howboutwow.com must follow the SEO and Click-Through (Google Search) Mission below on every blog post, news story, and game page.

DraftCaster is maintained solely in `ADABoyGD/nfldraftcaster` and is live at https://nfldraftcaster.com/. howboutwow.com links out in a new tab to `https://nfldraftcaster.com/` (`target="_blank" rel="noopener noreferrer"`) and 301-redirects `/draftcaster/` and `/mock-draft/` there. Do not host or edit a duplicate DraftCaster game in this repo. draft stories mixed into the howboutwow.com news feed still use `public/mock-draft/news_hub_feed.json`.

## SEO and Click-Through (Google Search) Mission

Gavin Dawson standing rule, Dec 25, 2026. Muse, Lil Webby, and every other agent or contributor working in this repo must follow it.

howboutwow.com Cowboys stories already rank on Google page 1 (average position about 7.0, several posts at positions 3 to 6), but click-through is low (about 1.1%). Ranking is not enough. Every headline, `<title>` tag, and `<meta name="description">` must give a Cowboys fan a clear reason to click.

The build turns frontmatter into the live tags:

- `title` in `content/posts/*.md` becomes the on-page headline and the `<title>` tag as `{title} | How Bout Wow`
- `summary` becomes `<meta name="description">`, `og:description`, and `twitter:description`
- `tools/build-site.js` writes matching `og:title` from the same `<title>`
- Canonical URLs always use `https://howboutwow.com/...` with no `www`

### Title tags

- Lead with the player, team, or concrete Cowboys hook. Name Dak Prescott, CeeDee Lamb, Jerry Jones, the Cowboys, or the actual news.
- Keep the full `<title>` sharp and under about 60 characters so Google Search does not truncate it. That leaves about 40 to 45 characters for the frontmatter `title` before ` | How Bout Wow`.
- Write a sharp, clickable headline. Skip flat wire-style lines such as "Cowboys injury update" or "Practice report".
- Put the same hook in the on-page `h1`. The frontmatter `title` is both.

### Meta descriptions

- Write a compelling, plain-English `<meta name="description">` for every blog post, news story, and game page.
- Aim for roughly 120 to 155 characters.
- Give a clear reason to click: who, what happened, and why a Cowboys fan should open the story.
- No clickbait, no fluff, no invented quotes or stats. Zero em-dashes.

### Open Graph and canonicals

- Keep `og:title` aligned with `<title>` and `og:description` aligned with the meta description.
- Canonical URLs always use `https://howboutwow.com/...` (non-`www`). Never publish `https://www.howboutwow.com/...` as the canonical.

### Before and after

1. Flat: `Cowboys injury update`
   Sharp title: `CeeDee Lamb Fined Over $200K` (full `<title>`: `CeeDee Lamb Fined Over $200K | How Bout Wow`)
   Meta: `CeeDee Lamb says the NFL fined him in every game this season, totaling well over $200,000 for cleats, socks, blocks, and celebrations.`

2. Flat: `Practice report`
   Sharp title: `Jake Ferguson Back at Cowboys Practice` (full `<title>`: `Jake Ferguson Back at Cowboys Practice | How Bout Wow`)
   Meta: `Jake Ferguson is back at Cowboys practice after the bye, while KaVontae Turpin and Otito Ogbonnia sat out with injuries.`

3. Flat: `Jerry Jones comments`
   Sharp title: `Cowboys Not Interested in Belichick` (full `<title>`: `Cowboys Not Interested in Belichick | How Bout Wow`)
   Meta: `A report says Dallas is not interested in Bill Belichick. Gavin wanted him as the easy button. Newbear asks who else can make fans believe.`

`npm run check` fails if a built page is missing a `<title>` or meta description, and fails if a published post is missing `title` or `summary`. Length notes print as warnings so older posts do not break the check. New posts still follow the lengths above.

## News Feed Production Elements (Embedded Tweets and Highlight Videos)

Gavin Dawson standing rule, Dec 21, 2026. Muse and every other agent or contributor working in this repo must follow it.

All regular stories on the howboutwow.com news feed and all draft stories should include real, verified embedded X/Twitter posts (`embeds.tweets`) and YouTube highlight videos (`embeds.videos`) as production elements whenever relevant public ones exist.

Never fabricate tweet URLs or YouTube video IDs. Verify each URL live before adding it (HTTP 200, official oEmbed, or the original post page). If a relevant public tweet or highlight video cannot be verified, leave that array empty.

Zero em-dashes (`\u2014`) anywhere in copy, bylines, comments, commit messages, or docs.

Draft stories mixed into the news feed carry no byline unless written by actual Newbear Lesniewski.

### Exact JSON schema

Use this same `embeds` object on regular news stories and on Draft `briefs[]` and `blogs[]` in `public/mock-draft/news_hub_feed.json`.

Regular news stories put the object on one frontmatter line in `content/posts/YYYY-MM-DD-slug.md`:

```json
embeds: {"tweets":[{"url":"https://x.com/HANDLE/status/POST_ID","author":"@HANDLE","caption":"Short written caption for the verified post."}],"videos":[{"youtube_id":"YOUTUBE_ID","title":"Highlight video title","channel":"Channel name"}]}
```

draft stories use the same object on each brief or blog:

```json
"embeds": {
  "tweets": [
    { "url": "https://x.com/HANDLE/status/POST_ID", "author": "@HANDLE", "caption": "Short written caption for the verified post." }
  ],
  "videos": [
    { "youtube_id": "YOUTUBE_ID", "title": "Highlight video title", "channel": "Channel name" }
  ]
}
```

A full YouTube URL is also accepted and parsed to the video ID. The shared renderer is `public/js/embeds.js`. Tweets render as dark-theme `twitter-tweet` blockquotes. Videos render as a responsive 16:9 click-to-play card that loads `https://www.youtube-nocookie.com/embed/<id>` after the tap.

If no relevant verified tweet or highlight exists, still include the empty arrays:

```json
"embeds": { "tweets": [], "videos": [] }
```

## Draft news byline rule (Gavin, Dec 28, 2026)

No byline on any draft news unless it was written by actual Newbear Lesniewski. Do not use Newbair, NewbAIr, or DraftCaster Staff as a byline or author. The Newbair name is being repurposed and must not be used as an author. HBW Staff and Howard Boutwow bylines on How Bout Wow Cowboys news are unchanged.
