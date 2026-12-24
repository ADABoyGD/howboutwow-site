#!/usr/bin/env python3
"""Dec 11 HBW shorts builder (sponsor may be multi-piece; Gavin crop shifted right for XoYqPmQSXx0). Branded 9:16 template from /workspace/shorts_20261202/brand (assets.py copied to ./brand).
Each clip = list of pieces (src_start, src_end, layout) + Gavin's sponsor read from this episode.
layout: 'nb'/'gd' = single full-frame speaker, 'snb'/'sgd' = stack with that speaker on top (other dimmed below).
Source video is put on the 30 fps grid from t=0 (fps=30:start_time=0), which fills a late first frame by cloning it,
so frame 0 always carries the speaker video (TikTok cover fix, Dec 10).
Hard cuts only (20 ms declick fades on audio), burned captions from word timestamps. Usage: build.py clips.json [num ...]"""
import json,subprocess,sys,re
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent/'brand'))
import assets as A
ROOT=Path('/workspace/shorts_20261211'); EP=ROOT/'episode.mp4'; WORK=ROOT/'work'; FINAL=ROOT/'final'; BG=ROOT/'brand/bg.png'
FADE=0.02
# crop boxes in the 1920x1080 studio frame (Dec 8 layout: Newbear left, Gavin right, same as Dec 2)
SINGLE={'nb':(328,293,424,492),'gd':(1278,293,424,492)}
STACK={'nb':(48,293,758,426),'gd':(1108,293,763,429)}
crop=lambda b:f"crop={b[2]}:{b[3]}:{b[0]}:{b[1]}"
def at(t):
    h=int(t//3600);m=int(t%3600//60);s=t%60;return f"{h}:{m:02d}:{s:05.2f}"
HDR="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Liberation Sans,62,&H00FFFFFF,&H000000FF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,5,0,8,50,50,1695,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
def cues(words,off,src0,end):
    # words: [s,e,text] in source time; group <=4 words / <=1.8s / break on punctuation
    out=[];cur=[]
    for w in words:
        cur.append(w)
        if len(cur)>=4 or (w[2].endswith((',','.','?','!')) and len(cur)>=2) or w[1]-cur[0][0]>1.8: out.append(cur);cur=[]
    if cur: out.append(cur)
    res=[]
    for i,c in enumerate(out):
        s=c[0][0]-src0+off; e=(out[i+1][0][0]-src0+off) if i+1<len(out) else end
        if i+1<len(out): e=min(e,c[-1][1]-src0+off+0.5)
        res.append([max(off,s),e,' '.join(x[2] for x in c)])
    return res
def cover_check(out):
    r=subprocess.run([sys.executable,str(Path(__file__).parent/'cover_check.py'),str(out)],capture_output=True,text=True)
    print(r.stdout.strip())
    if r.returncode: print(r.stderr[-2000:]); raise SystemExit(f'COVER CHECK FAILED: {out}')
def build(c,sp):
    n=c['num']; hook=c['hook'].replace('|','\n')
    spp=[tuple(p) for p in sp['pieces']] if 'pieces' in sp else [(sp['start'],sp['end'],sp['layout'])]
    pieces=[tuple(p) for p in c['pieces']]+spp
    fgs={}
    for _,_,lay in pieces:
        if lay not in fgs:
            im=A.fg_single(lay,hook) if lay in ('nb','gd') else A.fg_stack(lay[1:],hook)
            p=WORK/f'fg{n}_{lay}.png'; im.save(p); fgs[lay]=p
    inputs=[];fc=[];allc=[];off=0.0;segs=[]
    k=len(pieces)
    for i,(p0,p1,lay) in enumerate(pieces):
        d=p1-p0; inputs+=['-ss',f'{p0:.3f}','-t',f'{d:.3f}','-i',str(EP)]
    for i,(p0,p1,lay) in enumerate(pieces):
        d=p1-p0; inputs+=['-loop','1','-framerate','30','-t',f'{d:.3f}','-i',str(BG),'-loop','1','-framerate','30','-t',f'{d:.3f}','-i',str(fgs[lay])]
    for i,(p0,p1,lay) in enumerate(pieces):
        d=p1-p0; bi=k+2*i; fi=k+2*i+1
        if lay in ('nb','gd'):
            fc.append(f"[{i}:v]fps=30:start_time=0,{crop(SINGLE[lay])},scale=1000:1160:flags=lanczos,setsar=1[t{i}]")
            fc.append(f"[{bi}:v][t{i}]overlay=40:360[x{i}]")
        else:
            top=lay[1:]; oth='gd' if top=='nb' else 'nb'
            fc.append(f"[{i}:v]fps=30:start_time=0,split=2[s{i}][o{i}]")
            fc.append(f"[s{i}]{crop(STACK[top])},scale=1000:562:flags=lanczos,setsar=1[t{i}]")
            fc.append(f"[o{i}]{crop(STACK[oth])},scale=1000:562:flags=lanczos,setsar=1,eq=brightness=-0.10:saturation=0.65[u{i}]")
            fc.append(f"[{bi}:v][t{i}]overlay=40:360[y{i}];[y{i}][u{i}]overlay=40:960[x{i}]")
        fc.append(f"[x{i}][{fi}:v]overlay=0:0:shortest=1,fps=30,trim=duration={d:.3f},setpts=PTS-STARTPTS,format=yuv420p[w{i}]")
        fin=not (i>0 and abs(pieces[i-1][1]-p0)<1e-3); fout=not (i+1<k and abs(pieces[i+1][0]-p1)<1e-3)
        af=f"atrim=duration={d:.3f},asetpts=PTS-STARTPTS"+(f",afade=t=in:d={FADE}" if fin else '')+(f",afade=t=out:st={d-FADE:.3f}:d={FADE}" if fout else '')
        fc.append(f"[{i}:a]{af}[a{i}]")
        segs.append([round(off,3),round(d,3),p0,p1,lay]); off+=d
    # captions
    off=0.0
    for i,(p0,p1,lay) in enumerate(pieces):
        d=p1-p0
        ws=[w for w in (c['words'] if i<len(c['pieces']) else sp['words']) if p0-0.05<=w[0]<p1]
        allc+=cues(ws,off,p0,off+d); off+=d
    a=WORK/f's{n}.ass'; Path(a).write_text(HDR+''.join(f"Dialogue: 0,{at(s)},{at(e)},Default,,0,0,0,,{t}\n" for s,e,t in allc))
    fc.append(''.join(f'[w{i}][a{i}]' for i in range(k))+f'concat=n={k}:v=1:a=1[cv][ca]')
    fc.append(f"[cv]ass='{a}',format=yuv420p[ov]")
    fc.append('[ca]loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[oa]')
    out=FINAL/f"short{n}_{c['slug']}.mp4"
    cmd=['ffmpeg','-y']+inputs+['-filter_complex',';'.join(fc),'-map','[ov]','-map','[oa]','-r','30','-t',f'{off:.3f}',
         '-c:v','libx264','-preset','medium','-crf','18','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',str(out)]
    r=subprocess.run(cmd,capture_output=True,text=True)
    open(WORK/f'ffmpeg{n}.log','w').write(r.stderr)
    if r.returncode: print(r.stderr[-3000:]); raise SystemExit(1)
    cover_check(out)  # TikTok cover = frame 0: fail if the video panel is empty
    json.dump({'segs':segs,'cues':allc,'content_end':sum(p[1]-p[0] for p in c['pieces'])},open(WORK/f'meta{n}.json','w'))
    print(n,out,'total',round(off,2))
if __name__=='__main__':
    C=json.load(open(sys.argv[1])); FINAL.mkdir(exist_ok=True); WORK.mkdir(exist_ok=True)
    want=set(map(int,sys.argv[2:]))
    for c in C['clips']:
        if not want or c['num'] in want: build(c,C['sponsor'])
