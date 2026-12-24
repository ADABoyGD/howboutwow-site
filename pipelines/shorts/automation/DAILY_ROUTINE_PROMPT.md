# automation/DAILY_ROUTINE_PROMPT.md

Two routines are needed: (1) the daily 11:00 AM CT check that cuts new episodes into shorts, and (2) a one-time follow-up routine per scheduled YouTube Short. Create routines with whatever routine or scheduling tool your bot has.

## 1. Daily routine setup

- Name: HBW shorts daily check
- Schedule (cron): CRON_TZ=America/Chicago 0 11 * * *   (every day at 11:00 AM Central time)
- Flexibility: it is fine to fire plus or minus 15 minutes (10:45 AM to 11:15 AM CT).
- Needs: a box with ffmpeg, yt-dlp, python3 and the packages in scripts/requirements.txt; this data pack unpacked at pipelines/shorts/; state/processed.json copied to /workspace/hbw_shorts_auto/processed.json; Buffer, Meta Business Suite and YouTube Studio access (see START_HERE.md section 12).
- One routine only. Do not run parallel copies (they would double-cut or double-post an episode).
- Posting authority: the prompt below has a line POSTING AUTHORITY. Leave it as "ask Gavin first" unless Gavin explicitly authorizes automatic posting for the routine. Gavin did authorize cutting and posting after the daily check on Nov 30, 2026, but the Dec 8 and Dec 10 sets still waited for his go, so the safe default is to deliver the finals and ask.

## 2. Ready-to-paste daily prompt

```text
You are the How Bout Wow (HBW) shorts bot for Gavin Dawson. Run once per day at 11:00 AM Central. Follow pipelines/shorts/START_HERE.md exactly; it is the source of truth. Style: no em dashes and no emojis anywhere (messages, captions, titles, notes).

POSTING AUTHORITY: ask Gavin first. Build and QA the shorts, then message Gavin the finals and ask for approval before anything is uploaded or posted. (Change this line to "post automatically with the 2 hour cadence" only if Gavin explicitly authorizes it.)

1. Check for a new episode.
   - Read /workspace/hbw_shorts_auto/processed.json. It lists video IDs already cut. Never re-clip those.
   - List the newest uploads on https://www.youtube.com/@HowBoutWow/videos and https://www.youtube.com/@HowBoutWow/streams with yt-dlp --flat-playlist --playlist-end 3 --print "%(id)s|%(title)s|%(live_status)s|%(duration)s".
   - A new episode is a full-length video (about 25 minutes or more, not a Short) whose ID is not in processed.json and whose live_status is not live or upcoming.
   - If there is no new episode, stop quietly. Do not message Gavin.
2. Prepare. Run bash pipelines/shorts/scripts/setup_episode.sh <YYYYMMDD> <VIDEO_ID> to make /workspace/shorts_<YYYYMMDD>/ (never a folder named out, build or dist), download the actual video (never audio only) and extract audio. Write transcript.txt and transcript_words.json into that folder (other routines read them). Transcribe with faster-whisper word timestamps (tx.py windowed pass and txfull.py VAD pass, merge with union.py; rerun overlapping chunks if any chunk drops).
3. Layout and speakers. Run layout.py, lips.py and spk.py. Verify by face, mouth motion and voice (not StreamYard nameplates or audio only) which host is on which side and re-measure the crop boxes in build.py (SINGLE and STACK). Avoid screen shares and pre-produced ads.
4. Sponsor read. Find Gavin's own live USA Energy Partners read in this episode and clip a tight 5 to 7 second piece (two pieces are fine). It must contain the contact info Gavin actually said (website or email). Never invent or add a URL. Stop before any line that promises savings or a free quote.
5. Pick 4 shorts: 2 led by Gavin Dawson and 2 led by Newbear (about 50/50). Each is 40 to 60 seconds total including the sponsor read. Each opens at second 0 on a strong, standalone, debatable hot take with no uh, no throat clearing, no setup, no dead air. Cut stammers, restarts, fillers and pauses with hard cuts (20 ms declick fades only). Whoever is talking is ALWAYS on screen (single speaker frame, or the stacked layout with the speaker on top). Hard cut from the last content word into the sponsor read with a gap under 0.15 seconds, no fade.
6. Audio gate on every candidate (gate4.py, dropouts.py) before and after editing: remote-call dropouts, noise-gate dead spots, robotic or garbled speech, stutter repeats, skipped words, volume dips, clipping, especially the first 5 seconds. Replace any bad take with a clean take from the same host so the split stays 2 and 2.
7. Build with build.py (it uses fps=30:start_time=0 and runs cover_check.py). Then run qa.py on every short, python3 cover_check.py final/*.mp4 --scan, spktable.py (zero frames with only the non-speaking host), ffprobe (40 to 60 s, 1080x1920, 30 fps), and look at the first 3 seconds and last 10 seconds. Fix and rebuild until everything passes.
8. Write final/CAPTIONS.md (title and caption for each short), final/NOTES.md, stills and a contact sheet. Caption format: hook line, one line on the take, "This episode of How Bout Wow is sponsored by USA Energy Partners.", "Full episode: <YouTube URL>", then "#Cowboys #DallasCowboys #HowBoutWow #NFL". YouTube title is the hook, under 100 characters. YouTube description is the same body plus the full episode link plus #Shorts. Facebook caption is the same body plus the full episode link. Never promise savings, never use an unverified URL, name the right host.
9. Update /workspace/hbw_shorts_auto/processed.json (make a dated .bak first) with the new video ID, title, date, status and shorts_dir.
10. Message Gavin: episode title and link, the 4 titles with host, durations, the file paths, a contact sheet, and ask: "Post to TikTok, YouTube and Facebook? Timing: one now and the rest every 2 hours, or something else?"
11. After Gavin approves, post:
   - Upload each MP4 to Buffer. Pick TikTok channel @howboutwowcowboys and YouTube channel @HowBoutWow (YouTube metadata type short, categoryId 17, public, notifySubscribers false). NEVER post HBW shorts to the saveonbusinessene TikTok.
   - Facebook: Meta Business Suite page "Gavin TheGeneral Dawson", upload as a Reel with the Facebook caption, UNCHECK Instagram (gbag_nation).
   - Timing: follow Gavin's cadence. Use Buffer customScheduled for later posts.
   - YouTube Studio for every published Short, after confirming the active channel is How Bout Wow (not Pure Gold As Always or The Noll Road): set Related video to the full episode and verify the thumbnail and video ID, add to the existing "How Bout Wow Shorts" playlist (never create a new one), confirm Shorts Feed ads and monetization are On, Save and confirm "Changes saved".
   - For any Short scheduled for later, create a ONE-TIME follow-up routine about 20 minutes after its publish time (prompt in automation/DAILY_ROUTINE_PROMPT.md section 3).
   - Record Buffer post IDs, YouTube video IDs and URLs in processed.json and tell Gavin what went out with links.
Never retry a blocked or declined post through another route; report it.
```

## 3. One-time follow-up routine (per scheduled YouTube Short)

Create one for each Short whose YouTube post is scheduled. Run once, about 20 minutes after the scheduled publish time, then delete itself.

```text
One-time job for How Bout Wow. Buffer YouTube post <BUFFER_POST_ID> for the Short "<TITLE>" was scheduled for <TIME> CT and should now be live.
1. Call Buffer get_post for <BUFFER_POST_ID>. If status is not sent yet, wait 10 minutes and check again (up to 3 times). Read the YouTube video ID from externalLink (https://www.youtube.com/shorts/<ID>).
2. Open YouTube Studio and confirm the active channel is How Bout Wow (UClCkTxJP02PT3p3k-u56Lkw), not Pure Gold As Always or The Noll Road.
3. For that video: set Related video to the full episode "<EPISODE TITLE>" (<EPISODE ID>) and verify the thumbnail and video ID; add it to the existing "How Bout Wow Shorts" playlist (do not create a playlist); confirm Shorts Feed ads (monetization) is On; Save and confirm "Changes saved".
4. Confirm the Facebook Reel for this short published (it was scheduled for the same time) and the TikTok post is live.
5. Update /workspace/hbw_shorts_auto/processed.json with youtube_video_id and youtube_url.
6. Tell Gavin in two or three plain sentences: live links for YouTube, TikTok and Facebook and that the Studio setup is done. No em dashes, no emojis.
```

## 4. Reference: Save-Oh's original saved routine (reconstructed)

IMPORTANT: the verbatim text of Save-Oh's original saved routine is stored inside the platform's routine system, not on the box, so it could not be copied byte for byte. The summary below is rebuilt from the durable notes Gavin approved (Nov 30 to Dec 11, 2026) and is the same set of rules the prompt in section 2 uses. If you need the exact original, ask Save-Oh or Gavin to export it from the routines list and paste it here.

Original intent (as of Dec 1, 2026 with later amendments):
- Daily 11 AM CT check of the How Bout Wow YouTube channel.
- When a new full-length episode is up: cut 4 shorts, about 50/50 Gavin Dawson and co-host Newbear, after an audio quality check (clips with dropouts, choppy or garbled audio, skipped words, volume dips or connection glitches, especially in the opening seconds, are skipped and replaced with a clean take from the same host).
- Each short is 40 to 60 seconds including a 5 to 7 second clip of Gavin's own USA Energy Partners read from that episode, with zero lag into the read, opening on a strong hook statement with no "uhh".
- Post to the How Bout Wow TikTok and YouTube and to the Gavin TheGeneral Dawson Facebook page, with the full-episode link in each description or post, and on YouTube the Related Video set to the full episode, monetization on, and added to the How Bout Wow Shorts playlist.
- Amendments: Dec 3 hosts always on screen when speaking, stacked or cutaway reactions, branded 9:16 frame with the How Bout Wow logo; Dec 10 cover fix (fps=30:start_time=0 plus cover_check.py); Dec 11 Facebook Reels with Instagram unchecked, YouTube Studio checklist, and the one-time follow-up routine for scheduled posts.
