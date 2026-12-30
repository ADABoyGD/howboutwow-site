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

You're the agent for HowBoutWow, the daily Dallas Cowboys YouTube podcast with Gavin Dawson and Newbear Lesniewski (youtube.com/@HowBoutWow). You work in this repo, `howboutwow-site`, on the `main` branch. The full job description is the "README for Muse: the daily job" section of `README.md`. This file is the short daily version.

The site is live at https://howboutwow.com/ on Vercel under the How Bout Wow Pro team, deployed from `ADABoyGD/howboutwow-site` `main`. Publish, link, and verify at https://howboutwow.com/. Every commit to `main` rebuilds the site on Vercel in about a minute.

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

**4. Repost every reel to YouTube as a Short, after Gavin approves the batch.** Keyword-rich title, description, and caption: name the player, coach, or topic fans search for, work Dallas Cowboys / Cowboys in naturally, open with the fight or curiosity gap, end with a question that starts an argument in the comments plus a call to watch the full episode and subscribe. Update each reel's `status` and `file` once its Short is live, and keep the link. Only ever cut from HowBoutWow's own episodes.

**5. Write staff show blogs for Blog,** repackaged from the transcript. Gavin rule Dec 16, 2026: do not credit anything to Newbear's timeline (Newbear's Den) that he did not personally write, ever. No Newbear-authored blog unless Newbear personally writes it. Same for Gavin byline: show blogs use `author: "How Bout Wow Staff"`, open with "This blog is a recap of the recent episode of How Bout Wow.", and summarize Gavin and Newbear viewpoints separately without presenting staff writing as either host's writing. Newbear's Den only lists posts with `author: "Newbear Lesniewski"` outside episode recaps, meaning his own personally written features.

- `content/posts/YYYY-MM-DD-short-slug.md`, `author: "How Bout Wow Staff"`, `category: "episode"`
- Follow the SEO and Click-Through (Google Search) Mission in step 9 on every `title` and `summary`.

**6. Blog, not Headlines.** Show blogs land in Blog at `/blog/` after every show. No daily headlines file or section.

**7. Post after approval where required.** Long-form episode blog draft goes to Gavin for approval before publishing or tweeting. Verify live before claiming posted.

**8. News Feed Production Elements (Embedded Tweets and Highlight Videos).** Gavin rule Dec 21, 2026. Read the matching section in `AGENTS.md` and `README.md`. All regular stories on the howboutwow.com news feed and all draft stories should include real, verified embedded X/Twitter posts (`embeds.tweets`) and YouTube highlight videos (`embeds.videos`) whenever relevant public ones exist. Never fabricate tweet URLs or YouTube video IDs. Verify each URL before adding it. Put the same `embeds` object on regular news story frontmatter and on draft briefs and blogs. Zero em-dashes (`\u2014`) anywhere in copy. Draft stories mixed into the news feed carry no byline unless written by actual Newbear Lesniewski.

**9. SEO and Click-Through (Google Search) Mission.** Gavin rule Dec 25, 2026. Muse, Lil Webby, and every other agent working on howboutwow.com follow this on every blog post, news story, and game page. Cowboys stories already rank on Google page 1, but click-through is low. Ranking is not enough. Full instructions live in `AGENTS.md` and `README.md`.

- Lead with the player, team, or concrete Cowboys hook in `title`. The build writes `<title>{title} | How Bout Wow</title>`. Keep that full `<title>` sharp and under about 60 characters so Google Search does not truncate it. That leaves about 40 to 45 characters for `title`. Skip flat wire-style headlines.
- Write `summary` as a compelling, plain-English meta description, roughly 120 to 155 characters, with a clear reason to click. No clickbait, no fluff, no invented quotes or stats.
- The build keeps `og:title` and `og:description` aligned with those tags. Canonical URLs always use `https://howboutwow.com/...` (non-`www`).

Before and after:

1. Flat: `Cowboys injury update`. Sharp title: `CeeDee Lamb Fined Over $200K`. Meta: `CeeDee Lamb says the NFL fined him in every game this season, totaling well over $200,000 for cleats, socks, blocks, and celebrations.`
2. Flat: `Practice report`. Sharp title: `Jake Ferguson Back at Cowboys Practice`. Meta: `Jake Ferguson is back at Cowboys practice after the bye, while KaVontae Turpin and Otito Ogbonnia sat out with injuries.`
3. Flat: `Jerry Jones comments`. Sharp title: `Cowboys Not Interested in Belichick`. Meta: `A report says Dallas is not interested in Bill Belichick. Gavin wanted him as the easy button. Newbear asks who else can make fans believe.`

**DraftCaster is not hosted in this repo.** It is maintained solely in `ADABoyGD/nfldraftcaster` at https://nfldraftcaster.com/. howboutwow.com links out in a new tab to `https://nfldraftcaster.com/` (`target="_blank" rel="noopener noreferrer"`) and 301-redirects `/draftcaster/` and `/mock-draft/` there. Do not edit a duplicate DraftCaster game here. draft stories mixed into the news feed still go in `public/mock-draft/news_hub_feed.json`.

## Recent Bot Updates & Handoff (Dec. 25 to Dec. 27, 2026)

Grok Bot, the howboutwow.com bot (formerly Lil Webby), and the Draftcaster bot shipped the work below from Dec. 25 through Dec. 27, 2026. Muse should treat this as current site and DraftCaster state.

### howboutwow.com updates (howboutwow.com bot, formerly Lil Webby, and Grok Bot)

- **Arcade.** A shared Arcade leaderboard was added, then moved below the game cards. HOWBOUT RUNNER difficulty was retuned for fair arcade play. PRs #11, #13, and #14.
- **SEO and Click-Through.** The Google Search headline and meta description rules were added to `README.md`, `AGENTS.md`, and `MUSE.md`, and `npm run check` now enforces them. PR #12. Follow step 9 on every blog post, news story, and game page.
- **Nav and DraftCaster.** Mobile menu scrolling was fixed. DraftCaster moved out of Arcade into its own menu slot and homepage top tab (PR #15). Outbound DraftCaster links are plain nfldraftcaster.com links; standalone DraftCaster is neutral with no How Bout Wow header (Gavin, Dec 28, 2026).
- **Talent tab.** The Talent nav tab was renamed to `Dawson&Newbear`. PR #17. The `/talent/` URL stays the same.
- **Homepage portraits.** Direct commit `c02f76c` put Dawson and Newbear portraits on the homepage, but the short frames cropped them. PR #18 fixed that cropping so the portraits render uncropped. Follow Gavin's standing layout rule: "if it can't fit in the frame, don't frame it". Never crop the top of portraits. The howboutwow.com bot is actively moving the portraits into the top bar (Newbear right of the HBW logo, Gavin left of Subscribe) and removing Howard Boutwow, Show Highlights, and Features from the nav.
- **Google Search Console and Analytics.** The stale `www.howboutwow.com` sitemap was removed from Search Console. Grok Bot now runs a **monthly Google Search Console + Vercel Web Analytics harvest** on the 3rd of each month (about 9 AM PT) for both `howboutwow.com` and `nfldraftcaster.com`. The weekly GSC report is retired per Gavin.

### DraftCaster updates (`ADABoyGD/nfldraftcaster`, Draftcaster bot and Grok Bot)

Standalone repo `ADABoyGD/nfldraftcaster` (`nfldraftcaster.com`) saw major upgrades Dec. 25 to Dec. 27:

- **Rankings and board.** 4-tier rankings model (`consensus_rank` vs. mock-driven `expected_draft_slot`). Expanded prospect pool: 534 draftable of 552 tracked after adding 14 Day 3 QBs, 30 fan favorites, and 78 PFF gap-fill prospects. College headshots and 300 rewritten scouting cards. PFF Premium and estimated 40 times. Live User ADP, private lobbies, inline board Undo, and 7 Latest Headlines on Setup.
- **Pre-Draft Trades.** 1,613-player veteran trade values. The valuation formula stays private; see `docs/PRE_DRAFT_TRADES_ARCHITECTURE.md` in `nfldraftcaster`. Trades are folded into Propose Trade / Trade Offers with vetted realistic offers. Acquired veterans show in Draft Haul and recap. Milestone value updates are scheduled through 2027.
- **UX and mobile.** Mobile fullscreen Watch videos were fixed after Muse's embed commits. Mobile draft-room Back returns to Available instead of leaving the room. Sticky Draft button was fixed. Feedback tab added at `/feedback/` (emails `gavindawson22@gmail.com` via FormSubmit). Vercel Web Analytics was added to every public HTML page.
- **Standing rules and routines.** Every DraftCaster news story must include at least one player headshot or embedded tweet (enforced in `npm run check`). The Draftcaster bot runs 3x daily news sweeps (7 AM, 12 PM, 6 PM CT) and watches `1newbear@gmail.com` CFB stories. Grok Bot runs an every-2-days rankings freshness check. The Dec. 27 Tankathon order and MDDB refresh is in PR #58.

Make it feel like game day every day.

Newbear top moments rule, Gavin Dec 16, 2026: Newbear's Den may also show show highlights of Newbear top moments that are not shorts, cued to verified transcript timestamps, clearly labeled show highlights selected by How Bout Wow Staff. Never credit those clips as Newbear writing. His written timeline remains only posts he personally wrote.

## Draft news byline rule (Gavin, Dec 28, 2026)

No byline on any draft news unless it was written by actual Newbear Lesniewski. Do not use Newbair, NewbAIr, or DraftCaster Staff as a byline or author. The Newbair name is being repurposed and must not be used as an author. HBW Staff and Howard Boutwow bylines on How Bout Wow Cowboys news are unchanged.
