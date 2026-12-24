#!/usr/bin/env python3
"""Build 4 vertical 9:16 captioned video shorts from the HBW episode."""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path("/workspace/shorts_1130_video")
PREV = Path("/workspace/shorts_1130")
OUT = ROOT / "out"
ASSETS = ROOT / "assets"
OUT.mkdir(exist_ok=True)
ASSETS.mkdir(exist_ok=True)

EPISODE = ROOT / "episode.mp4"
LAG = 0.0362  # video_time = mp3_time + LAG (from cross-correlation)

# Layout
W, H = 1080, 1920
HOOK_H = 200
CAP_H = 232
VID_H = H - HOOK_H - CAP_H  # 1488
STACK_PH = 740
STACK_DIV = 8  # 740+8+740=1488
SINGLE_W, SINGLE_H = 361, 498
STACK_CW, STACK_CH = 730, 500

# Source crops (x, y, w, h) in the 1920x1080 episode
NB_SINGLE = (409, 298, SINGLE_W, SINGLE_H)
GD_SINGLE = (1209, 298, SINGLE_W, SINGLE_H)
NB_STACK = (86, 298, STACK_CW, STACK_CH)
GD_STACK = (1108, 298, STACK_CW, STACK_CH)

NAVY = (8, 16, 32)
NAVY2 = (14, 28, 52)
GOLD = (212, 175, 90)
WHITE = (255, 255, 255)
SILVER = (196, 206, 220)
MUTED = (150, 164, 184)

FONT_BEBAS = "/usr/share/fonts/truetype/sand-box/google/Bebas Neue/BebasNeue-Regular.ttf"
FONT_ANTON = "/usr/share/fonts/truetype/sand-box/google/Anton/Anton-Regular.ttf"
FONT_LIB_BOLD = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
FONT_LIB = "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"

GAP = 0.30
FADE_IN = 0.10
FADE_OUT = 0.08
STACK_FADE = 0.35

SPONSOR = {"start": 103.40, "end": 108.26}  # mp3 times

CLIPS = [
    {
        "num": 1,
        "slug": "milton-all-pro",
        "start": 208.00,
        "end": 261.35,
        "hook": "THEY MADE JOE MILTON\nLOOK LIKE AN ALL-PRO",
        "title_plain": "They Made Joe Milton Look Like an All-Pro",
        "speaker": "gd",  # single-speaker crop when not stacked
        "stack_at": 237.24,  # Newbear reacts: "play your guys" through "keep his job"
    },
    {
        "num": 2,
        "slug": "witten-does-is-win",
        "start": 289.45,
        "end": 337.62,
        "hook": "ALL WITTEN DOES\nIS WIN",
        "title_plain": "All Witten Does Is Win",
        "speaker": "nb",
        "stack_at": None,  # Gavin mostly looking down; no strong reaction
    },
    {
        "num": 3,
        "slug": "shotgun-fourth-and-one",
        "start": 1650.40,
        "end": 1706.185,
        "hook": "WHY ARE YOU IN SHOTGUN\nON 4TH-AND-1?",
        "title_plain": "Why Are You in Shotgun on 4th-and-1?",
        "speaker": "gd",
        "stack_at": 1699.54,  # Newbear hand-to-mouth through "That's not Shotty's fault"
    },
    {
        "num": 4,
        "slug": "oh-and-five-bye-brian",
        "start": 2408.20,
        "end": 2462.92,
        "hook": "MORE LIKELY THEY GO\n0-5 THAN 3-2",
        "title_plain": "More Likely They Go 0-5 Than 3-2",
        "speaker": "gd",
        "stack_at": 2450.87,  # addresses New Bear; closer "Bye, Brian"
    },
]


def run(cmd, **kw):
    subprocess.check_call(cmd, **kw)


def ffprobe_duration(path):
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "default=nw=1:nk=1", str(path),
        ],
        text=True,
    ).strip()
    return float(out)


def font(path, size):
    return ImageFont.truetype(path, size)


def make_overlay(hook_text: str, path: Path):
    """1080x1920 chrome: hook at top, caption bar at bottom, transparent video well."""
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    def fill_rect(y0, y1, color):
        d.rectangle([0, y0, W, y1], fill=color)

    # Hook bar
    fill_rect(0, HOOK_H, (*NAVY, 255))
    # subtle top gold line
    d.rectangle([80, 10, W - 80, 14], fill=(*GOLD, 255))
    # HOW BOUT WOW
    f_sm = font(FONT_LIB_BOLD, 22)
    label = "HOW BOUT WOW"
    bbox = d.textbbox((0, 0), label, font=f_sm)
    tw = bbox[2] - bbox[0]
    d.text(((W - tw) / 2, 22), label, font=f_sm, fill=(*SILVER, 255))

    # Hook title (2 lines, Bebas)
    lines = hook_text.split("\n")
    f_hook = font(FONT_BEBAS, 72 if max(len(s) for s in lines) <= 22 else 64)
    # measure
    line_sizes = []
    for ln in lines:
        bb = d.textbbox((0, 0), ln, font=f_hook)
        line_sizes.append((bb[2] - bb[0], bb[3] - bb[1]))
    total_h = sum(h for _, h in line_sizes) + (len(lines) - 1) * 0
    y = 48
    # if two lines, start a bit higher
    for ln, (lw, lh) in zip(lines, line_sizes):
        d.text(((W - lw) / 2, y), ln, font=f_hook, fill=(*WHITE, 255))
        y += lh - 4
    # gold underline
    d.rectangle([200, HOOK_H - 10, W - 200, HOOK_H - 6], fill=(*GOLD, 255))

    # Caption bar
    cap_top = HOOK_H + VID_H  # 1688
    fill_rect(cap_top, H, (*NAVY, 255))
    d.rectangle([80, cap_top + 6, W - 80, cap_top + 10], fill=(*GOLD, 255))
    # footer
    f_ft = font(FONT_LIB_BOLD, 18)
    footer = "HOWBOUTWOW.COM"
    bb = d.textbbox((0, 0), footer, font=f_ft)
    tw = bb[2] - bb[0]
    d.text(((W - tw) / 2, H - 36), footer, font=f_ft, fill=(*MUTED, 255))
    d.rectangle([80, H - 10, W - 80, H - 6], fill=(*GOLD, 255))

    img.save(path)
    return path


def rewrite_ass(src_ass: Path, dest: Path, clip: dict):
    """Keep dialogue events; restyle for the new caption-bar position."""
    src = src_ass.read_text()
    dialogues = [ln for ln in src.splitlines() if ln.startswith("Dialogue:")]
    # Small caption polish
    polished = []
    for ln in dialogues:
        ln = ln.replace("3 and 2 new bear.", "3 and 2, New Bear.")
        ln = ln.replace("I think at nine and eight.", "I think at 9-8.")
        polished.append(ln)

    header = f"""[Script Info]
Title: HBW Short {clip['num']}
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
    dest.write_text(header + "\n".join(polished) + "\n")
    return dest


def crop_str(box):
    x, y, w, h = box
    return f"crop={w}:{h}:{x}:{y}"


def layout_filter(speaker: str, stack_at, dur: str, overlay_idx: int, ass_path: Path, with_ass=True):
    """Build a filter_complex that turns a 16:9 input [0:v] + overlay into a 9:16 layout.

    speaker: 'gd' or 'nb' for the single-speaker crop
    stack_at: seconds into THIS input when stack should fade in, or None
    dur: duration string for pad/color (numeric seconds)
    overlay_idx: input index of the chrome PNG
    """
    if speaker == "gd":
        sc = crop_str(GD_SINGLE)
        sname = "GAVIN DAWSON"
    else:
        sc = crop_str(NB_SINGLE)
        sname = "NEWBEAR"

    # drawtext common
    dt_base = (
        f"fontfile={FONT_LIB_BOLD}:fontsize=28:fontcolor=white:"
        f"borderw=0:box=1:boxcolor=0x081020@0.72:boxborderw=8"
    )

    single_chain = (
        f"{sc},scale=1080:{VID_H}:flags=lanczos,setsar=1,"
        f"drawtext={dt_base}:text='{sname}':x=28:y=h-56,"
        f"pad=1080:1920:0:{HOOK_H}:color=0x081020"
    )

    if stack_at is None:
        parts = [f"[0:v]{single_chain}[laid]"]
    else:
        parts = [
            f"[0:v]split=3[src1][src2][src3]",
            f"[src1]{single_chain}[sfull]",
            # stack panels
            f"[src2]{crop_str(NB_STACK)},scale=1080:{STACK_PH}:flags=lanczos,setsar=1,"
            f"drawbox=x=0:y=ih-100:w=iw:h=100:color=0x081020@0.92:t=fill,"
            f"drawtext={dt_base}:text='NEWBEAR':x=28:y=h-68,"
            f"pad=1080:{STACK_PH + STACK_DIV}:0:0:color=0xD4AF5A[nbt]",
            f"[src3]{crop_str(GD_STACK)},scale=1080:{STACK_PH}:flags=lanczos,setsar=1,"
            f"drawbox=x=0:y=ih-100:w=iw:h=100:color=0x081020@0.92:t=fill,"
            f"drawtext={dt_base}:text='GAVIN DAWSON':x=28:y=h-68[gdb]",
            f"[nbt][gdb]vstack=inputs=2,setsar=1[stack]",
            f"[stack]pad=1080:1920:0:{HOOK_H}:color=0x081020[kfull]",
            f"[kfull]format=yuva420p,fade=t=in:st={stack_at:.3f}:d={STACK_FADE}:alpha=1[kfade]",
            "[sfull][kfade]overlay=0:0:format=auto[laid]",
        ]

    parts.append(f"[laid][{overlay_idx}:v]overlay=0:0:format=auto[chromed]")
    if with_ass:
        # escape path for ffmpeg
        ass = str(ass_path).replace("\\", "/").replace(":", "\\:")
        parts.append(f"[chromed]ass='{ass}'[outv]")
        vlabel = "[outv]"
    else:
        parts.append("[chromed]copy[outv]")
        vlabel = "[outv]"

    return ";\n".join(parts), vlabel


def extract_segment(mp3_start, mp3_end, dest: Path):
    """Accurate cut from the episode at the aligned video time."""
    vs = mp3_start + LAG
    dur = mp3_end - mp3_start
    run(
        [
            "ffmpeg", "-y",
            "-ss", f"{vs:.4f}",
            "-i", str(EPISODE),
            "-t", f"{dur:.4f}",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "16",
            "-c:a", "aac", "-b:a", "192k",
            "-avoid_negative_ts", "make_zero",
            "-movflags", "+faststart",
            str(dest),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    return ffprobe_duration(dest)


def make_gap_video(overlay: Path, dest: Path, dur=GAP):
    """Navy 9:16 hold with chrome (no captions) for the gap before the sponsor."""
    run(
        [
            "ffmpeg", "-y",
            "-f", "lavfi", "-i", f"color=c=0x081020:s=1080x1920:r=30:d={dur:.3f}",
            "-i", str(overlay),
            "-f", "lavfi", "-i", f"anullsrc=r=48000:cl=stereo:d={dur:.3f}",
            "-filter_complex", "[0:v][1:v]overlay=0:0:format=auto[v]",
            "-map", "[v]", "-map", "2:a",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "128k",
            "-t", f"{dur:.3f}",
            "-movflags", "+faststart",
            str(dest),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def render_layout(src: Path, overlay: Path, ass: Path | None, speaker: str,
                  stack_at, dest: Path, audio_fade=True):
    dur = ffprobe_duration(src)
    fc, vlab = layout_filter(
        speaker, stack_at, f"{dur:.3f}", overlay_idx=1,
        ass_path=ass if ass else Path("/dev/null"),
        with_ass=ass is not None,
    )
    # audio fade
    af = []
    if audio_fade:
        fo_start = max(dur - FADE_OUT, 0)
        af = [
            "-af",
            f"afade=t=in:st=0:d={FADE_IN:.3f},afade=t=out:st={fo_start:.3f}:d={FADE_OUT:.3f}",
        ]
    cmd = [
        "ffmpeg", "-y",
        "-i", str(src),
        "-i", str(overlay),
        "-filter_complex", fc,
        "-map", vlab, "-map", "0:a?",
        *af,
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
        "-pix_fmt", "yuv420p", "-r", "30",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        "-movflags", "+faststart",
        str(dest),
    ]
    # show stderr on failure
    try:
        subprocess.check_call(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    except subprocess.CalledProcessError as e:
        err = e.stderr.decode("utf-8", "replace") if e.stderr else ""
        print(err[-4000:])
        raise
    return ffprobe_duration(dest)


def concat_mp4(paths, dest: Path):
    lst = dest.with_suffix(".txt")
    lst.write_text("".join(f"file '{p}'\n" for p in paths))
    run(
        [
            "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(lst),
            "-c", "copy", "-movflags", "+faststart", str(dest),
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def loudnorm_file(src: Path, dest: Path):
    """Two-pass loudnorm to I=-14, TP=-1.5, LRA=11."""
    probe = subprocess.check_output(
        [
            "ffmpeg", "-i", str(src),
            "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json",
            "-f", "null", "-",
        ],
        stderr=subprocess.STDOUT, text=True,
    )
    matches = list(re.finditer(r"\{[^{}]*\}", probe))
    if not matches:
        run(
            [
                "ffmpeg", "-y", "-i", str(src),
                "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
                "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                str(dest),
            ],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        return
    info = json.loads(matches[-1].group(0))
    measured = (
        f"measured_I={info['input_i']}:measured_TP={info['input_tp']}:"
        f"measured_LRA={info['input_lra']}:measured_thresh={info['input_thresh']}:"
        f"offset={info['target_offset']}"
    )
    run(
        [
            "ffmpeg", "-y", "-i", str(src),
            "-af", f"loudnorm=I=-14:TP=-1.5:LRA=11:{measured}:linear=true",
            "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
            "-movflags", "+faststart",
            str(dest),
        ],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )


def extract_frame(src: Path, t: float, dest: Path):
    run(
        [
            "ffmpeg", "-y", "-ss", f"{t:.3f}", "-i", str(src),
            "-frames:v", "1", "-q:v", "2", str(dest),
        ],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )


def preview_stills():
    """Composite a few stills so we can visually check framing before encode."""
    # use already-extracted inspect frames, closest available
    samples = [
        ("c1_single", ROOT / "inspect/t230.jpg", "gd", False, CLIPS[0]),
        ("c1_stack", ROOT / "inspect/t250.jpg", "gd", True, CLIPS[0]),
        ("c2_single", ROOT / "inspect/t310.jpg", "nb", False, CLIPS[1]),
        ("c3_stack", ROOT / "inspect/t1700.jpg", "gd", True, CLIPS[2]),
        ("c4_stack", ROOT / "inspect/t2460.jpg", "gd", True, CLIPS[3]),
        ("sponsor", ROOT / "inspect/t106.jpg", "gd", False, CLIPS[0]),
    ]
    for name, src, speaker, stacked, clip in samples:
        if not src.exists():
            print("missing", src)
            continue
        ov = ASSETS / f"overlay_{clip['slug']}.png"
        if not ov.exists():
            make_overlay(clip["hook"], ov)
        im = Image.open(src).convert("RGB")
        canvas = Image.new("RGB", (W, H), NAVY)
        if stacked:
            nb = im.crop((NB_STACK[0], NB_STACK[1], NB_STACK[0]+NB_STACK[2], NB_STACK[1]+NB_STACK[3]))
            gd = im.crop((GD_STACK[0], GD_STACK[1], GD_STACK[0]+GD_STACK[2], GD_STACK[1]+GD_STACK[3]))
            nb = nb.resize((1080, STACK_PH), Image.Resampling.LANCZOS)
            gd = gd.resize((1080, STACK_PH), Image.Resampling.LANCZOS)
            canvas.paste(nb, (0, HOOK_H))
            canvas.paste(Image.new("RGB", (1080, STACK_DIV), GOLD), (0, HOOK_H + STACK_PH))
            canvas.paste(gd, (0, HOOK_H + STACK_PH + STACK_DIV))
        else:
            box = GD_SINGLE if speaker == "gd" else NB_SINGLE
            face = im.crop((box[0], box[1], box[0]+box[2], box[1]+box[3]))
            face = face.resize((1080, VID_H), Image.Resampling.LANCZOS)
            canvas.paste(face, (0, HOOK_H))
        chrome = Image.open(ov).convert("RGBA")
        canvas = Image.alpha_composite(canvas.convert("RGBA"), chrome)
        dest = ROOT / "inspect" / f"preview_{name}.png"
        canvas.convert("RGB").save(dest, quality=95)
        print("preview", dest)


def build_all():
    report = []
    for clip in CLIPS:
        print(f"\n===== SHORT {clip['num']}  {clip['slug']} =====")
        overlay = ASSETS / f"overlay_{clip['slug']}.png"
        make_overlay(clip["hook"], overlay)
        ass = ASSETS / f"short{clip['num']}.ass"
        rewrite_ass(PREV / "assets" / f"short{clip['num']}.ass", ass, clip)

        raw_c = ASSETS / f"raw_c{clip['num']}.mp4"
        raw_s = ASSETS / f"raw_sp.mp4"
        print("  cutting content...")
        cdur = extract_segment(clip["start"], clip["end"], raw_c)
        if not raw_s.exists():
            print("  cutting sponsor...")
            extract_segment(SPONSOR["start"], SPONSOR["end"], raw_s)
        print(f"  content dur {cdur:.3f}s")

        # stack_at is in episode/mp3 time; convert to time in the content segment
        stack_at = None
        if clip["stack_at"] is not None:
            stack_at = clip["stack_at"] - clip["start"]
            print(f"  stack fades in at {stack_at:.2f}s of content")

        laid_c = ASSETS / f"laid_c{clip['num']}.mp4"
        laid_s = ASSETS / f"laid_sp_{clip['num']}.mp4"
        print("  rendering content layout...")
        render_layout(raw_c, overlay, ass, clip["speaker"], stack_at, laid_c, audio_fade=True)
        print("  rendering sponsor layout (single Gavin)...")
        # Sponsor uses the same ASS (events already timed after the gap).
        # If we render sponsor as its own file, ASS times would be wrong
        # (they'd start at 0 instead of content+gap). So: render sponsor
        # WITHOUT ass, then concat, THEN burn captions on the concat? 
        # Simpler: render sponsor without captions, concat all, then burn
        # ASS on the full timeline. That's cleaner.
        # Re-do: layout without ASS, concat, then ass+loudnorm.
        # To avoid a second video encode of content, burn ASS now on a
        # timeline that includes gap+sponsor as well.

        # Approach: layout content and sponsor WITHOUT ass, concat with gap,
        # then apply ASS + loudnorm as a final pass.
        # I'll re-render without ass if needed. For first version, render
        # without ass here.
        break  # replaced by build_all_v2

    print("use build_all_v2")


def render_layout_video_only(src: Path, overlay: Path, speaker: str, stack_at, dest: Path):
    """Video-only 9:16 layout (no captions, no audio)."""
    dur = ffprobe_duration(src)
    fc, vlab = layout_filter(
        speaker, stack_at, f"{dur:.3f}", overlay_idx=1,
        ass_path=Path("/dev/null"), with_ass=False,
    )
    cmd = [
        "ffmpeg", "-y",
        "-i", str(src),
        "-i", str(overlay),
        "-filter_complex", fc,
        "-map", vlab,
        "-an",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
        "-pix_fmt", "yuv420p", "-r", "30",
        "-movflags", "+faststart",
        str(dest),
    ]
    try:
        subprocess.check_call(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    except subprocess.CalledProcessError as e:
        err = e.stderr.decode("utf-8", "replace") if e.stderr else ""
        print(err[-5000:])
        raise
    return ffprobe_duration(dest)


def extract_audio(src: Path, dest: Path, fade=True):
    dur = ffprobe_duration(src)
    af = "anull"
    if fade:
        fo_start = max(dur - FADE_OUT, 0)
        af = f"afade=t=in:st=0:d={FADE_IN:.3f},afade=t=out:st={fo_start:.3f}:d={FADE_OUT:.3f}"
    run(
        [
            "ffmpeg", "-y", "-i", str(src), "-vn", "-af", af,
            "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", str(dest),
        ],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )


def make_silence(dest: Path, dur=GAP):
    run(
        [
            "ffmpeg", "-y", "-f", "lavfi", "-i", f"anullsrc=r=48000:cl=stereo",
            "-t", f"{dur:.3f}", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
            str(dest),
        ],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )


def concat_wav(paths, dest: Path):
    lst = dest.with_suffix(".txt")
    # wav concat via filter
    n = len(paths)
    args = ["ffmpeg", "-y"]
    for p in paths:
        args += ["-i", str(p)]
    filt = "".join(f"[{i}:a]" for i in range(n)) + f"concat=n={n}:v=0:a=1[a]"
    args += ["-filter_complex", filt, "-map", "[a]", "-ar", "48000", "-ac", "2",
             "-c:a", "pcm_s16le", str(dest)]
    run(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def build_one(clip, raw_s: Path):
    print(f"\n===== SHORT {clip['num']}  {clip['slug']} =====")
    overlay = ASSETS / f"overlay_{clip['slug']}.png"
    make_overlay(clip["hook"], overlay)
    ass = ASSETS / f"short{clip['num']}.ass"
    rewrite_ass(PREV / "assets" / f"short{clip['num']}.ass", ass, clip)

    raw_c = ASSETS / f"raw_c{clip['num']}.mp4"
    print("  cutting content...")
    cdur = extract_segment(clip["start"], clip["end"], raw_c)
    print(f"  content dur {cdur:.3f}s")

    stack_at = None
    if clip["stack_at"] is not None:
        stack_at = clip["stack_at"] - clip["start"]
        print(f"  stack fades in at {stack_at:.2f}s of content")

    laid_c = ASSETS / f"laid_c{clip['num']}.mp4"
    laid_s = ASSETS / f"laid_s{clip['num']}.mp4"
    print("  rendering content layout...")
    render_layout_video_only(raw_c, overlay, clip["speaker"], stack_at, laid_c)
    print("  rendering sponsor layout...")
    render_layout_video_only(raw_s, overlay, "gd", None, laid_s)

    gap_v = ASSETS / f"gap_{clip['num']}.mp4"
    make_gap_video(overlay, gap_v, GAP)

    cat_v = ASSETS / f"cat_v{clip['num']}.mp4"
    print("  concatenating video...")
    concat_mp4([laid_c, gap_v, laid_s], cat_v)

    # audio
    wav_c = ASSETS / f"a_c{clip['num']}.wav"
    wav_s = ASSETS / f"a_s{clip['num']}.wav"
    wav_g = ASSETS / f"a_gap.wav"
    extract_audio(raw_c, wav_c, fade=True)
    extract_audio(raw_s, wav_s, fade=True)
    if not wav_g.exists():
        make_silence(wav_g, GAP)
    wav_cat = ASSETS / f"a_cat{clip['num']}.wav"
    concat_wav([wav_c, wav_g, wav_s], wav_cat)

    # mux then burn captions + loudnorm
    muxed = ASSETS / f"mux_{clip['num']}.mp4"
    run(
        [
            "ffmpeg", "-y", "-i", str(cat_v), "-i", str(wav_cat),
            "-map", "0:v", "-map", "1:a", "-c:v", "copy",
            "-c:a", "aac", "-b:a", "192k", "-shortest",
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

    final = OUT / f"short{clip['num']}_{clip['slug']}.mp4"
    print("  loudnorm...")
    loudnorm_file(captioned, final)

    # Verify
    meta = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error",
        "-select_streams", "v:0",
        "-show_entries", "stream=width,height,codec_name,avg_frame_rate",
        "-show_entries", "format=duration",
        "-of", "json", str(final),
    ], text=True))
    ameta = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "a:0",
        "-show_entries", "stream=codec_name,sample_rate,channels",
        "-of", "json", str(final),
    ], text=True))
    w = meta["streams"][0]["width"]
    h = meta["streams"][0]["height"]
    dur = float(meta["format"]["duration"])
    print(f"  FINAL {w}x{h}  dur={dur:.2f}s  audio={ameta['streams'][0]}")

    # frames: mid-content, sponsor, and stack (if any)
    mid_t = min(max(8.0, cdur * 0.25), cdur - 1.0)
    sp_t = cdur + GAP + min(1.8, 2.4)
    mid_path = OUT / f"short{clip['num']}_{clip['slug']}_frame.png"
    sp_path = OUT / f"short{clip['num']}_{clip['slug']}_sponsor_frame.png"
    extract_frame(final, mid_t, mid_path)
    extract_frame(final, sp_t, sp_path)
    stack_path = None
    if stack_at is not None:
        st = min(stack_at + 1.2, cdur - 0.4)
        stack_path = OUT / f"short{clip['num']}_{clip['slug']}_stack_frame.png"
        extract_frame(final, st, stack_path)

    rec = {
        "num": clip["num"],
        "slug": clip["slug"],
        "mp4": str(final),
        "mid_frame": str(mid_path),
        "sponsor_frame": str(sp_path),
        "stack_frame": str(stack_path) if stack_path else None,
        "content_start": clip["start"],
        "content_end": clip["end"],
        "content_dur": cdur,
        "total_dur": dur,
        "hook": clip["title_plain"],
        "layout": (
            f"single {clip['speaker'].upper()} then stack @ {stack_at:.2f}s"
            if stack_at is not None
            else f"single {clip['speaker'].upper()} throughout"
        ),
        "wh": f"{w}x{h}",
        "mid_t": mid_t,
        "sponsor_t": sp_t,
    }
    print(f"  mid @{mid_t:.2f}s  sponsor @{sp_t:.2f}s  layout={rec['layout']}")
    return rec


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "preview"
    if mode == "preview":
        for clip in CLIPS:
            make_overlay(clip["hook"], ASSETS / f"overlay_{clip['slug']}.png")
        preview_stills()
        return
    # cut sponsor once
    raw_s = ASSETS / "raw_sp.mp4"
    if not raw_s.exists():
        print("cutting sponsor...")
        extract_segment(SPONSOR["start"], SPONSOR["end"], raw_s)
        print("  sponsor dur", ffprobe_duration(raw_s))
    report = []
    for clip in CLIPS:
        report.append(build_one(clip, raw_s))
    (OUT / "build_report.json").write_text(json.dumps(report, indent=2))
    print("\nDONE")
    for r in report:
        print(f"  {r['mp4']}  {r['total_dur']:.2f}s  {r['layout']}")


if __name__ == "__main__":
    main()
