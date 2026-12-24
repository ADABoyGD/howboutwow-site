#!/usr/bin/env python3
"""v2 shorts: tighter openings, no gap into sponsor, full contact tag."""
from __future__ import annotations

import importlib.util
import json
import re
import subprocess
from pathlib import Path

spec = importlib.util.spec_from_file_location(
    "b", "/workspace/shorts_1130_video/build_video_shorts.py"
)
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)

# Tight transitions: no gap, very short edge fades only (avoid clicks)
b.GAP = 0.0
b.FADE_IN = 0.04
b.FADE_OUT = 0.04

LAG = b.LAG
OUT = b.OUT
ASSETS = b.ASSETS / "v2"
ASSETS.mkdir(exist_ok=True)

# Original mp3 times used in v1
OLD = {
    1: 208.00,
    2: 289.45,
    3: 1650.40,
    4: 2408.20,
}

# New in-points (mp3 time). Ends unchanged.
CLIPS = []
for clip in b.CLIPS:
    c = dict(clip)
    if c["num"] == 1:
        c["start"] = 208.00  # already lands on "And it's easy pickings"
        c["trim_note"] = "No trim. Already opens on the point: 'And it's easy pickings for a guy like Joe freaking Milton.'"
    elif c["num"] == 2:
        c["start"] = 289.92  # first energy of "Why though?"
        c["trim_note"] = "Trimmed 0.47s of silence after 'New Bear' so the first frame lands on 'Why though?'"
    elif c["num"] == 3:
        c["start"] = 1650.92  # after leftover "like" + pause
        c["trim_note"] = "Trimmed 0.52s, dropping a leftover 'like' and the pause, so it opens on 'It just seems like so much of the fan base...'"
    elif c["num"] == 4:
        c["start"] = 2410.08  # "I think at 9-8"
        c["trim_note"] = "Trimmed 1.88s of a leading 'um' / hesitation so the first frame and word land on 'I think at 9-8, he's probably staying.'"
    CLIPS.append(c)

# Sponsor: include the contact close. End in the silence after ".com", before "Yeah".
SPONSOR = {"start": 103.40, "end": 111.50}

# Sponsor word times (mp3) for captions. ".com" held to the end of the word + a hair.
SPONSOR_CUES = [
    (103.52, 105.12, "Business owners let USA"),
    (105.12, 106.82, "Energy Partners wow you"),
    (106.82, 108.14, "on your power bill."),
    (108.14, 109.30, "Email Chris at"),
    (109.30, 111.40, "usaenergypartners.com"),
]


def ass_time(t: float) -> str:
    if t < 0:
        t = 0
    h = int(t // 3600)
    m = int((t % 3600) // 60)
    s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def parse_ass_time(s: str) -> float:
    h, m, rest = s.split(":")
    return int(h) * 3600 + int(m) * 60 + float(rest)


def rewrite_ass_v2(clip: dict, dest: Path, content_dur: float):
    """Shift v1 content cues to the new in-point; append full sponsor captions with no gap."""
    src = Path(f"/workspace/shorts_1130_video/assets/short{clip['num']}.ass")
    if not src.exists():
        # fallback to previous shorts folder
        src = Path(f"/workspace/shorts_1130/assets/short{clip['num']}.ass")
    old_start = OLD[clip["num"]]
    new_start = clip["start"]
    shift = old_start - new_start  # add to old relative times

    header = f"""[Script Info]
Title: HBW Short {clip['num']} v2
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Liberation Sans,64,&H00FFFFFF,&H000000FF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,5,0,8,50,50,1710,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = [header]
    sponsor_re = re.compile(
        r"Business owners|Energy Partners wow|on your power bill", re.I
    )
    for ln in src.read_text().splitlines():
        if not ln.startswith("Dialogue:"):
            continue
        # Dialogue: 0,start,end,Style,,0,0,0,,text
        parts = ln.split(",", 9)
        if len(parts) < 10:
            continue
        text = parts[9]
        if sponsor_re.search(text):
            continue
        # polish already applied in v1 file; keep extra polish
        text = text.replace("3 and 2 new bear.", "3 and 2, New Bear.")
        text = text.replace("I think at nine and eight.", "I think at 9-8.")
        st = parse_ass_time(parts[1]) + shift
        en = parse_ass_time(parts[2]) + shift
        if en <= 0.02:
            continue
        if st < 0:
            st = 0.0
        # don't let content captions run into the sponsor
        if st >= content_dur - 0.01:
            continue
        en = min(en, content_dur)
        if en - st < 0.08:
            continue
        lines.append(
            f"Dialogue: 0,{ass_time(st)},{ass_time(en)},Default,,0,0,0,,{text}\n"
        )

    # Sponsor captions start immediately at content_dur (no gap)
    for abs_s, abs_e, text in SPONSOR_CUES:
        st = content_dur + (abs_s - SPONSOR["start"])
        en = content_dur + (abs_e - SPONSOR["start"])
        lines.append(
            f"Dialogue: 0,{ass_time(st)},{ass_time(en)},Default,,0,0,0,,{text}\n"
        )

    dest.write_text("".join(lines))
    return dest


def build_one_v2(clip, raw_s: Path):
    print(f"\n===== V2 SHORT {clip['num']}  {clip['slug']} =====")
    print("  ", clip["trim_note"])
    overlay = b.ASSETS / f"overlay_{clip['slug']}.png"
    if not overlay.exists():
        b.make_overlay(clip["hook"], overlay)

    raw_c = ASSETS / f"raw_c{clip['num']}.mp4"
    print("  cutting content...")
    cdur = b.extract_segment(clip["start"], clip["end"], raw_c)
    print(f"  content dur {cdur:.3f}s")

    ass = ASSETS / f"short{clip['num']}_v2.ass"
    rewrite_ass_v2(clip, ass, cdur)

    stack_at = None
    if clip["stack_at"] is not None:
        stack_at = clip["stack_at"] - clip["start"]
        if stack_at < 0.5:
            stack_at = None
        else:
            print(f"  stack fades in at {stack_at:.2f}s of content")

    laid_c = ASSETS / f"laid_c{clip['num']}.mp4"
    laid_s = ASSETS / f"laid_s{clip['num']}.mp4"
    print("  rendering content layout...")
    b.render_layout_video_only(raw_c, overlay, clip["speaker"], stack_at, laid_c)
    print("  rendering sponsor layout...")
    b.render_layout_video_only(raw_s, overlay, "gd", None, laid_s)

    # Hard cut, no gap card
    cat_v = ASSETS / f"cat_v{clip['num']}.mp4"
    print("  concatenating video (hard cut, no gap)...")
    b.concat_mp4([laid_c, laid_s], cat_v)

    wav_c = ASSETS / f"a_c{clip['num']}.wav"
    wav_s = ASSETS / f"a_s.wav"
    b.extract_audio(raw_c, wav_c, fade=True)
    if not wav_s.exists():
        b.extract_audio(raw_s, wav_s, fade=True)
    wav_cat = ASSETS / f"a_cat{clip['num']}.wav"
    b.concat_wav([wav_c, wav_s], wav_cat)

    muxed = ASSETS / f"mux_{clip['num']}.mp4"
    b.run(
        [
            "ffmpeg", "-y", "-i", str(cat_v), "-i", str(wav_cat),
            "-map", "0:v", "-map", "1:a",
            "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest",
            str(muxed),
        ],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )

    captioned = ASSETS / f"cap_{clip['num']}.mp4"
    ass_esc = str(ass).replace("\\", "/").replace(":", "\\:")
    print("  burning captions...")
    try:
        subprocess.check_call(
            [
                "ffmpeg", "-y", "-i", str(muxed),
                "-vf", f"ass='{ass_esc}'",
                "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
                "-pix_fmt", "yuv420p", "-c:a", "copy",
                str(captioned),
            ],
            stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
        )
    except subprocess.CalledProcessError as e:
        print((e.stderr or b"").decode("utf-8", "replace")[-3000:])
        raise

    final = OUT / f"short{clip['num']}_{clip['slug']}_v2.mp4"
    print("  loudnorm...")
    b.loudnorm_file(captioned, final)
    dur = b.ffprobe_duration(final)
    sdur = b.ffprobe_duration(raw_s)

    mid_t = min(max(8.0, cdur * 0.25), cdur - 1.0)
    # sponsor contact cue: usaenergypartners.com starts at content_dur + (109.30-103.40)
    contact_t = cdur + (109.30 - SPONSOR["start"]) + 0.6
    mid_path = OUT / f"short{clip['num']}_{clip['slug']}_v2_frame.png"
    sp_path = OUT / f"short{clip['num']}_{clip['slug']}_v2_sponsor_frame.png"
    b.extract_frame(final, mid_t, mid_path)
    b.extract_frame(final, contact_t, sp_path)

    rec = {
        "num": clip["num"],
        "slug": clip["slug"],
        "mp4": str(final),
        "mid_frame": str(mid_path),
        "sponsor_frame": str(sp_path),
        "wh": "1080x1920",
        "content_start": clip["start"],
        "content_end": clip["end"],
        "content_dur": cdur,
        "sponsor_dur": sdur,
        "gap": 0.0,
        "total_dur": dur,
        "trim_note": clip["trim_note"],
        "layout": (
            f"single {clip['speaker'].upper()} then stack @ {stack_at:.2f}s"
            if stack_at is not None
            else f"single {clip['speaker'].upper()} throughout"
        ),
        "hook": clip["title_plain"],
        "contact_t": contact_t,
    }
    print(f"  FINAL 1080x1920  dur={dur:.2f}s  content={cdur:.2f}s  sponsor={sdur:.2f}s")
    return rec


def main():
    raw_s = ASSETS / "raw_sp.mp4"
    print("cutting extended sponsor...")
    sdur = b.extract_segment(SPONSOR["start"], SPONSOR["end"], raw_s)
    print(f"  sponsor dur {sdur:.3f}s")
    report = []
    for clip in CLIPS:
        report.append(build_one_v2(clip, raw_s))
    (OUT / "build_report_v2.json").write_text(json.dumps(report, indent=2))
    print("\nDONE v2")
    for r in report:
        print(f"  {r['mp4']}  {r['total_dur']:.2f}s")


if __name__ == "__main__":
    main()
