#!/usr/bin/env python3
"""TikTok cover check for branded 9:16 shorts (How Bout Wow and The Noll Road).

TikTok uses the first frame of a video as the profile-grid cover, so frame 0 must show the speaker video
filling the branded panel, plus the hook text. This check decodes frame 0 and fails (exit 1) if the panel
area is mostly one flat color (the empty navy/black frame), or if the hook-text band has no text.

Usage: cover_check.py FILE.mp4 [FILE2.mp4 ...] [--scan]
  --scan  also report (not fail on) any later frame whose panel is mostly flat, e.g. blank frames at cuts.
Both build.py scripts call this after each render and abort if it fails.
Panel geometry (both brands): single window x40 y360 1000x1160; stack panels y360 and y960, 1000x562.
"""
import sys, subprocess, json
import numpy as np

W, H = 1080, 1920
REGIONS = {  # interiors, kept clear of the panel borders and the name pills
    'panel': (70, 400, 1010, 1400),
    'stack_top': (70, 400, 1010, 880),
    'stack_bottom': (70, 1000, 1010, 1440),
}
HOOK = (60, 1530, 1020, 1665)
FLAT_TOL = 12        # per-channel distance from the region's median color counted as "same color"
FLAT_FAIL = 0.80     # mostly flat if this share of pixels is the same color (empty panels measure 0.95-0.999, filled <= 0.28)
MIN_STD = 15.0       # filled panels measure std >= 35
HOOK_MIN_INK = 0.01  # share of hook-band pixels clearly brighter than the band's background

def frames(path, n=None):
    """Yield frames one at a time (streamed, so a full scan stays small in memory)."""
    cmd = ['ffmpeg', '-v', 'error', '-i', path, '-map', '0:v:0'] + (['-frames:v', str(n)] if n else []) + \
          ['-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    sz = W * H * 3
    try:
        while True:
            buf = proc.stdout.read(sz)
            if len(buf) < sz: break
            yield np.frombuffer(buf, np.uint8).reshape(H, W, 3).astype(np.float32)
    finally:
        proc.stdout.close(); proc.wait()

def flatness(img, box):
    x0, y0, x1, y1 = box
    r = img[y0:y1, x0:x1]
    med = np.median(r.reshape(-1, 3), axis=0)
    flat = float(np.mean(np.abs(r - med).max(axis=2) < FLAT_TOL))
    return {'flat_share': round(flat, 3), 'std': round(float(r.std()), 1)}

def hook_ink(img):
    x0, y0, x1, y1 = HOOK
    g = img[y0:y1, x0:x1].mean(axis=2)
    bg = np.percentile(g, 50)
    return round(float(np.mean(g > bg + 60)), 4)

def check(path, scan=False):
    res = {'file': path, 'ok': True, 'problems': []}
    it = frames(path, None if scan else 1)
    f0 = next(it, None)
    if f0 is None:
        res['ok'] = False; res['problems'].append('no video frames decoded'); return res
    res['frame0'] = {k: flatness(f0, b) for k, b in REGIONS.items()}
    for k, m in res['frame0'].items():
        if m['flat_share'] >= FLAT_FAIL or m['std'] < MIN_STD:
            res['ok'] = False; res['problems'].append(f'frame 0 {k} is mostly flat color ({m})')
    res['frame0_hook_ink'] = hook_ink(f0)
    if res['frame0_hook_ink'] < HOOK_MIN_INK:
        res['ok'] = False; res['problems'].append('frame 0 hook text band looks empty')
    if scan:
        blank = []
        for i, f in enumerate(it, start=1):
            ms = [flatness(f, b) for b in REGIONS.values()]
            if any(m['flat_share'] >= FLAT_FAIL or m['std'] < MIN_STD for m in ms):
                blank.append(i)
        res['flat_panel_frames'] = ([0] if any(m['flat_share'] >= FLAT_FAIL or m['std'] < MIN_STD for m in res['frame0'].values()) else []) + blank
    return res

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '--scan']; scan = '--scan' in sys.argv
    if not args: print(__doc__); sys.exit(2)
    bad = 0
    for a in args:
        r = check(a, scan); bad += not r['ok']
        print(('PASS ' if r['ok'] else 'FAIL ') + json.dumps(r))
    sys.exit(1 if bad else 0)
