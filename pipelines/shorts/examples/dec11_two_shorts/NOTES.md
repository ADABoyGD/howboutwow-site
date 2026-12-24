# HBW shorts Dec 11, 2026 (XoYqPmQSXx0)
Episode: "Breaking: Cowboys Not Interested In Bill Belichick" https://youtu.be/XoYqPmQSXx0 (32:16), new Dec 11 episode (newest on @HowBoutWow videos tab; nothing newer on streams).
Request: 2 shorts (1 Gavin, 1 Newbear) for socials. NOT posted, scheduled or uploaded anywhere.
Resumed from the interrupted 11 AM routine: download, transcripts, lip activity (act.npy), audio gates were already done; no finals had been built.
Layout: Newbear left panel, Gavin right panel. Gavin sits further right this episode: SINGLE gd x=1278, STACK gd x=1108 (build.py). Routine's original builder kept as build_routine_partial.py.
Avoid: 0:52-1:50 screen share of the Russini report; 17:22-19:02 pre-produced USA Energy Partners ad.
Builder: build.py with fps=30:start_time=0 on every source input, cover_check.py run inside the build and again with --scan (frame 0 + all frames): both PASS, flat_panel_frames [].

Sponsor read (Gavin, opening of this episode, his own voice on camera), used in 2 pieces, 6.13 s total:
  0:37.92-0:41.08 "Brought to you by USA Energy Partners." + 0:45.33-0:48.30 "Email Chris at USAEnergyPartners.com."
  Skipped the middle "for a free no-obligation quote on your commercial electricity needs" (makes the read 10.4 s, over the 5-7 s target, and keeps quote/no-cost wording off HBW socials).
  Closing read at 31:59 ("Thanks so much to USA Energy Partners for sponsoring this podcast") is only ~3 s and has no contact line, so not used.

Short 1 (Gavin) short1_gavin_kellen_moore_for_dak.mp4  47.65 s (content 41.52 + read 6.13)
  Source 13:08.5-13:57.7, 12 pieces, layouts gd single + sgd stack (Newbear dimmed below) for the static/motion lines.
  Cut: "He doesn't want to" restart, "He" stammer, "so, so" restart, "I I" before "I want him as an OC", "find... a" pause, filler before "whether".
  Note: "Dak Prescott's got 11 years" is a slightly swallowed "Dak Pres..." in the audio; caption reads Dak Prescott's.
Short 2 (Newbear) short2_newbear_nobody_wants_belichick.mp4  54.24 s (content 48.11 + read 6.13)
  Source 3:55.3-4:57.6, 8 pieces, layouts nb single + snb stack (Gavin dimmed below).
  Cut: "I mean, I I", "And beyond Saturday versus Sunday" tangent, "you know" before "that Belichick isn't", "He He" stammer, "public relations/napkin" aside, "Like, I mean" before the genius line.

QA (qa.py, small.en windowed + level analysis): no abrupt dropouts, no level dips, 0% clipping, mean word conf 0.93/0.94.
  Content-to-read gap 0.095 s / 0.015 s (hard cut, under 0.15 s). Junction silences all <= 0.165 s.
  Windowed transcript shows a few doubled words at window edges; single-pass recheck of those spots on the final MP4 reads clean.
  ffprobe: 1080x1920, 30 fps, h264 + aac 48 kHz stereo, faststart.
Stills: final/stills/*.jpg (frame 0 + mid-frame of every piece), contact sheet final/stills/contact_sheet.jpg.
