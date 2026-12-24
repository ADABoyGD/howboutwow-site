# union transcript: per 5s block, take whichever pass (VAD whole-file trf_* or windowed tr_*) has more words
import json,numpy as np,glob
from roughs import who
F=[];T=[]
for f in sorted(glob.glob('trf_[ab].json')): F+=json.load(open(f))['words']
for f in sorted(glob.glob('tr_[abc].json')): T+=json.load(open(f))['words']
def dedup(W):
    W.sort(key=lambda x:x[0]); M=[]
    for w in W:
        if M and (w[0]<M[-1][1]-0.05 or abs(w[0]-M[-1][0])<0.02): continue
        M.append(w)
    return M
F=dedup(F);T=dedup(T)
# drop hallucinated loops (>=4 identical consecutive words) from F
G=[]
for w in F:
    if len(G)>=3 and all(g[2].strip(' ,.').lower()==w[2].strip(' ,.').lower() for g in G[-3:]): continue
    G.append(w)
F=G; M=[]
for b in np.arange(0,1940,5):
    f=[w for w in F if b<=w[0]<b+5]; t=[w for w in T if b<=w[0]<b+5]
    M+=f if len(f)>=len(t) else t
json.dump(M,open('transcript_words.json','w'))
out=[];cur=[]
for w in M:
    cur.append(w)
    if (w[2].strip().endswith(('.','?','!')) and len(cur)>=8) or len(cur)>=30: out.append(cur);cur=[]
if cur: out.append(cur)
with open('transcript.txt','w') as fh:
    fh.write('# How Bout Wow, "Breaking: Cowboys Not Interested In Bill Belichick" https://youtu.be/XoYqPmQSXx0 (2026-12-11)\n')
    fh.write('# faster-whisper small.en, union of whole-file VAD pass and 8s/6s overlapping-window pass (rough). [N]=Newbear [G]=Gavin by lip motion (Newbear left panel, Gavin right), [?]=unclear. 0:52-1:50 is a screen share of the Russini report; 17:22-19:02 is the pre-produced USA Energy Partners ad.\n')
    for c in out:
        s=c[0][0]; fh.write(f"[{int(s//60):02d}:{s%60:05.2f}] [{who(c[0][0],c[-1][1])}] "+''.join(w[2] for w in c).strip()+'\n')
with open('rough_u.txt','w') as fh:
    for c in out: fh.write(f"[{c[0][0]:7.1f}] [{who(c[0][0],c[-1][1])}] "+''.join(w[2] for w in c).strip()+'\n')
print(len(F),len(T),len(M))
