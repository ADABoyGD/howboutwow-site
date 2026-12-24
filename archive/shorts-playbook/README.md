# How Bout Wow

This repository holds How Bout Wow work. The playbook below is the exact workflow for clipping, editing, and QA-ing How Bout Wow shorts.

How Bout Wow is a Dallas Cowboys show. Hosts: Gavin Dawson (GD) and co-host Newbear. Sponsor: USA Energy Partners.

Public accounts and names for this work:

- YouTube: [@HowBoutWow](https://www.youtube.com/@HowBoutWow), channel ID `UClCkTxJP02PT3p3k-u56Lkw`
- TikTok: `@howboutwowcowboys`
- Facebook page: Gavin TheGeneral Dawson
- Frame footer: howboutwow.com

Read this file fully before touching an episode. Every rule came from Gavin's direct feedback (Nov 30 to Dec 11, 2026) or from a failure that was fixed.

Style for titles, captions, descriptions, notes, and messages: no em dashes, and no emojis. Use plain, direct sentences.

## Repo handoff

Muse and Save-Oh split the job.

**Muse** downloads the new full-length episode, edits the shorts, runs every QA gate in this playbook, and commits the finished files into this repo:

- `shorts/<YYYYMMDD>_<video_id>/short<n>_<host>_<slug>.mp4`
- `shorts/<YYYYMMDD>_<video_id>/CAPTIONS.md` (title and caption for each short)
- `shorts/<YYYYMMDD>_<video_id>/NOTES.md` (layout, crops, sponsor words, source ranges, QA numbers)

Build in the local working folder `/workspace/shorts_<YYYYMMDD>/`. Do not commit the full episode download, wav files, or other working media. This is a public repository. Do not commit passwords, tokens, cookies, API keys, personal email addresses, or internal Buffer or Meta account IDs.

**Save-Oh** uploads the files Muse committed:

- TikTok (`@howboutwowcowboys`) and YouTube (`@HowBoutWow`).
- YouTube Studio, on every published Short: Related video set to that full episode, the Short added to the existing playlist "How Bout Wow Shorts", monetization on, Shorts Feed ads On.
- Facebook, page "Gavin TheGeneral Dawson", with Instagram unchecked.

Muse does not upload. Save-Oh posts only after Gavin approves, unless an explicitly authorized routine already covers that episode. The upload steps are in section 12.

## Contents

1. Mission and defaults
2. Source and transcription
3. Step by step pipeline
4. Files Muse commits
5. Editorial and tight-editing rules
6. On-screen speaker rule and layouts
7. USA Energy Partners sponsor read
8. 9:16 frame, captions, and the TikTok cover fix
9. Build notes
10. Pre-upload QA gates
11. Copy, titles, and captions
12. Save-Oh upload checklist
13. Standing preferences
14. State file
15. Known pitfalls
16. Start-to-finish checklist

## 1. Mission and defaults

- For each new full-length How Bout Wow YouTube episode, cut 4 vertical shorts. If Gavin asks for a different count (for example 2 on Dec 11), use that count.
- Split 50/50 by lead host. With 4 shorts that is 2 led by Gavin and 2 led by Newbear. With an odd or reduced count, stay as close to even as possible.
- Each short is 40 to 60 seconds total, including a 5 to 7 second clip of Gavin's own live USA Energy Partners read from that same episode.
- Nothing is ready to hand off until it passes every QA gate in section 10.
- Work only from the actual episode video. An audio-only download cannot be used.

Before starting an episode:

- [ ] The video ID is not already in `state/processed.json`, and it is not in the already-handled list in section 14.
- [ ] It is a full-length episode (about 25 to 40 minutes): not a Short, not a live stream still in progress, and not a premiere.
- [ ] Sections 5, 6, 7, and 10 have been read.

## 2. Source and transcription

1. Find the newest full episode on @HowBoutWow. Check the Videos tab and the Streams tab. Compare IDs against `state/processed.json`.

```bash
yt-dlp --flat-playlist --playlist-end 3 --print "%(id)s|%(title)s|%(live_status)s|%(duration)s" \
  https://www.youtube.com/@HowBoutWow/videos
yt-dlp --flat-playlist --playlist-end 3 --print "%(id)s|%(title)s|%(live_status)s|%(duration)s" \
  https://www.youtube.com/@HowBoutWow/streams
```

2. Make a working folder named `/workspace/shorts_<YYYYMMDD>/` (the episode date, or the day you work). Renders inside that folder go in `final/`. Never name a folder `out`, `build`, or `dist`. Those names are wiped when the computer refreshes (this already cost the Nov 30 finals). `scripts/setup_episode.sh` creates the working folder.

3. Download the actual video with yt-dlp, up to 1080p, mp4 plus m4a audio:

```bash
yt-dlp -f "bv*[height<=1080][ext=mp4]+ba[ext=m4a]/b" -o episode.mp4 "https://youtu.be/<ID>"
```

If yt-dlp warns about a JavaScript runtime or missing formats, add `--js-runtimes node --remote-components ejs:github` or update yt-dlp. Do not fall back to audio only.

4. Extract audio for analysis:

```bash
ffmpeg -y -i episode.mp4 -ac 1 -ar 16000 ep16k.wav
ffmpeg -y -i episode.mp4 -ac 1 -ar 48000 ep48k.wav
```

5. Transcribe with faster-whisper (`small.en`, `word_timestamps=True`). Run two kinds of passes and merge them.

- `tx.py`: overlapping 8 second windows, stepped every 6 seconds. Keep only words centered in each window. Split the episode into 3 ranges with about 10 seconds of overlap and run them in parallel: `python3 tx.py A B a`, then `b`, then `c`. Writes `tr_a.json`, `tr_b.json`, `tr_c.json`.
- `txfull.py`: whole-range pass with VAD chunking. `python3 txfull.py A B a` (two ranges). Writes `trf_a.json`, `trf_b.json`.
- Whisper sometimes silently drops whole chunks. If any stretch of the transcript looks empty or thin, rerun that range with overlapping chunks until the words are there. `union.py` takes, for every 5 second block, whichever pass has more words, and it drops hallucinated loops. Edit the `1940` in `union.py` to the episode length in seconds.

6. Keep the transcript in the episode working folder: `transcript.txt` (timestamped, speaker-tagged `[N]`, `[G]`, or `[?]`) and `transcript_words.json`. Other routines read `/workspace/shorts_<date>/transcript.txt`. Do not delete or move that file. Do not commit the full episode video or the wavs to this repo.

7. Mark stretches to avoid: screen shares and pre-produced ads. `layout.py` lists non-standard layout stretches. Note them in `NOTES.md`. Dec 11 example: 0:52 to 1:50 was a screen share, and 17:22 to 19:02 was a pre-produced USA Energy Partners ad. A pre-produced ad is not Gavin's live read. Do not use it as the sponsor clip.

## 3. Step by step pipeline

Commands run from the episode working folder unless noted. These pipeline scripts do the mechanical work: `setup_episode.sh`, `layout.py`, `croptest.sh`, `lips.py`, `spk.py`, `tx.py`, `txfull.py`, `roughs.py`, `union.py`, `gate4.py`, `dropouts.py`, `mkspec.py`, `mkclips.py`, `snap.py`, `verify.py`, `build.py`, `cover_check.py`, `qa.py`, `spktable.py`, and `brand/assets.py`. Keep them with the brand files (logo, background, frame templates, fonts, face model) in the working environment. This README is the rulebook those scripts have to satisfy.

1. `bash scripts/setup_episode.sh <YYYYMMDD> <VIDEO_ID>` creates `/workspace/shorts_<YYYYMMDD>/`, downloads the video, makes the wavs, copies scripts and brand files, and patches paths.
2. Layout and crop check: `python3 layout.py` for non-standard stretches, then stills (`ffmpeg -ss 600 -i episode.mp4 -frames:v 1 f.jpg`) and `croptest.sh`. Confirm which host is on which side and re-measure the crop boxes (section 8).
3. Speaker tracking: `python3 lips.py 0 H lips_a.json` and `python3 lips.py H END lips_b.json` (two halves, in parallel). Merge them into `lips_full.json`, then `python3 spk.py` (writes `act.npy`). `who(a,b)` then answers `N`, `G`, or `?`.
4. Transcripts (section 2, step 5), then `python3 roughs.py` and `python3 union.py`. That writes `transcript.txt` and `rough_u.txt` with speaker tags.
5. Pick moments (section 5). For each candidate, run the audio gate: `python3 gate4.py TAG=START-END` (section 10). Replace any bad take.
6. Write the clip spec. Each piece is `[src_start, src_end, layout]`, plus the exact cleaned caption text for that piece. `mkspec.py` is the spec writer. `mkclips.py` is the earlier variant that reads `clips_spec.json` and `sponsor_spec.json`. The output is `clips.json`.
7. Snap piece edges to quiet 5 ms frames with `snap.py`. Confirm the first and last words of every piece with `verify.py small.en START-END`.
8. Build with `python3 build.py clips.json [clip numbers]`. It renders `final/short<n>_<slug>.mp4`, runs `cover_check.py` on each file, and writes `work/meta<n>.json`.
9. QA every final (section 10): `python3 qa.py final/shortN_slug.mp4 work/metaN.json qN`, then `python3 cover_check.py final/*.mp4 --scan`, then the per-turn speaker table (`spktable.py`), then look at the stills.
10. Write `final/CAPTIONS.md` and `final/NOTES.md` (sections 4 and 11). Make stills and a contact sheet.
11. Copy the finished mp4s, `CAPTIONS.md`, and `NOTES.md` into `shorts/<YYYYMMDD>_<video_id>/` and commit them (section 4). Update `state/processed.json` (section 14).
12. Stop. Save-Oh uploads from the commit (section 12) after Gavin approves.

## 4. Files Muse commits

```text
shorts/<YYYYMMDD>_<video_id>/
  short<n>_<host>_<slug>.mp4
  CAPTIONS.md
  NOTES.md
```

Example file name: `short1_gavin_kellen_moore_for_dak.mp4`.

`CAPTIONS.md` has the title and the caption for each short (section 11).

`NOTES.md` records the episode URL and length, layout and crop notes, the sponsor read timestamps and the exact words Gavin said, the source range of each short, what was cut, and the QA numbers from section 10.

Frame-0 stills, a mid-frame of every piece, and `contact_sheet.jpg` can sit in that same folder when they help review. The full episode file, the wavs, and the rest of `/workspace/shorts_<YYYYMMDD>/` stay uncommitted. `transcript.txt` and `transcript_words.json` stay in the working folder so other routines can read them.

## 5. Editorial and tight-editing rules

### Length

40 to 60 seconds total per short, including the sponsor read. A typical split is 40 to 50 seconds of content plus a 5 to 7 second read. Dec 11 landed at 47.65 s and 54.24 s.

### Hook

Open immediately on a strong, standalone, debatable hot take. Second 0 is the claim. It has to make sense with no setup: one clear quotable line, plus the other host's reaction when that reaction is good.

No "uh", "um", breath, throat-clearing, setup, dancing around, or dead air at the start, or anywhere else in the short. A 1+ second "um" opening has already been rejected. Trim every in-point so it lands on the first real word. Check the first 3 seconds of every short by ear and by frame.

On-screen hook text is 2 lines, all caps, about 22 characters or fewer per line, written in the clip spec as `LINE ONE|LINE TWO`. It is the strongest line of the clip, rewritten as a short claim or question. Examples: `BRING BACK|KELLEN MOORE?` and `NOBODY WANTS|BELICHICK?`.

### Tight editing

Cut stammers, restarts, repeated words ("I I", "He He", "so, so"), fillers ("you know", "like", and "I mean" when it is filler), tangents, and pauses. Keep the original word order and the original meaning. Do not invent words.

Hard cuts only. Use a 20 ms audio declick fade at piece edges. No crossfades, and no long fades. Silence at each junction should be about 0.17 s or less.

The join from the last content word into the sponsor read is stricter than a normal junction: measured gap under 0.15 s, and no fade (section 7).

Snap cut points to quiet 5 ms frames. Keep the first syllable and the last syllable of every piece intact. Past failures: a clipped "sad", a clipped "all", a stray leading "point", a leading "So".

Pick moments where the speaker's audio is clean (section 10).

If a clip has a bleepable word, cut around it or flag it for Gavin before it is posted. Unreviewed profanity stays off the upload.

Sync to the video's own audio track. In an early test, a separate YouTube audio file ran about 0.036 s off the picture.

## 6. On-screen speaker rule and layouts

The host who is talking is always on screen. If Newbear is talking, Newbear is visible. If Gavin is talking, Gavin is visible. A frame that shows only the other host is a failed short.

Identify who is who again on every episode. Seat positions shift.

- Use face, mouth motion, and voice together. `lips.py` measures mouth opening per panel. `spk.py` turns that into speaker labels. Check a few stills by eye.
- StreamYard nameplates are not identification. Audio alone is not identification. Hosts can switch sides between episodes. On How Bout Wow so far, Newbear is on the left and Gavin is on the right (Dec 2, Dec 8, Dec 10, Dec 11). The Noll Road show is the opposite. Do not copy Noll Road crop numbers onto this show.
- Gavin's horizontal position changes. Dec 10 single-crop x was 1212. Dec 11 single-crop x was 1278. Re-measure every episode with `croptest.sh` and a test render.

Layout codes used in clip specs:

| Code | Picture | When to use it |
| --- | --- | --- |
| `nb` | Newbear, single, full frame | Newbear monologue |
| `gd` | Gavin, single, full frame | Gavin monologue |
| `snb` | Stacked. Newbear on top, highlighted. Gavin dimmed below. | Back-and-forth, or a reaction, while Newbear is the speaker |
| `sgd` | Stacked. Gavin on top, highlighted. Newbear dimmed below. | Back-and-forth, or a reaction, while Gavin is the speaker |

On a monologue, use the single full frame of whoever is speaking, and hard-cut to the next speaker when the speaker changes. On back-and-forth or a reaction, use the stack. The speaker is always the highlighted top panel.

A quick reaction cutaway is allowed only when the speaker is not mid-point. The reaction is either that quick cutaway or the vertical stack of both hosts. The talking host still has to be on screen.

Mix single and stacked layouts inside one short so the picture does not sit still.

## 7. USA Energy Partners sponsor read

Every short ends with a tight 5 to 7 second piece of Gavin's own live USA Energy Partners read from the same episode. It often sits near the 9 minute mark. Sometimes it is in the opening. On Dec 11 it was at 0:38 to 0:48. Search the transcript for "USA Energy", "sponsor", "brought to you", "Chris", and "power bill".

Include the contact info Gavin actually said on that episode (the website or the email he spoke). Use his words. When a new episode phrases the read differently, use the new wording.

- Dec 11, two pieces, 6.13 s total: "Brought to you by USA Energy Partners. Email Chris at USAEnergyPartners.com."
- Dec 10, 6.9 s: "Let USA Energy Partners wow you on your power bill. Email Chris at USAEnergyPartners.com."

Do not invent, add, or rewrite a URL or an email. No unverified URL on screen, in captions, or in the footer. The only site the template shows is howboutwow.com.

Stop before any line that promises savings or makes a quote or cost claim. Cut lines such as "free no-obligation quote" and "save you money". On Dec 11 the middle line, "for a free no-obligation quote on your commercial electricity needs", was skipped, and the read landed at 6.13 s. Build the read from two pieces when that is what it takes to stay inside 5 to 7 seconds and still include the contact line he said.

Do not use the pre-produced USA Energy Partners ad. Do not use a closing "thanks to our sponsor" line that has no contact info.

Hard-cut from the last content word straight into the sponsor read, on word boundaries. Zero lag. Measured gap under 0.15 s. No fade, no music, and no dead air. A 0.3 s gap has already been sent back. Dec 11 measured 0.095 s and 0.015 s.

Use that same sponsor spec on every short from the episode. Run the audio gate on the sponsor range the same way as any other clip (`gate4.py` and `qa.py` on that range).

Captions do not mention savings, rates, or "free". The sponsor line in the caption is only: "This episode of How Bout Wow is sponsored by USA Energy Partners."

## 8. 9:16 frame, captions, and the TikTok cover fix

Output spec:

- 1080x1920 (9:16), 30 fps
- H.264, `libx264`, crf 18, preset medium, `yuv420p`, faststart
- AAC, 192 kbps, 48 kHz stereo
- Loudness: `loudnorm` with I=-14, TP=-1.5, LRA=11
- Burned-in captions in the caption zone

`scripts/brand/assets.py` builds the template. The shield logo is the HBW mark cut from the public channel avatar (`HBW_logo_from_channel_avatar.png` / `logo_rgba.png`).

Frame geometry:

- Background: navy gradient, top RGB 20,34,70 to bottom RGB 8,16,36, with faint yard lines and diagonal lines (`bg.png`).
- Shield logo, 400 px wide, centered at the top.
- `#HOWBOUTWOW` on the left and the right at the top. Oswald bold, 40 px, muted blue gray.
- Single layout: one video window at x40 y360, size 1000x1160, white 9 px border. Name pill at the bottom left of the window ("Newbear" or "GD"), with a green dot when that host is active.
- Stack layout: two panels, each 1000x562. Top panel at y360: the speaker, bright, white 9 px border, active pill. Bottom panel at y960: the other host, dimmed (`eq` brightness -0.10, saturation 0.65), gray 4 px border, inactive pill.
- Hook strip: the 2-line all-caps hook, Oswald bold 56, centered at y1598.
- Caption zone: burned-in ASS captions, Liberation Sans Bold 62, white fill, 5 px black outline, top-aligned from y1695 (`MarginV` 1695). Max 4 words per cue. Break on punctuation or after 1.8 s. Time every cue from the whisper word timestamps.
- Footer: `HOWBOUTWOW.COM`, Oswald 44, centered at y1872.
- If Gavin supplies his real StreamYard overlay PNG, use it as the foreground layer and the background. Keep this video-window geometry, or remeasure and update the crop and overlay numbers in `build.py`.
- Fonts: `Oswald-VariableFont_wght.ttf` and `LiberationSans-Bold.ttf`. `assets.py` loads them from the system font paths at the top of that file. libass needs "Liberation Sans" installed for the captions.

Crop boxes are in the 1920x1080 StreamYard studio frame. On this show, Newbear is on the left and Gavin is on the right. Treat the x values as the last measured seats, and remeasure before each episode. The dicts `SINGLE` and `STACK` at the top of `build.py` are what the render uses. Overlay them with `croptest.sh` and compare to real stills.

Single crops, scaled to 1000x1160 with lanczos:

- Newbear: x328, y293, w424, h492
- Gavin: y293, w424, h492. x=1278 on Dec 11. x=1212 on Dec 8 and Dec 10.

Stack crops, scaled to 1000x562:

- Newbear: x48, y293, w758, h426
- Gavin: y293, w763, h429. x=1108 on Dec 11. x=1040 on Dec 8 and Dec 10.

Tools used for this pipeline: ffmpeg and ffprobe with libx264 and libass, yt-dlp, Python 3.13, faster-whisper 1.2.1, numpy, scipy, Pillow, and mediapipe. `lips.py` needs `face_landmarker.task` in the episode folder. 8 CPU cores and 15 GB of RAM were enough.

### TikTok frame 0 blank-cover fix (mandatory)

TikTok uses frame 0 of the file as the profile-grid cover. Source pieces cut with input seeking (`-ss` before `-i`) can deliver their first video frame after time 0. Frame 0 is then an empty navy panel with name pills and the hook, and no host. Finals from Dec 8 and Dec 10, and the Dec 2 demo renders, failed this check.

The fix is in `build.py`. Put every source input on the 30 fps grid, starting at 0, before any crop or split:

```text
fps=30:start_time=0
```

Filter-chain shape:

```text
[i:v]fps=30:start_time=0,crop=...,scale=1000:1160
[i:v]fps=30:start_time=0,split=2
```

`fps=30:start_time=0` clones a late first frame so frame 0 always shows the speaker.

`build.py` calls `cover_check.py` on every finished short and aborts when it fails. After the build, also run:

```bash
python3 cover_check.py final/*.mp4 --scan
```

`cover_check.py` decodes frame 0. It fails when the panel area is mostly one flat color, or when the hook band has no text. `--scan` also lists any later frame whose panel is flat (a blank frame at a cut).

Pass condition: `PASS` on frame 0, and `flat_panel_frames` empty. A good frame 0 has a flat share under 0.3 and a standard deviation of 35 or higher. Blank covers measure about 0.95 to 0.999.

Buffer can set a TikTok cover with `assets[].video.metadata.thumbnailOffset` in milliseconds. Use that only when you want a cover other than frame 0. A good frame 0 is still required.

## 9. Build notes

- Use the same sponsor pieces for every short from that episode.
- `build.py` is per episode. Set `ROOT` (`setup_episode.sh` does this with sed), the crop boxes, and `clips.json`.
- A render takes a few minutes per short.

## 10. Pre-upload QA gates

Nothing is committed for upload until A through H all pass.

**A. Audio quality.** Run `gate4.py` on each candidate before editing. Run `qa.py` on each finished short. Fail the take when you find any of these:

- a remote-call dropout or a connection glitch
- a noise-gate dead spot (digital silence inside a word)
- robotic or garbled speech
- a stutter repeat or a skipped word
- a volume dip or clipping

`ffmpeg silencedetect` and `astats` are enough for a quick look. `gate4.py` runs dense overlapping faster-whisper transcription plus level analysis: low-confidence words, repeated words, mid-phrase gaps, in-word dead spots, clip percent, level dips, and the first 5 seconds. `dropouts.py` finds abrupt near-silent runs (30 to 400 ms, with a 25 dB jump on both sides). `qa.py` repeats the check on the final MP4 and compares the final transcript to the intended text (`ref_match`).

Listen to the first 5 seconds and to every junction. The first 5 seconds get extra attention. If a candidate fails, drop it and replace it with a clean take from the same host, so the 50/50 split still holds.

**B. Frame 0 cover.** `cover_check.py` passes on every final, including `--scan` (section 8).

**C. ffprobe.** Duration 40.0 to 60.0 seconds, 1080x1920, 30 fps, H.264 video, AAC audio at 48 kHz, faststart.

**D. Sponsor join.** Content-to-sponsor gap under 0.15 s (`qa.py` field `gap_content_to_read_s`). Other junction silences stay small. The sponsor words match what Gavin said. The last content words are intact.

**E. Picture check.** Watch the first 3 seconds and the last 10 seconds of every short. `qa.py` writes frames to `work/fr_*`. Look at them.

**F. Caption sync.** Burned-in captions match the spoken words and the timing. No typos. Names are spelled correctly (Dak Prescott, Kellen Moore, Belichick, and anyone else named in the clip).

**G. Speaker versus picture.** Build a per-turn table with `spktable.py work/metaN.json`: who is speaking, and who is on screen. Zero frames may show only the non-speaking host. Fix a hit by changing that piece's layout code.

**H. Copy.** No em dashes, no emojis, no savings promises, no unverified URLs, and the correct host is named.

Write the measurements into `NOTES.md`.

## 11. Copy, titles, and captions

No em dashes. No emojis. No savings promises. No unverified URL. Name Gavin or Newbear correctly on each short. Write in plain, direct sentences.

Every caption and every description includes the full episode link and this sponsor line: "This episode of How Bout Wow is sponsored by USA Energy Partners."

TikTok caption, in this order:

1. Hook line: a question or a bold claim.
2. One line on the take: "Gavin says ..." or "Newbear says ...".
3. This episode of How Bout Wow is sponsored by USA Energy Partners.
4. Full episode: the YouTube URL of the full episode.
5. `#Cowboys #DallasCowboys #HowBoutWow #NFL`, plus one topical tag at the end when the clip earns it (for example `#KellenMoore`).

YouTube Short title: the hook, under 100 characters, naming the host when that reads naturally. Examples: "Why Gavin Wants Kellen Moore Back With Dak" and "Does Anyone in the NFL Still Want Bill Belichick?".

YouTube description: the same body as the TikTok caption, including the full episode link, then `#Shorts`.

Facebook Reel caption: the same body, plus the full episode link.

TikTok post title (`metadata.tiktok.title`): the same short title used on YouTube.

Template:

```text
<Hook line>
<Gavin or Newbear> says <one line on the take>.
This episode of How Bout Wow is sponsored by USA Energy Partners.
Full episode: https://youtu.be/<ID>
#Cowboys #DallasCowboys #HowBoutWow #NFL
```

## 12. Save-Oh upload checklist

Muse commits the mp4s and `CAPTIONS.md`. Save-Oh uploads those files. This repository contains no credentials. If Buffer, Meta Business Suite, or YouTube Studio is not connected, stop and tell Gavin what to connect.

Accounts, by public name:

- Buffer carries TikTok and YouTube. Post to @howboutwowcowboys and to the How Bout Wow YouTube channel @HowBoutWow. Pick the channels by those names.
- Facebook Reels go out from the Meta Business Suite page "Gavin TheGeneral Dawson".
- YouTube Studio setup needs a Google account with manager access to @HowBoutWow (`UClCkTxJP02PT3p3k-u56Lkw`). Confirm that access first. Before any Studio edit, confirm the active channel is How Bout Wow.
- The saveonbusinessenergy TikTok (`@saveonbusinessene`) is for separate USA Energy Partners ad spots. How Bout Wow shorts do not go there.
- Pure Gold As Always and The Noll Road (`UCgVcvfQr280uDYZbxGgmODw`) are not part of this workflow.

### 12a. TikTok and YouTube through Buffer

For each short:

1. Upload the final MP4. Shorts land around 15 to 17 MB. Stay under the 100 MB upload limit. Wait until the asset is ready. Reuse that same asset for both channels.
2. Create the TikTok post on @howboutwowcowboys. Scheduling type `automatic`. Body text is the TikTok caption. Attach the video. Set `metadata.tiktok` to the short title, with `isAiGenerated`, `isBrandOrganic`, and `isBrandedContent` all false. Share now, or schedule with `dueAt` as ISO 8601 in the account timezone. Central is UTC-6 in winter and UTC-5 in summer. Read the current offset from the Buffer account. Do not assume UTC.
3. Create the YouTube post on @HowBoutWow. Scheduling type `automatic`. Body text is the YouTube description (caption body, full episode link, and `#Shorts`). Attach the same video. Set `metadata.youtube` to type `short`, title under 100 characters, `categoryId` `17` (Sports), privacy `public`, `madeForKids` false, `embeddable` true, `notifySubscribers` false, `isAiGenerated` false.
4. Save each post id, asset id, and status into `state/processed.json` (section 14).
5. Confirm the post status is sent, or scheduled at the intended time. For YouTube, record the Short URL, `https://www.youtube.com/shorts/<id>`.

Cadence: "one now, one in 2 hours" means the first short goes immediately and the rest are scheduled 2 hours apart. Dec 2 used a 2 hour cadence. Dec 11 used "one now, one in 2 hours". If Gavin has not set the cadence, ask before posting.

### 12b. Facebook Reels

1. Open Meta Business Suite on the page "Gavin TheGeneral Dawson" and start a Reel.
2. Upload the same final MP4. Paste the Facebook caption (the same body, plus the full episode link).
3. Uncheck Instagram (`gbag_nation`). That checkbox defaults to on. The Reel goes to the Facebook page only.
4. Publish now, or schedule it for the same time as the other platforms. Confirm that it published, and record the time.

### 12c. YouTube Studio, every published Short

Confirm the active channel is How Bout Wow (`UClCkTxJP02PT3p3k-u56Lkw`), not Pure Gold As Always and not The Noll Road. Then, for each Short:

1. Set Related video to the full episode. The thumbnail and the video ID have to match that episode. Dec 11 example: "Breaking: Cowboys Not Interested In Bill Belichick", `XoYqPmQSXx0`.
2. Add the Short to the existing playlist "How Bout Wow Shorts". Do not create a new playlist.
3. Turn monetization on. Shorts Feed ads On.
4. Save, and confirm the "Changes saved" message.
5. Record the result in `NOTES.md` or in `state/processed.json`.

### 12d. Scheduled Shorts need a follow-up

When the YouTube post is scheduled for later, run one follow-up about 20 minutes after the publish time. Read the Buffer post, take the published YouTube video id from the external link, open that video in YouTube Studio, and complete section 12c. Then tell Gavin. Without the follow-up, a scheduled Short misses Related video, the playlist add, and Shorts Feed ads.

### 12e. Approval

Gavin approves a batch before it is posted, unless an explicitly authorized routine already covers that episode. Muse builds, passes QA, and commits the files, titles, and captions. Save-Oh asks which platforms and what timing, and posts after Gavin says yes. A no is final.

```text
Four HBW shorts from <episode title> are ready (2 Gavin, 2 Newbear, 40 to 60 s each). Post to TikTok, YouTube and Facebook? Timing: one now and the rest every 2 hours, or something else?
```

Change the count in that question when the batch is not 4.

## 13. Standing preferences

- The sponsor on these shorts is USA Energy Partners. Ads on the saveonbusinessenergy TikTok are a separate program. Keep them off this workflow.
- Every short links to its full episode in the caption and in the description.
- Every YouTube Short gets Related video set to the full episode, monetization on with Shorts Feed ads On, and a slot in the existing "How Bout Wow Shorts" playlist.
- The batch stays about 50/50 between Gavin-led and Newbear-led shorts. A mostly Gavin batch has already been rejected.
- No emojis. No em dashes.

## 14. State file

`state/processed.json` in this repo is the list of full-episode video IDs already cut. Skip any ID in that file. Keep a local copy at `/workspace/hbw_shorts_auto/processed.json` in sync. A daily new-episode check reads that local path. The standing check time is 11:00 AM CT.

After Muse cuts an episode, add: `video_id`, `url`, `title`, `date` (`YYYY-MM-DD`), `status`, and `shorts_dir` (the `shorts/<YYYYMMDD>_<video_id>/` path in this repo). After Save-Oh posts, add one object per short: `title`, `file`, `asset_id`, `tiktok_post_id`, `tiktok_status`, `youtube_post_id`, `youtube_status`, `youtube_video_id`, `youtube_url`, `tiktok_url`. Copy the file to a dated `.bak` before editing it.

These episodes are already handled. Skip them even if `state/processed.json` is missing on a fresh clone:

| video_id | date |
| --- | --- |
| `FlyUZFwkeyU` | 2026-11-30 |
| `ztxRJW0MaGk` | 2026-12-01 |
| `Uzgs2CzwaGA` | 2026-12-02 |
| `JNWV59Pac7Y` | 2026-12-08 |
| `pnIvjle0bSc` | 2026-12-10 |
| `XoYqPmQSXx0` | 2026-12-11 |

## 15. Known pitfalls

- Blank TikTok covers. Fix them with `fps=30:start_time=0` and require `cover_check.py` to pass (section 8).
- Clipped first or last words, or a stray leading "So" or "point". Run `verify.py` on the exact cut ranges.
- A gap into the sponsor read of 0.15 s or more. A 0.3 s gap has already been rejected. Measure it.
- A mostly Gavin batch. Hold the 50/50 split while picking.
- A stale crop after Gavin moves in the frame. His x position changes between episodes. Measure it again.
- Whisper dropping a chunk of audio. Rerun that range with overlapping windows and merge with `union.py`.
- The wrong channel selected in YouTube Studio. Confirm How Bout Wow before changing anything.
- A folder named `out`, `build`, or `dist`. Those get wiped. Use `/workspace/shorts_<YYYYMMDD>/`.
- Posting a How Bout Wow short to the saveonbusinessenergy account.
- Leaving Instagram checked in the Facebook composer. Uncheck it.
- The Nov 30 to Dec 2 shorts put `saveonbusinessenergy.com` on screen. That footer is retired. Speak only the contact line from the episode you are cutting. The template footer is howboutwow.com.

## 16. Start-to-finish checklist

Muse:

- [ ] A new full episode is found, and its video ID is not in section 14 or `state/processed.json`
- [ ] `/workspace/shorts_<date>/` exists, the video was downloaded (picture and audio), and the wavs are made
- [ ] The transcript is merged and kept as `transcript.txt` in the working folder
- [ ] Host sides and crop boxes are verified on this episode's stills
- [ ] The sponsor read is Gavin's live read, it includes the contact info he said, and it stops before any savings line
- [ ] 4 moments are picked (2 Gavin, 2 Newbear), or the count Gavin asked for, and each one passed the audio gate
- [ ] Pieces are snapped and verified, `clips.json` is written, and the shorts are rendered at 1080x1920, 30 fps
- [ ] QA gates A through H pass, `cover_check.py` returns PASS, and the speaker table has zero violations
- [ ] `CAPTIONS.md` and `NOTES.md` are written (no em dashes, no emojis, full episode link, sponsor line)
- [ ] The mp4s, captions, and notes are committed under `shorts/<YYYYMMDD>_<video_id>/`
- [ ] `state/processed.json` is updated
- [ ] The full episode download and the wavs are not in the commit

Save-Oh:

- [ ] Gavin approved the batch, or an authorized routine covers it
- [ ] TikTok and YouTube are posted or scheduled from the committed files
- [ ] The Facebook Reel is on "Gavin TheGeneral Dawson", with Instagram unchecked
- [ ] YouTube Studio is done for each Short: Related video is the full episode, the Short is in "How Bout Wow Shorts", and Shorts Feed ads are On
- [ ] Any scheduled Short has a follow-up that finishes the Studio checklist
- [ ] Gavin has the links for what went out
