# How Bout Wow shorts: process used for the Nov 30 episode (approved by Gavin)

## Source
- Cut from the ACTUAL episode video, never audio only. Nov 30 source was the YouTube upload (https://youtu.be/FlyUZFwkeyU), pulled at 1080p with yt-dlp.
- Transcribed with faster-whisper (word timestamps) to find moments and to time captions.

## Picking moments (4 per episode)
- Pick standalone hot takes that make sense with no setup. Each one should land on one clear, quotable claim, plus a reaction from the other host if there is one.
- Nov 30 picks and their on-screen hooks:
  1. "THEY MADE JOE MILTON LOOK LIKE AN ALL-PRO"
  2. "ALL WITTEN DOES IS WIN"
  3. "WHY ARE YOU IN SHOTGUN ON 4TH-AND-1?"
  4. "MORE LIKELY THEY GO 0-5 THAN 3-2"
- The hook comes from the strongest line in the clip, rewritten as a short all-caps claim or question of 2 lines, about 22 characters or less per line.

## Gavin's rules (from his feedback)
- 9:16 vertical at 1080x1920, with burned-in captions.
- 40-60 seconds of content, plus a sponsor read of about 5 seconds.
- Open RIGHT on the point: no leading "um", breath or dead air. Gavin flagged a 1+ second "um" opening on clip 4, so I trimmed every in-point to land on the first real word. Check the first 3 seconds of every short.
- Crop on whoever is speaking. When the other host has a good reaction, stack both hosts vertically (speaker on top, reactor below) for that stretch, then go back to the single crop.
- Make the cut from the content into the sponsor read tight: a hard cut with no gap, using only 0.04s audio fades to avoid clicks. Gavin asked to tighten my first version, which had a 0.3s gap.
- The sponsor read has to include the contact he says on the show. For USA Energy Partners, the tag is pulled from the episode's own live read (about 8s): "Business owners let USA Energy Partners wow you on your power bill. Email Chris at usaenergypartners.com." Pull the read from each new episode, and if he says something different, use his words.
- No unverified URLs on screen. Show only what he actually said, or howboutwow.com, which is verified.
- Language: clip 2 had "bullshit" uncut. Decide on muting or bleeping per platform.

## Look
- Background is navy (#081020), with gold (#D4AF5A) and white accents.
- Hook text sits at the top in Bebas Neue at 64-72px, white. A small "HOW BOUT WOW" label in Liberation Sans Bold goes above it, and a muted footer goes at the bottom.
- Captions: Liberation Sans Bold at 64, white with a 5px black outline. A few words at a time, timed from the whisper word timestamps, placed in the lower-middle area.
- Crop boxes in the 1920x1080 studio frame (Nov 30 layout; recheck if the set changes):
  - Newbear single: (409, 298, 361x498)
  - Gavin single: (1209, 298, 361x498)
  - Stack panels: Newbear (86, 298, 730x500), Gavin (1108, 298, 730x500)
- The YouTube video's audio ran about 0.036s off the MP3, so sync to the video's own audio track.

## Pipeline
- Scripts: build_video_shorts.py (base) and build_v2.py (tighter in-points, no gap, full contact tag), both in this folder.
- Steps: ffmpeg crop/scale, a PIL overlay PNG, a libass .ass caption file, a crossfade into the stack panels, concat with the sponsor clip, then a final export in H.264/AAC.
- QA every short: check the first 3 seconds and last 10 seconds by ear and frame, and confirm the content length is in range.

## Caution
Final renders written to a folder named `out` (or dist/build) get wiped when the computer refreshes. Nov 30's finals in /workspace/shorts_1130_video/out are gone for that reason. Save finished files somewhere like /workspace/shorts_<date>/final/.
