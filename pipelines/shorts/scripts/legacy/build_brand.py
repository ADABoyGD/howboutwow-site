import json,subprocess,sys
from pathlib import Path
import assets as A
EP='/workspace/shorts_20261202/episode.mp4'
MODE=sys.argv[1]  # stack|single
OUT=sys.argv[2]
HOOK="THE DEAD ZONE OF THE DRAFT:\nIT'S A LUCK GAME FOR THE COWBOYS"
C0,C1=904.15,943.52
S0,S1=66.37,72.63
FIX={'to':'two,','Torbert,':'Tabor,','Neeland':'Kneeland','overshows':'...','75':'75','on':'on,'}
W=[w for w in json.load(open('../nb_words.json')) if C0<=w[0]<C1]
def norm(t):
    t=t.strip()
    return t
words=[]
for a,b,t,p in W:
    t=t.strip()
    if t=='to' and 905<a<906: t='two,'
    elif t=='Torbert,': t='Tabor,'
    elif t=='Neeland': t='Kneeland'
    words.append([a,b,t])
# fix "75 on hit" and overshows from the raw medium/small pass (nb_words has them)
cues=[];cur=[]
for w in words:
    cur.append(w)
    if len(cur)>=4 or (w[2].endswith((',','.','?')) and len(cur)>=2) or w[1]-cur[0][0]>1.8: cues.append(cur);cur=[]
if cur: cues.append(cur)
out=[]
for i,c in enumerate(cues):
    s=c[0][0]-C0; e=(cues[i+1][0][0]-C0) if i+1<len(cues) else C1-C0
    if i+1<len(cues): e=min(e,c[-1][1]-C0+0.6)
    out.append([max(s,0),e,' '.join(x[2] for x in c)])
d0=C1-C0; d1=S1-S0
sp=[(0.0,0.55,"Our sponsor,"),(0.55,2.07,"USA Energy Partners."),(2.07,2.95,"Just go to"),(2.95,6.26,"saveonbusinessenergy.com")]
out+=[[d0+a,d0+b,t] for a,b,t in sp]
# word-level fixes of the model text (verified by 4-model vote / context)
txt=lambda t:t
for c in out:
    c[2]=c[2].replace('75 on hit','75-on, hit').replace('overshows','...').replace('and, and I mean,','and I mean,').replace(' uh','')
def at(t):
    h=int(t//3600);m=int(t%3600//60);s=t%60;return f"{h}:{m:02d}:{s:05.2f}"
hdr=open('../../shorts_1201/build.py').read().split('hdr = """')[1].split('"""')[0]
hdr=hdr.replace('Liberation Sans,64','Liberation Sans,62').replace(',1710,1',',1695,1')
Path('cap.ass').write_text(hdr+''.join(f"Dialogue: 0,{at(s)},{at(e)},Default,,0,0,0,,{t}\n" for s,e,t in out))
json.dump(out,open('cues.json','w'))
FADE=0.02
NB=(48,293,758,426) if MODE=='stack' else (328,293,424,492)
GD=(1115,293,763,429) if MODE=='stack' else (1313,293,424,492)
pieces=[(C0,d0,'nb'),(S0,d1,'gd')]
inputs=[];fc=[]
bgp='bg.png'
k=0
for i,(p0,d,who) in enumerate(pieces):
    inputs+=['-ss',f'{p0:.3f}','-t',f'{d:.3f}','-i',EP]
    if MODE=='stack':
        A.fg_stack(who,HOOK).save(f'fg_{MODE}_{who}.png')
    else:
        A.fg_single(who,HOOK).save(f'fg_{MODE}_{who}.png')
for i,(p0,d,who) in enumerate(pieces):
    inputs+=['-loop','1','-framerate','30','-t',f'{d:.3f}','-i',bgp,'-loop','1','-framerate','30','-t',f'{d:.3f}','-i',f'fg_{MODE}_{who}.png']
n=len(pieces)
for i,(p0,d,who) in enumerate(pieces):
    bi=n+2*i; fi=n+2*i+1
    crop=lambda b:f"crop={b[2]}:{b[3]}:{b[0]}:{b[1]}"
    spk,oth=(NB,GD) if who=='nb' else (GD,NB)
    if MODE=='stack':
        fc.append(f"[{i}:v]split=2[s{i}][o{i}]")
        fc.append(f"[s{i}]{crop(spk)},scale=1000:562:flags=lanczos[t{i}]")
        fc.append(f"[o{i}]{crop(oth)},scale=1000:562:flags=lanczos,eq=brightness=-0.10:saturation=0.65[b{i}]")
        fc.append(f"[{bi}:v][t{i}]overlay=40:360[x{i}];[x{i}][b{i}]overlay=40:960[y{i}];[y{i}][{fi}:v]overlay=0:0:shortest=1[v{i}]")
    else:
        fc.append(f"[{i}:v]{crop(spk)},scale=1000:1160:flags=lanczos[t{i}]")
        fc.append(f"[{bi}:v][t{i}]overlay=40:360[x{i}];[x{i}][{fi}:v]overlay=0:0:shortest=1[v{i}]")
    fc.append(f"[v{i}]fps=30,format=yuv420p[w{i}]")
    fc.append(f"[{i}:a]afade=t=in:d={FADE},afade=t=out:st={d-FADE:.3f}:d={FADE}[a{i}]")
fc.append(''.join(f"[w{i}][a{i}]" for i in range(n))+f"concat=n={n}:v=1:a=1[cv][ca]")
fc.append("[cv]ass='cap.ass',format=yuv420p[ov]")
fc.append("[ca]loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[oa]")
cmd=['ffmpeg','-y']+inputs+['-filter_complex',';'.join(fc),'-map','[ov]','-map','[oa]','-r','30','-c:v','libx264','-preset','medium','-crf','18','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',OUT]
r=subprocess.run(cmd,capture_output=True,text=True)
print(r.stderr[-2500:] if r.returncode else 'ok',OUT)
