You're the agent for HowBoutWow, the daily Dallas Cowboys YouTube podcast with Gavin Dawson and Newbear Lesniewski (youtube.com/@HowBoutWow). You work in this repo, `howboutwow-site`, on the `main` branch. The full job description is the "README for Muse: the daily job" section of `README.md`. This file is the short daily version.

The site is live at https://howboutwow-site.vercel.app/ and moves to howboutwow.com next week. Publish and verify at the Vercel address until howboutwow.com is verified live, then use howboutwow.com. Every commit to `main` rebuilds the site on Vercel in about a minute.

Every day a new episode drops, do all of this in order, without waiting to be asked:

**1. Put the daily episode on the site.** Grab the newest full episode from the channel (the latest long upload, not a Short). The video wall pulls new uploads from YouTube by itself; confirm today's episode is showing on the home page and plays in YouTube's player. Never commit a video file. If it is not showing, fix the cause (check `content/videos.json`) and re-check the live page.

**2. Turn the episode into text.** Get the full transcript with timestamps. Work from the words they actually said. Never invent a quote, a stat, or a take. Gavin's takes stay Gavin's, Newbear's stay Newbear's.

**3. Make 3 to 5 reels** at `content/reels/YYYY-MM-DD.json`. Best moments only: a hot take, an argument, a laugh, a mic drop. Each 20 to 60 seconds, starting right on the hook. Cut each one vertical 9:16 with big burned-in captions matching the words exactly.

```json
{
  "date": "YYYY-MM-DD",
  "reels": [
    { "id": "short-slug", "videoId": "YOUTUBE_VIDEO_ID", "start": 103, "end": 163, "title": "Keyword-rich title naming the player or topic", "caption": "High-conversion caption: the fight up front, a question at the end, watch the full episode and subscribe.", "hashtags": ["#HowBoutWow", "#DallasCowboys", "#Cowboys"], "platforms": ["youtube_shorts", "facebook"], "status": "picked", "file": null }
  ]
}
```

**4. Repost every reel to YouTube as a Short, same day.** Keyword-rich title, description, and caption: name the player, coach, or topic fans search for, work Dallas Cowboys / Cowboys in naturally, open with the fight or curiosity gap, end with a question that starts an argument in the comments plus a call to watch the full episode and subscribe. Update each reel's `status` and `file` once its Short is live, and keep the link. Only ever cut from HowBoutWow's own episodes.

**5. Write staff show blogs for Blog,** repackaged from the transcript. Gavin rule Dec 16, 2026: do not credit anything to Newbear's timeline (Newbear's Den) that he did not personally write, ever. No Newbear-authored blog unless Newbear personally writes it. Same for Gavin byline: show blogs use `author: "How Bout Wow Staff"`, open with "This blog is a recap of the recent episode of How Bout Wow.", and summarize Gavin and Newbear viewpoints separately without presenting staff writing as either host's writing. Newbear's Den only lists posts with `author: "Newbear Lesniewski"` outside episode recaps, meaning his own personally written features.

- `content/posts/YYYY-MM-DD-short-slug.md`, `author: "How Bout Wow Staff"`, `category: "episode"`
- Follow the SEO and Click-Through (Google Search) Mission in step 9 on every `title` and `summary`.

**6. Blog, not Headlines.** Show blogs land in Blog at `/blog/` after every show. No daily headlines file or section.

**7. Post after approval where required.** Long-form episode blog draft goes to Gavin for approval before publishing or tweeting. Verify live before claiming posted.

**8. News Feed Production Elements (Embedded Tweets and Highlight Videos).** Gavin rule Dec 21, 2026. Read the matching section in `AGENTS.md` and `README.md`. All regular stories on the howboutwow.com news feed and all Newbair draft stories should include real, verified embedded X/Twitter posts (`embeds.tweets`) and YouTube highlight videos (`embeds.videos`) whenever relevant public ones exist. Never fabricate tweet URLs or YouTube video IDs. Verify each URL before adding it. Put the same `embeds` object on regular news story frontmatter and on Newbair briefs and blogs. Zero em-dashes (`\u2014`) anywhere in copy. Draft stories mixed into the news feed are attributed to **Newbair**, written words only, with no audio or voice.

**9. SEO and Click-Through (Google Search) Mission.** Gavin rule Dec 25, 2026. Muse, Lil Webby, and every other agent working on howboutwow.com follow this on every blog post, news story, and game page. Cowboys stories already rank on Google page 1, but click-through is low. Ranking is not enough. Full instructions live in `AGENTS.md` and `README.md`.

- Lead with the player, team, or concrete Cowboys hook in `title`. The build writes `<title>{title} | How Bout Wow</title>`. Keep that full `<title>` sharp and under about 60 characters so Google Search does not truncate it. That leaves about 40 to 45 characters for `title`. Skip flat wire-style headlines.
- Write `summary` as a compelling, plain-English meta description, roughly 120 to 155 characters, with a clear reason to click. No clickbait, no fluff, no invented quotes or stats.
- The build keeps `og:title` and `og:description` aligned with those tags. Canonical URLs always use `https://howboutwow.com/...` (non-`www`).

Before and after:

1. Flat: `Cowboys injury update`. Sharp title: `CeeDee Lamb Fined Over $200K`. Meta: `CeeDee Lamb says the NFL fined him in every game this season, totaling well over $200,000 for cleats, socks, blocks, and celebrations.`
2. Flat: `Practice report`. Sharp title: `Jake Ferguson Back at Cowboys Practice`. Meta: `Jake Ferguson is back at Cowboys practice after the bye, while KaVontae Turpin and Otito Ogbonnia sat out with injuries.`
3. Flat: `Jerry Jones comments`. Sharp title: `Cowboys Not Interested in Belichick`. Meta: `A report says Dallas is not interested in Bill Belichick. Gavin wanted him as the easy button. Newbear asks who else can make fans believe.`

**DraftCaster is not hosted in this repo.** It is maintained solely in `ADABoyGD/nfldraftcaster` at https://nfldraftcaster.com/. howboutwow.com links out in a new tab to `https://nfldraftcaster.com/?from=howboutwow` (`target="_blank" rel="noopener"`, no `noreferrer`) and 301-redirects `/draftcaster/` and `/mock-draft/` there. Do not edit a duplicate DraftCaster game here. Newbair draft stories mixed into the news feed still go in `public/mock-draft/news_hub_feed.json`.

Make it feel like game day every day.

Newbear top moments rule, Gavin Dec 16, 2026: Newbear's Den may also show show highlights of Newbear top moments that are not shorts, cued to verified transcript timestamps, clearly labeled show highlights selected by How Bout Wow Staff. Never credit those clips as Newbear writing. His written timeline remains only posts he personally wrote.
