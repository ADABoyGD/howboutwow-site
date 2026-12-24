# scripts/README.md

All scripts are the working Dec 11, 2026 versions (the ones that produced the Dec 11 shorts). Run them from the EPISODE folder /workspace/shorts_<YYYYMMDD>/ (setup_episode.sh copies them there and patches the paths). Verified Dec 12: setup_episode.sh plus build.py in a fresh folder rebuilt the Dec 11 Newbear short byte for byte the same size as the original (17,109,881 bytes) and cover_check.py PASSED.

## Setup
- setup_episode.sh <YYYYMMDD> <VIDEO_ID>: creates the episode folder with final/ and work/, copies scripts, face model and brand files, patches hard coded paths (build.py, qa.py, snap.py point to /workspace/shorts_<date>; brand/assets.py reads the avatar from brand/avatar900.jpg), downloads the video with yt-dlp (never audio only) and makes ep16k.wav and ep48k.wav. SKIP_DL=1 only sets up files.
- requirements.txt: tool and package versions used.

## Core build and gates
- build.py: THE renderer. Usage: python3 build.py clips.json [clip numbers]. Reads clips.json (clips with pieces [start,end,layout], hook text with | for line break, caption words; plus the sponsor spec with pieces or start/end/layout). Renders final/short<n>_<slug>.mp4 at 1080x1920, 30 fps. Contains the TikTok cover fix (fps=30:start_time=0 on every source input), the crop boxes (SINGLE and STACK dicts, ADJUST PER EPISODE), hard cuts with 20 ms audio fades, ASS captions, loudnorm, then runs cover_check.py and aborts if frame 0 is blank. Writes work/meta<n>.json (segments, cues, content_end).
- cover_check.py: TikTok cover gate. python3 cover_check.py final/*.mp4 [--scan]. PASS means frame 0 shows the speaker video and the hook text; --scan also lists later flat (blank) panel frames. Exit code 1 on failure.
- qa.py: final-file QA. Usage: python3 qa.py final/shortN_slug.mp4 work/metaN.json qN (tag must be q plus the clip number). Reports duration, video stream, content seconds, sponsor seconds, gap between last content word and the sponsor read, junction silences, abrupt dropouts, level dips, clipping percent, mean word confidence, low-confidence words, repeated words, first 3 seconds words, last content words, sponsor words, ref_match against the intended text, and saves frames from the first 3 s and last 10 s to work/fr_qN_*.png. Writes work/qa_qN.json. It imports dropouts.py and reads clips.json.
- gate4.py: audio quality gate for a SOURCE range before you use it. Usage: python3 gate4.py TAG=START-END [TAG2=START-END ...] (seconds in the episode, for example G_bill=110-200 SP=37-49). Dense overlapping faster-whisper transcription (10 s windows, 3 s step, most central copy of each word kept) plus level analysis: low-confidence words, repeats, mid-phrase gaps, in-word dead spots, clipping, level dips, first 5 seconds. Writes gate4_TAG.json whose words are also used to time captions. Env THR sets CPU threads.
- dropouts.py: abrupt dropout detector (near-silent run of 30 to 400 ms entered and left by a big level jump). Usage: python3 dropouts.py ep16k.wav [START-END ...].
- verify.py: transcribes EXACT cut ranges to confirm first and last words. Usage: python3 verify.py small.en START-END [START-END ...]. Use before building to catch clipped or stammered edges.
- snap.py: finds the quietest 5 ms point inside a range to snap a cut. Usage: python3 snap.py A-B. It reads ep48k.wav (path patched by setup).

## Analysis and transcripts
- tx.py: windowed whisper pass (8 s windows, 6 s step), python3 tx.py START END TAG -> tr_TAG.json. Run 3 ranges (a, b, c) in parallel.
- txfull.py: VAD whole-range whisper pass, python3 txfull.py START END TAG -> trf_TAG.json. Run 2 ranges (a, b).
- union.py: merges trf_[ab] and tr_[abc] per 5 s block into transcript_words.json, transcript.txt and rough_u.txt with [N]/[G]/[?] speaker tags. The 1940 in the arange is the episode length in seconds: EDIT IT. Also edit the title and URL header line.
- roughs.py: quick merge of tr_[abc] into rough.txt/transcript.txt with speaker tags (run before union.py; needs act.npy). Edit the episode title and URL header.
- layout.py: samples 1 frame per second and lists non-standard stretches (screen shares, full-screen video) as runs of seconds. Uses frame 300 as the reference; if that moment is not a normal two host frame, change fr[300]. Writes layout.json.
- lips.py: mouth opening per panel at 10 fps with mediapipe (needs face_landmarker.task in the folder). Usage: python3 lips.py START END out.json. The panel boxes P in the file assume Newbear LEFT, Gavin RIGHT in a 960x540 view; swap or edit if the sides or positions differ. Run two halves in parallel, then merge:
    python3 - <<'PY'
    import json
    r=json.load(open('lips_a.json'))['rows']+json.load(open('lips_b.json'))['rows']; r.sort(key=lambda x:x[0])
    json.dump({'cols':['t','nb','gd'],'rows':r},open('lips_full.json','w'))
    PY
- spk.py: turns lips_full.json into act.npy (normalized rolling lip activity) and provides who(a,b) -> N, G or ?. Needed by roughs.py, union.py and spktable.py.
- spkmap.py: per-2-second speaker map for a range. Usage: python3 spkmap.py START END [STEP].
- spktable.py: per-second table of who is speaking versus who is on screen for a built short, listing VIOLATIONS. Usage: python3 spktable.py work/metaN.json.
- croptest.sh: grabs sample frames, crops Gavin and Newbear windows, and draws candidate boxes into work/croptest.jpg so you can calibrate the crop x values. Edit the timestamps and x values.
- poll.sh: example loop that polls the HBW /videos and /streams tabs for an ID not in the KNOWN list (edit KNOWN and the stop time).

## Clip specs
- mkspec.py: the Dec 11 spec writer, an example to copy. It hand-cleans the caption text for each piece, times the words from gate4_*.json files, and writes clips.json with clips and the sponsor (2 pieces). Edit the piece lists G (Gavin) and N (Newbear), SP (sponsor), hooks and slugs.
- mkclips.py: the earlier generic version. Reads clips_spec.json (list of clips with pieces, text, tags) and sponsor_spec.json and writes clips.json. Examples are in examples/dec10_four_shorts/.
- HBW_SHORTS_PROCESS.md: the original Nov 30 process notes (older rules, kept for history; where it conflicts with START_HERE.md, START_HERE.md wins).

## brand/
- assets.py: generates the frame (background, logo, hashtags, footer) and the foreground overlays: fg_single(who, hook) and fg_stack(top, hook). Importing it also rebuilds logo_rgba.png from avatar900.jpg. Fonts are loaded from the system paths at the top (Oswald variable font, Liberation Sans Bold); copies are in assets/fonts/. Run python3 assets.py to rebuild bg.png and demo overlays.

## legacy/ (reference only, do not use for new work)
- build_video_shorts.py, build_v2.py: Nov 30 first builders (no cover fix, no branded frame).
- build_brand.py: Dec 2 demo of the branded frame.
- build_dec8_style_single_sponsor_piece.py and build_dec10_gavin_x1212.py: Dec 8 and Dec 10 builds with Gavin crop x=1212 and a single sponsor piece (already includes the cover fix).
- hbw_build_PRE_COVERFIX.py and hbw_qa.py: the Dec 2 era builder BEFORE the cover fix, kept so you can see the difference (it lacks fps=30:start_time=0).

## Paths to adjust for a new episode
1. ROOT in build.py (setup does it), qa.py and snap.py paths (setup does it).
2. SINGLE and STACK crop boxes in build.py, and the P boxes in lips.py if the layout moved.
3. Episode length in union.py; episode title and URL in roughs.py and union.py headers.
4. Piece lists, hooks and slugs in your clip spec (copy mkspec.py).
5. Whisper ranges for tx.py and txfull.py (split by the episode length).
