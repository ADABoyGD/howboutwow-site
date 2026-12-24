# For bots

This repo is an online merch store. New here? Read `START-HERE.md`. Running it and making merch: `store/OPERATOR.md`.
How the store is built: `STORE.md`. The site, video wall and daily content: `README.md` and `MUSE.md`.

DraftCaster is maintained solely in `ADABoyGD/nfldraftcaster` and is live at https://nfldraftcaster.com/. howboutwow.com links out in a new tab and 301-redirects `/draftcaster/` and `/mock-draft/` there. Do not host or edit a duplicate DraftCaster game in this repo. Newbair draft stories mixed into the howboutwow.com news feed still use `public/mock-draft/news_hub_feed.json`.

## News Feed Production Elements (Embedded Tweets and Highlight Videos)

Gavin Dawson standing rule, Dec 21, 2026. Muse and every other agent or contributor working in this repo must follow it.

All regular stories on the howboutwow.com news feed and all Newbair draft stories should include real, verified embedded X/Twitter posts (`embeds.tweets`) and YouTube highlight videos (`embeds.videos`) as production elements whenever relevant public ones exist.

Never fabricate tweet URLs or YouTube video IDs. Verify each URL live before adding it (HTTP 200, official oEmbed, or the original post page). If a relevant public tweet or highlight video cannot be verified, leave that array empty.

Zero em-dashes (`\u2014`) anywhere in copy, bylines, comments, commit messages, or docs.

All draft stories mixed into the news feed are attributed to **Newbair**. Newbair is written words only. No audio, no TTS, and no voice player.

### Exact JSON schema

Use this same `embeds` object on regular news stories and on Newbair `briefs[]` and `blogs[]` in `public/mock-draft/news_hub_feed.json`.

Regular news stories put the object on one frontmatter line in `content/posts/YYYY-MM-DD-slug.md`:

```json
embeds: {"tweets":[{"url":"https://x.com/HANDLE/status/POST_ID","author":"@HANDLE","caption":"Short written caption for the verified post."}],"videos":[{"youtube_id":"YOUTUBE_ID","title":"Highlight video title","channel":"Channel name"}]}
```

Newbair draft stories use the same object on each brief or blog:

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
