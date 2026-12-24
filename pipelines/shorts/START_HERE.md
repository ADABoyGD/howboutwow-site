# How Bout Wow Shorts Data Pack: START HERE

Audience: a bot that will take over cutting, editing, QA-ing and posting How Bout Wow (HBW) shorts for Gavin Dawson, exactly the way the Save-Oh bot does it.
This file is the master playbook. Read it fully before touching an episode. Every rule below came from Gavin's direct feedback (Nov 30 to Dec 11, 2026) or from a failure that was fixed.

Style rules for everything you write for Gavin (docs, captions, titles, descriptions, messages): NO em dashes, NO emojis. Gavin thinks both read like AI copy. Use plain, direct sentences.

Contents of this pack (full list in MANIFEST.txt):
- START_HERE.md: this playbook.
- automation/DAILY_ROUTINE_PROMPT.md: how to schedule the daily 11:00 AM CT check, the ready-to-paste prompt, and the one-time follow-up routine prompt.
- scripts/: working build, QA and analysis scripts (Dec 11 versions with the TikTok cover fix) plus scripts/README.md.
- assets/: logo, background, frame templates, fonts, face model.
- examples/: real recent outputs (captions, notes, clip specs, QA results, contact sheet).
- state/processed.json: episodes already handled. Never re-clip those.

What is NOT in the pack (by design): video files, downloaded episodes, wav files, and any credentials. You must have your own access to Buffer, Meta Business Suite and YouTube Studio (see section 12).

---------------------------------------------------------------------

## 1. Mission and defaults

- Show: How Bout Wow, a Dallas Cowboys show. Hosts: Gavin Dawson ("GD") and co-host Newbear. Sponsor: USA Energy Partners.
- For each new full-length HBW YouTube episode, cut 4 vertical shorts (or whatever count Gavin asks for, for example 2 on Dec 11).
- Split about 50/50 by lead host: 2 led by Gavin, 2 led by Newbear (with 4 shorts). With an odd or reduced count, stay as close to even as possible.
- Each short: 40 to 60 seconds total, ending with a 5 to 7 second clip of Gavin's own live USA Energy Partners read from that same episode.
- Nothing is a draft idea until it passes every QA gate in section 10.
- Work only from the actual episode VIDEO, never audio only.

Checklist before you start an episode:
- [ ] The video ID is not already in state/processed.json.
- [ ] It is a full-length episode (about 25 to 40 minutes), not a Short, live stream in progress, or premiere.
- [ ] You have read sections 5, 6, 7 and 10.

## 2. Source and transcription

1. Find the newest full episode on the HBW channel (@HowBoutWow, channel ID UClCkTxJP02PT3p3k-u56Lkw): check both the /videos tab and the /streams tab, for example
   yt-dlp --flat-playlist --playlist-end 3 --print "%(id)s|%(title)s|%(live_status)s|%(duration)s" https://www.youtube.com/@HowBoutWow/videos
   and the same with /streams. Compare IDs against state/processed.json.
2. Make a working folder named /workspace/shorts_<YYYYMMDD>/ (use the episode date or the day you work). Finals go in /workspace/shorts_<YYYYMMDD>/final/. NEVER name any folder out, build or dist: those folders are wiped when the computer refreshes (this already cost Gavin the Nov 30 finals). scripts/setup_episode.sh does this for you.
3. Download the actual video with yt-dlp, up to 1080p, mp4 plus m4a audio:
   yt-dlp -f "bv*[height<=1080][ext=mp4]+ba[ext=m4a]/b" -o episode.mp4 "https://youtu.be/<ID>"
   If yt-dlp warns about a JavaScript runtime or missing formats, add --js-runtimes node --remote-components ejs:github or update yt-dlp. Never fall back to audio only.
4. Extract audio for analysis: ffmpeg -y -i episode.mp4 -ac 1 -ar 16000 ep16k.wav and ffmpeg -y -i episode.mp4 -ac 1 -ar 48000 ep48k.wav.
5. Transcribe with faster-whisper (small.en, word_timestamps=True). Use two kinds of passes and merge them:
   - tx.py: overlapping 8 second windows stepped every 6 seconds (keeps only words centered in each window). Split the episode into 3 ranges with about 10 seconds of overlap and run them in parallel: python3 tx.py A B a, then b, then c. Writes tr_a.json, tr_b.json, tr_c.json.
   - txfull.py: whole-range pass with VAD chunking. python3 txfull.py A B a (two ranges). Writes trf_a.json, trf_b.json.
   - Whisper sometimes silently drops whole chunks. If any stretch of the transcript looks empty or thin, RERUN that range with overlapping chunks until the words are there. union.py takes, for every 5 second block, whichever pass has more words (and drops hallucinated loops). Edit the 1940 in union.py to the episode length in seconds.
6. KEEP the transcript in the episode folder: transcript.txt (timestamped, speaker-tagged [N]/[G]/[?]) and transcript_words.json. Other routines (for example the Reddit routine) read /workspace/shorts_<date>/transcript.txt, so do not delete or move it.
7. Mark stretches to avoid: screen shares and pre-produced ads (layout.py lists non-standard layout stretches; note them in NOTES.md). Example Dec 11: 0:52 to 1:50 screen share, 17:22 to 19:02 pre-produced USA Energy Partners ad. A pre-produced ad is NOT Gavin's live read and must not be used as the sponsor clip.

## 3. Step by step pipeline

All commands run from the episode folder. Detail on each script is in scripts/README.md.

1. bash <pack>/scripts/setup_episode.sh <YYYYMMDD> <VIDEO_ID>: creates the folder, downloads video, makes wavs, copies scripts and brand files, patches paths.
2. Layout and crop check: python3 layout.py (non-standard stretches), then look at stills (ffmpeg -ss 600 -i episode.mp4 -frames:v 1 f.jpg) and croptest.sh. Confirm which host is on which side and re-measure the crop boxes (see section 8).
3. Speaker tracking: python3 lips.py 0 H lips_a.json and python3 lips.py H END lips_b.json (two halves in parallel), merge into lips_full.json (command in scripts/README.md), then python3 spk.py (writes act.npy). who(a,b) then answers N, G or ?.
4. Transcripts (section 2 step 5), then python3 roughs.py and python3 union.py to make transcript.txt and rough_u.txt with speaker tags.
5. Pick moments (section 5). Per candidate, run the audio gate: python3 gate4.py TAG=START-END (section 10). Replace bad takes.
6. Write the clip spec: pieces as [src_start, src_end, layout] plus the exact cleaned caption text for each piece. examples/dec11_two_shorts/ shows mkspec.py output; scripts/mkspec.py is the Dec 11 spec writer, mkclips.py is the earlier variant that reads clips_spec.json and sponsor_spec.json. Output is clips.json.
7. Snap piece edges to quiet 5 ms frames with snap.py, and confirm first and last words of every piece with verify.py small.en START-END.
8. Build: python3 build.py clips.json [clip numbers]. It renders final/short<n>_<slug>.mp4, runs cover_check.py on each one, and writes work/meta<n>.json.
9. QA every final (section 10): python3 qa.py final/shortN_slug.mp4 work/metaN.json qN, python3 cover_check.py final/*.mp4 --scan, per-turn speaker table (spktable.py), and look at stills.
10. Write final/CAPTIONS.md and final/NOTES.md (section 11 and the examples). Make stills and a contact sheet.
11. Update state/processed.json (section 14).
12. Hand to Gavin for approval, then post (section 12).

## 4. Output files per episode
- final/short<n>_<host>_<slug>.mp4 (for example short1_gavin_kellen_moore_for_dak.mp4)
- final/CAPTIONS.md: title plus caption per short
- final/NOTES.md: episode URL and length, layout and crop notes, sponsor read timestamps and exact words, per-short source ranges, what was cut, QA numbers
- final/stills/ (frame 0 plus a mid-frame of every piece) and contact_sheet.jpg
- transcript.txt and transcript_words.json in the episode folder

## 5. Editorial and tight-editing rules

Length
- 40 to 60 seconds TOTAL per short, including the sponsor read. Typical: content 40 to 50 s plus 5 to 7 s read (Dec 11 results: 47.65 s and 54.24 s).

Hook
- A strong, standalone, debatable hot take lands at second 0. It must make sense with no setup. One clear quotable claim, plus the other host's reaction if it is good.
- No "uh", "um", breath, throat-clearing, setup, dancing around, or dead air at the start or anywhere. Gavin once flagged a 1+ second "um" opening, so every in-point is trimmed to land ON the first real word. Check the first 3 seconds of every short by ear and by frame.
- The on-screen hook text (2 lines, all caps, about 22 characters or less per line, written in clip spec as "LINE ONE|LINE TWO") is the strongest line of the clip rewritten as a short claim or question. Example: "BRING BACK|KELLEN MOORE?" and "NOBODY WANTS|BELICHICK?".

Tight editing
- Cut stammers, restarts, repeated words ("I I", "He He", "so, so"), fillers ("you know", "like", "I mean" when it is filler), tangents and pauses. Keep the original word order and meaning. Do not invent words.
- Hard cuts only, with 20 ms audio declick fades at piece edges (no crossfades, no long fades). Silence at each junction should be about 0.17 s or less.
- Snap cut points to quiet 5 ms frames. Never clip the first or last syllable of a piece (past failures: a clipped "sad", a clipped "all", a stray leading "point", a leading "So").
- Pick moments where the speaker's audio is clean (section 10, audio gate).
- Language: if a clip has a bleepable word, decide to cut around it or flag it to Gavin. Do not post unreviewed profanity.
- Audio timing: sync to the video's own audio track (the YouTube audio ran about 0.036 s off the MP3 in the first test).

## 6. Hard on-screen speaker rule and layouts

THE RULE: the host who is talking must ALWAYS be on screen. Never show Gavin alone while Newbear talks, or the reverse. Never leave a frame with only the non-speaking host visible.

How to identify who is who (do it again EVERY episode):
- Use face, mouth motion and voice together. lips.py measures mouth opening per panel; spk.py turns it into speaker labels. Check a few stills by eye.
- Do NOT trust StreamYard nameplates or audio-only identification. Hosts can switch sides between episodes. How Bout Wow so far: Newbear left, Gavin right (Dec 2, 8, 10, 11). The Noll Road show is the opposite, so never copy its numbers.
- Gavin has sat at different horizontal positions (Dec 10 crop x=1212, Dec 11 crop x=1278). Re-measure every episode with croptest.sh and a test render.

Layouts (layout codes used in clip specs):
- nb = Newbear single full frame, gd = Gavin single full frame. Use for monologues; cut cleanly to whoever speaks next.
- snb = stacked, Newbear on top highlighted and Gavin dimmed below; sgd = stacked, Gavin on top and Newbear dimmed below. Use for back and forth, or when the other host has a good reaction. The speaker is always the highlighted top panel.
- Quick reaction cutaways only when the speaker is not mid-point. A reaction is a quick cutaway or the vertical stack of both hosts.
- Mix single and stacked layouts inside a short so it is not static.

## 7. USA Energy Partners sponsor read rules

- Every short ends with a tight 5 to 7 second piece of GAVIN's OWN live USA Energy Partners read from the SAME episode (often near the 9-minute mark, sometimes the opening, as on Dec 11 at 0:38 to 0:48). Find it by searching the transcript for "USA Energy", "sponsor", "brought to you", "Chris", "power bill".
- It must include the contact info Gavin actually said on that show (website or email). Example Dec 11: "Brought to you by USA Energy Partners. Email Chris at USAEnergyPartners.com." (two pieces, 6.13 s total). Example Dec 10: "Let USA Energy Partners wow you on your power bill. Email Chris at USAEnergyPartners.com." (6.9 s).
- Use his words. If he says something different in a new episode, use what he said. NEVER invent, add or "fix" a URL or email. No unverified URL on screen, in captions, or in the footer. The only site shown by the template is howboutwow.com (verified).
- Stop BEFORE any line that promises savings or makes quote or cost claims ("free no-obligation quote", "save you money"). On Dec 11 the middle line "for a free no-obligation quote on your commercial electricity needs" was skipped, which also brought the read to 6.13 s. The read may be built from two pieces if needed.
- Do not use the pre-produced USA Energy Partners ad or a closing "thanks to our sponsor" line with no contact info.
- Hard cut from the LAST CONTENT WORD straight into the sponsor read, on word boundaries: zero lag, measured gap under 0.15 s, no fade, no music, no dead air. (Gavin once asked to tighten a 0.3 s gap.) Dec 11 measured 0.095 s and 0.015 s.
- Use the same sponsor spec for all shorts from that episode. Gate the take for audio problems like any other clip (qa and gate4 on the SP range).
- Do not mention savings, rates, or "free" in captions. The caption says only: "This episode of How Bout Wow is sponsored by USA Energy Partners."

## 8. 9:16 branded frame and technical spec

Output: 1080x1920 (9:16), 30 fps, H.264 (libx264, crf 18, preset medium, yuv420p, faststart), AAC 192 kbps, 48 kHz stereo, audio normalized with loudnorm I=-14 TP=-1.5 LRA=11. Burned-in captions.

Template (generated by scripts/brand/assets.py, previews in assets/frame_templates/TEMPLATE_*.png, logo assets/HBW_logo_from_channel_avatar.png):
- Background: navy gradient (top RGB 20,34,70 to bottom 8,16,36) with faint yard lines and diagonal lines (assets/bg.png).
- Shield logo (HBW_logo_from_channel_avatar.png / logo_rgba.png, cut from the public channel avatar), 400 px wide, centered at the top.
- "#HOWBOUTWOW" text left and right at the top, Oswald bold 40, muted blue gray.
- Single layout: one bordered video window at x40 y360, 1000x1160, white 9 px border. Name pill bottom left of the window ("Newbear" or "GD"), with a green dot when active.
- Stack layout: two panels 1000x562 at y360 (speaker on top, bright, white 9 px border, active pill) and y960 (other host, dimmed with eq brightness -0.10 saturation 0.65, gray 4 px border, inactive pill).
- Hook strip: the 2 line all-caps hook, Oswald bold 56, centered at y1598.
- Caption zone: burned-in ASS captions, Liberation Sans Bold 62, white with 5 px black outline, top-aligned from y1695 (MarginV 1695), max 4 words per cue, broken on punctuation or after 1.8 s, timed from whisper word timestamps.
- Footer: HOWBOUTWOW.COM, Oswald 44, centered at y1872.
- If Gavin supplies his real StreamYard overlay PNG, swap it in as the foreground layer and background (keep the same video window geometry or remeasure and update the crop and overlay numbers in build.py).
- Fonts: assets/fonts/Oswald-VariableFont_wght.ttf and LiberationSans-Bold.ttf (assets.py loads them from the system font paths in its first lines; adjust if installed elsewhere). libass needs "Liberation Sans" installed system wide for captions.

Crop boxes (in the 1920x1080 StreamYard studio frame; Newbear left, Gavin right):
- Single: nb (x328, y293, w424, h492) and gd (x1278 for Dec 11; x1212 for Dec 8 and Dec 10, y293, w424, h492), scaled to 1000x1160 with lanczos.
- Stack: nb (x48, y293, w758, h426) and gd (x1108 Dec 11, x1040 Dec 8 and Dec 10, y293, w763, h429), scaled to 1000x562.
- These live in the SINGLE and STACK dicts at the top of build.py. Recheck them every episode against real stills. Overlay the boxes with croptest.sh to see them.

Tools and packages: ffmpeg and ffprobe with libx264 and libass, yt-dlp, python3 (3.13 used), faster-whisper (1.2.1), numpy, scipy, Pillow, mediapipe (for lips.py, needs assets/models/face_landmarker.task in the episode folder). Versions used are in scripts/requirements.txt. 8 CPU cores and 15 GB RAM were enough.

### TikTok blank cover fix (mandatory since Dec 10)
Problem: TikTok uses frame 0 of the video as the profile-grid cover. Source pieces are cut with input seeking (-ss before -i). After such a seek the first video frame can arrive late (after time 0), so the rendered frame 0 had NO video in the panel (just the empty navy frame with name pills and hook). Most finals from Dec 8 and Dec 10 and the Dec 2 demo renders showed a blank cover when scanned (see examples/cover_fix/).
Fix (built into build.py): put every source input on the 30 fps grid starting at 0 BEFORE crop or split: fps=30:start_time=0. It fills a late first frame by cloning it, so frame 0 always carries the speaker video. Example from build.py: [i:v]fps=30:start_time=0,crop=...,scale=1000:1160 for single and [i:v]fps=30:start_time=0,split=2 for stack.
Gate: build.py calls cover_check.py on every finished short and aborts on failure. You must also run python3 cover_check.py final/*.mp4 --scan after the build. It decodes frame 0, fails if the panel area is mostly one flat color, or if the hook band has no text, and with --scan it also lists any later frame with a flat panel (blank frames at cuts). Pass condition: PASS on frame 0 and flat_panel_frames empty. Typical good frame 0 measures flat share under 0.3 and std 35+; the blank ones measure 0.95 to 0.999.
Extra: Buffer create_post can set the TikTok cover frame explicitly with assets[].video.metadata.thumbnailOffset (milliseconds). Not needed when frame 0 is good, but use it if you ever want a different cover frame.

## 9. Build notes
- Use the SAME sponsor pieces for all shorts of the episode.
- build.py is per episode: set ROOT (setup_episode.sh does this with sed), crop boxes, and clips.json.
- A render takes a few minutes per short; run in the background with block timeouts in mind.

## 10. Mandatory pre-upload QA gates (nothing posts until all pass)

A. Audio quality gate. Run on candidate segments BEFORE editing (gate4.py) and on finished shorts (qa.py). Check for:
   - remote-call dropouts or connection glitches, noise-gate dead spots (digital silence inside words), robotic or garbled speech, stutter repeats, skipped words, volume dips, clipping.
   - Tools: ffmpeg silencedetect and astats are fine for a quick look; gate4.py does dense overlapping faster-whisper transcription plus level analysis (low-confidence words, repeated words, mid-phrase gaps, in-word dead spots, clip percent, level dips, first 5 seconds); dropouts.py finds abrupt near-silent runs (30 to 400 ms with a 25 dB jump on both sides); qa.py repeats this on the final MP4 and also compares the final transcript to the intended text (ref_match).
   - Pay special attention to the first 5 seconds. LISTEN to the first 5 seconds and every junction.
   - If a candidate fails, SKIP it and replace it with a clean take from the SAME host so the 50/50 split holds.
B. cover_check.py frame 0 pass (section 8) on every final, plus --scan.
C. ffprobe checks: duration 40.0 to 60.0 s, 1080x1920, 30 fps, h264 plus aac 48 kHz, faststart.
D. Content to sponsor gap under 0.15 s (qa.py gap_content_to_read_s), junction silences small, sponsor words correct, last content words correct.
E. Visual and audio check of the first 3 seconds and the last 10 seconds of every short (qa.py saves frames to work/fr_*). Look at them.
F. Burned-in caption sync: captions match the spoken words and timing, no typos, correct names (for example Dak Prescott, Kellen Moore, Belichick).
G. Per-turn table of who is speaking versus who is on screen (spktable.py work/metaN.json): zero frames where only the non-speaking host is visible. Fix any violation by changing the layout code for that piece.
H. Copy check: no em dashes, no emojis, no savings promises, no unverified URLs, correct host named.
Record the numbers in final/NOTES.md (see examples/dec11_two_shorts/NOTES.md).

## 11. Copy, titles and brand voice

Global rules: never use em dashes or emojis. Never promise savings. Never use an unverified URL. Name the right host (Gavin or Newbear) for each short. Keep it plain and direct.

TikTok caption (exact order):
1. Hook line (a question or bold claim)
2. One line on the take ("Gavin says ..." or "Newbear says ...")
3. This episode of How Bout Wow is sponsored by USA Energy Partners.
4. Full episode: <YouTube URL of the full episode>
5. #Cowboys #DallasCowboys #HowBoutWow #NFL (optionally one topical tag at the end, as in the examples, for example #KellenMoore)

YouTube Short title: the hook, under 100 characters, names the host when natural. Examples: "Why Gavin Wants Kellen Moore Back With Dak", "Does Anyone in the NFL Still Want Bill Belichick?".
YouTube description: the same body as the TikTok caption, including "Full episode: <YouTube URL>", then #Shorts.
Facebook Reel caption: the same body plus the full episode link.
TikTok post title field (Buffer metadata.tiktok.title): the same short title.

Template (fill in):
```
<Hook line>
<Gavin or Newbear> says <one line on the take>.
This episode of How Bout Wow is sponsored by USA Energy Partners.
Full episode: https://youtu.be/<ID>
#Cowboys #DallasCowboys #HowBoutWow #NFL
```
See examples/dec11_two_shorts/CAPTIONS.md and examples/dec10_four_shorts/CAPTIONS.md.

## 12. Publishing: accounts, IDs, access

Access you need (the pack contains NO credentials; Gavin's accounts must be connected to your bot):
- Buffer (MCP connector or web). TikTok and YouTube posts go through Buffer.
- Meta Business Suite (signed-in browser) for Facebook Reels.
- YouTube Studio (signed-in browser) for the post-publish setup. The signed-in Google account must have manager access to the HBW channel. Confirm the account has HBW access before you start.
- yt-dlp and general internet access.
If a service is not connected, stop and tell Gavin exactly what to connect; do not try to work around a sign-in.

IDs
- How Bout Wow YouTube: @HowBoutWow, channel ID UClCkTxJP02PT3p3k-u56Lkw. Playlist: "How Bout Wow Shorts" (already exists; NEVER create a new playlist).
- Buffer organization: use the connected Buffer organization. Do not commit the organization ID.
- Buffer channel, HBW TikTok: pick the channel named @howboutwowcowboys.
- Buffer channel, HBW YouTube: pick the channel named @HowBoutWow.
- NEVER post HBW shorts to the saveonbusinessenergy TikTok (@saveonbusinessene). That account is for the separate USA Energy Partners ad spots only.
- Facebook: Meta Business Suite page "Gavin TheGeneral Dawson". Always UNCHECK Instagram (gbag_nation) in the composer.
- Other Gavin channels you must not touch for HBW work: Pure Gold As Always, The Noll Road.

### 12a. Buffer (TikTok and YouTube)
Order of operations per short:
1. Upload the final MP4 to Buffer (upload_asset with the organization ID; for a local file pass file name plus exact byte size, then PUT the file to the returned upload URL: curl --fail-with-body -X PUT --data-binary "@final/shortN.mp4" "<upload url>"; 100 MB max; shorts are about 15 to 17 MB). Wait until list_assets shows it ready. Use the same asset ID for both channels.
2. create_post to TikTok: pick the Buffer channel named @howboutwowcowboys, schedulingType automatic, text = TikTok caption, assets = [{video:{id}}], metadata.tiktok = {title: <short title>, isAiGenerated:false, isBrandOrganic:false, isBrandedContent:false}. mode shareNow for immediate, or customScheduled with dueAt as ISO 8601 with offset (Central is -06:00 in winter, -05:00 in summer; take it from get_account).
3. create_post to YouTube: pick the Buffer channel named @HowBoutWow, schedulingType automatic, text = YouTube description (caption body plus Full episode link plus #Shorts), assets = [{video:{id}}], metadata.youtube = {type:"short", title:<short title under 100 chars>, categoryId:"17" (Sports), privacy:"public", madeForKids:false, embeddable:true, notifySubscribers:false, isAiGenerated:false}.
4. Save the Buffer post IDs, asset ID and statuses into state/processed.json (section 14).
5. Verify with get_post / list_posts that status is sent (or scheduled with the right time). For YouTube, get_post returns externalLink (the https://www.youtube.com/shorts/<id> URL).
Cadence: if Gavin says "one now, one in 2 hours", post the first immediately and schedule the next with customScheduled, so for 4 shorts that is every 2 hours. Dec 2 used a 2 hour cadence and Dec 11 used "one now, one in 2 hours". Ask Gavin if the cadence is not specified.

### 12b. Facebook Reels (Meta Business Suite)
1. Open Meta Business Suite for the Gavin TheGeneral Dawson Facebook page (page "Gavin TheGeneral Dawson") and start a new Reel.
2. Upload the same final MP4, paste the Facebook caption (same body plus the full episode link).
3. UNCHECK the Instagram account (gbag_nation). Facebook page only.
4. Publish now or schedule for the same time as the other platforms. Confirm it published (check the page's Reels or the Business Suite content list) and record the time.
5. Dec 11 results: Short 1 posted immediately, Short 2 scheduled for 4:30 PM CT and confirmed published at 4:30 PM CT.

### 12c. YouTube Studio post-publish checklist (EVERY published HBW Short)
First verify the active channel in Studio is How Bout Wow (UClCkTxJP02PT3p3k-u56Lkw) and NOT Pure Gold As Always or The Noll Road. Then for each Short:
1. Set "Related video" to the full episode. Verify the thumbnail and the video ID match the full episode (for example Dec 11: "Breaking: Cowboys Not Interested In Bill Belichick", XoYqPmQSXx0).
2. Add the Short to the EXISTING "How Bout Wow Shorts" playlist. Never create a new playlist.
3. Confirm monetization is on: Shorts Feed ads set to On.
4. Save and confirm the "Changes saved" message.
5. Record the result in NOTES or processed.json.

### 12d. Scheduled Shorts need a follow-up routine
For any Short whose YouTube post is scheduled for later, create a ONE-TIME follow-up routine for about 20 minutes AFTER the publish time that: gets the Buffer post (get_post) to read the published YouTube video ID (from externalLink), opens YouTube Studio for that video, and completes 12c, then tells Gavin. The prompt template is in automation/DAILY_ROUTINE_PROMPT.md. Without it, scheduled Shorts miss the related video, playlist and ads settings.

### 12e. Approval rule
Get Gavin's explicit approval before posting, unless you are running under an explicitly authorized daily routine. Background: on Nov 30 Gavin authorized cutting and posting shorts after the daily 11 AM CT new-episode check, but in practice the Dec 8 and Dec 10 builds were left for his review ("not posted, awaiting Gavin's approval") and the Dec 11 posts went out after Gavin answered "post them to TikTok, YouTube and Facebook, one now and one in 2 hours". So by default: build, QA, send Gavin the finals (file paths, titles, captions) and ask which platforms and what timing. Post only after he says yes. A decline or block is final; do not retry through another route.
Approval question template: "Four HBW shorts from <episode title> are ready (2 Gavin, 2 Newbear, 40 to 60 s each). Post to TikTok, YouTube and Facebook? Timing: one now and the rest every 2 hours, or something else?"

## 13. Standing preferences from Gavin
- The sponsor is USA Energy Partners. The energy ads on the saveonbusinessenergy TikTok are a separate program and are paused as of Dec 11. Never mix them with HBW shorts.
- Every short links to its full episode in the caption, description or post.
- Each YouTube Short: Related video = full episode, monetization on, in the "How Bout Wow Shorts" playlist.
- Shorts split about 50/50 between Gavin-led and Newbear-led. The Dec 1 set was mostly Gavin and he asked to correct that.
- No emojis. No em dashes.

## 14. State file (state/processed.json)
- It lists every full-episode video_id already cut into shorts. Skip any ID in it. Copy the file to /workspace/hbw_shorts_auto/processed.json on the new bot's box (keep that path; the daily routine reads it).
- After cutting, add an entry: video_id, url, title, date (YYYY-MM-DD), status, shorts_dir. After posting, add a buffer object per short: title, file, asset_id, tiktok_post_id, tiktok_status, youtube_post_id, youtube_status, youtube_video_id, youtube_url, tiktok_url. Use the Dec 11 entry as the model.
- Make a dated .bak copy before editing.
- Episodes handled so far: FlyUZFwkeyU (Nov 30), ztxRJW0MaGk (Dec 1), Uzgs2CzwaGA (Dec 2), JNWV59Pac7Y (Dec 8), pnIvjle0bSc (Dec 10), XoYqPmQSXx0 (Dec 11).

## 15. Known pitfalls (learned the hard way)
- Blank TikTok covers: fixed with fps=30:start_time=0 and cover_check.py (section 8).
- Clipped first or last words, stray leading "So" or "point": always run verify.py on the exact cut ranges.
- 0.3 s gap into the sponsor read: must be under 0.15 s.
- Mostly-Gavin sets: enforce the 50/50 split when picking.
- Wrong crop after a seat change: Gavin's x position moved between episodes. Recheck.
- Whisper dropping chunks on some audio: rerun with overlapping windows and merge (union.py).
- Wrong channel in YouTube Studio: always verify the channel before editing.
- Folders named out, build or dist get wiped: never use them.
- Do not use the saveonbusinessenergy account for HBW.
- Facebook: Instagram checkbox defaults on in the composer; uncheck it.
- The older (Nov 30 to Dec 2) sponsor tags used "saveonbusinessenergy.com" on screen. That is retired: show and say only what Gavin said in that episode, and the template footer is howboutwow.com.

## 16. Start-to-finish quick checklist
- [ ] New full episode found and not in processed.json
- [ ] Folder /workspace/shorts_<date>/ created, video downloaded (not audio only), wavs made
- [ ] Transcript made and merged, kept as transcript.txt in the folder
- [ ] Host sides and crop boxes verified for this episode
- [ ] Sponsor read located (Gavin's live read, contact info he said, no savings line), spec written
- [ ] 4 moments picked (2 Gavin, 2 Newbear), each passes the audio gate
- [ ] Pieces snapped and verified, clips.json built, shorts rendered
- [ ] All QA gates A to H pass, cover_check PASS, speaker table has zero violations
- [ ] CAPTIONS.md, NOTES.md, stills and contact sheet written
- [ ] processed.json updated
- [ ] Gavin approved posting (or authorized routine)
- [ ] Uploaded to Buffer; TikTok and YouTube posted or scheduled; Facebook Reel posted with Instagram unchecked
- [ ] YouTube Studio checklist done for each Short (or one-time follow-up routine created)
- [ ] Gavin told what went out, with links
