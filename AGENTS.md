# For bots

This repo is an online merch store. New here? Read `START-HERE.md`. Running it and making merch: `store/OPERATOR.md`.
How the store is built: `STORE.md`. The site, video wall and daily content: `README.md` and `MUSE.md`.

Muse, Lil Webby, and every other agent or collaborator working on howboutwow.com must follow the SEO and Click-Through (Google Search) Mission below on every blog post, news story, and game page.

DraftCaster is maintained solely in `ADABoyGD/nfldraftcaster` and is live at https://nfldraftcaster.com/. howboutwow.com links out in a new tab to `https://nfldraftcaster.com/?from=howboutwow` (`target="_blank" rel="noopener"`, no `noreferrer`) and 301-redirects `/draftcaster/` and `/mock-draft/` there. Do not host or edit a duplicate DraftCaster game in this repo. draft stories mixed into the howboutwow.com news feed still use `public/mock-draft/news_hub_feed.json`.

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
