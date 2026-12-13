# How Bout Wow brand canon

Owned by the merch bot. One fact per line, each with its source. Anything without a source goes under Open questions,
never in canon. Last verified: 2026-12-13 (repo `main` and https://howboutwow-site.vercel.app).

## Names
- Show name: **How Bout Wow**, also written HOW BOUT WOW / HowBoutWow. [content/site.json `name`; site header in tools/build-site.js]
- Tagline: "Dallas Cowboys talk with Dawson & Newbear. Every day." Text only; never put team names on product. [content/site.json `tagline`]
- Logo badge text: "HOWBOUTWOW PODCAST" with a football, a microphone and a cowboy hat above the banner. [logo file in content/site.json `logo`]
- Domain: howboutwow.com (moving from Wix next week); today the site runs at howboutwow-site.vercel.app. [content/site.json `url`]
- Hosts: Gavin Dawson and Newbear Lesniewski; crew Brandon Wayman (editor/animator). Names and faces are **not** for product without each person's yes. [content/site.json `hosts`; https://howboutwow-site.vercel.app/talent/]
- "GBAG Nation" / "GBag Nation" is Gavin's radio show on 105.3 The Fan ("I'm Gavin Dawson from 105.3 The Fan's GBag Nation"). It is likely station-owned: **on hold for product** until Gavin confirms who owns it. [content/posts/the-cowboys-secret-x-factor-in-2025-when-new-coaches-bring-the-missing-link.md; content/site.json host bio; GAVIN-MERCH.md]

## Signature lines (exact text)
- "Their era was an aura." / "We're here to talk about how they get it back." [content/site.json `about`; https://howboutwow-site.vercel.app/about/]
- "Bring the wow": from the post title "WILL THE 2025 COWBOYS BRING THE WOW?" and the existing store placeholder. One source only, so confirm with Gavin. [content/posts/will-the-2025-cowboys-bring-the-wow.md; store/catalog.json before 2026-12-13]
- Store copy: "Cowboys talk hits different. So does the gear." and "Game day gear for the HowBoutWow crew." [store/config.json]
- "HowBout82-0" / "82-0 Leaderboard" is a site page ("Top 10 coming soon"). Meaning not stated on the site, so not merch yet. [tools/build-site.js]

## Look
- Palette: night #050c18, navy #0a1a33, navy2 #102a52, steel #8ea3bf, silver #d9e2ee, ink #f4f7fb, muted #9fb0c8, blue #3b82f6, LED yellow #ffd34d, line #1d2d47. [public/css/site.css `:root`]
- Fonts: Oswald (display, upper case) and Inter (body), both Google Fonts under the SIL Open Font License. [public/css/site.css; tools/build-site.js]
- Wordmark: "HOW BOUT" in ink/white with "WOW" in blue #3b82f6. [tools/build-site.js header `HOW BOUT <em>WOW</em>`; .brand em in public/css/site.css]
- Visual theme: a night game under the lights: navy sky, light beams, jumbotron, LED ribbon board, crowd. "Original art only, no team marks." [public/css/site.css header comment]

## Voice
- Loud, funny, opinionated, fans first; Gavin's takes are Gavin's, Newbear's are Newbear's. [MUSE.md; README.md] Merch copy reads the way Gavin talks on air. [GAVIN-MERCH.md]

## Never print
- The star in the podcast logo: it reads as the Dallas Cowboys star. Merch uses a star-free copy (store/art/hbw-badge-sticker.png). [logo file; GAVIN-MERCH.md hard rule]
- Team names, team fonts, the NFL shield, player names, numbers or faces, league or network logos. [GAVIN-MERCH.md]
- Sponsor marks (USA Energy Partners). [content/site.json `sponsor`]
- Host or crew names and faces without that person's yes.
- Radio station or show marks (105.3 The Fan, GBAG Nation) until Gavin confirms ownership.

## Open questions for Gavin
1. Who owns the How Bout Wow name and logo, and does Newbear sign off on product with it?
2. Is the star-free badge OK for merch? Can you send the logo at print size (the site file is 1024 px)?
3. Is GBAG Nation yours to put on product, or 105.3 The Fan's? (A GBAG Nation tee is drawn and on hold: store/art/on-hold/.)
4. Are "Their era was an aura" and "Bring the wow" good shirt lines? Which other on-air lines do fans repeat?
5. What does "HowBout82-0" mean, and should it be a shirt?
6. Any mascot or person who should model the merch?
