import json,numpy as np,glob
t,nb,gd=np.load('act.npy')
def who(a,b):
    i=(t>=a)&(t<=b); 
    if not i.any(): return '?'
    with np.errstate(all='ignore'):
        n=np.nanmean(nb[i]); g=np.nanmean(gd[i])
    if not np.isfinite(n) or not np.isfinite(g): return 'N' if np.isfinite(n) and n>0.5 else '?'
    return 'N' if n>1.4*g else 'G' if g>1.4*n else '?'
W=[]
for f in sorted(glob.glob('tr_[abc].json')): W+=json.load(open(f))['words']
W.sort(key=lambda x:x[0]); M=[]
for w in W:
    if M and (w[0]<M[-1][1]-0.05 or abs(w[0]-M[-1][0])<0.02): continue
    M.append(w)
json.dump(M,open('words_merged.json','w')); json.dump(M,open('transcript_words.json','w'))
out=[];cur=[]
for w in M:
    cur.append(w)
    if (w[2].strip().endswith(('.','?','!')) and len(cur)>=8) or len(cur)>=30: out.append(cur);cur=[]
if cur: out.append(cur)
with open('rough.txt','w') as fh:
    for c in out: fh.write(f"[{c[0][0]:7.1f}] [{who(c[0][0],c[-1][1])}] "+''.join(w[2] for w in c).strip()+'\n')
with open('transcript.txt','w') as fh:
    fh.write('# How Bout Wow, "Breaking: Cowboys Not Interested In Bill Belichick" https://youtu.be/XoYqPmQSXx0 (2026-12-11)\n')
    fh.write('# faster-whisper small.en, 8s/6s overlapping windows (rough). [N]=Newbear [G]=Gavin by lip motion (Newbear left panel, Gavin right), [?]=unclear. 0:52-1:50 and 17:22-19:02 are screen share / pre-produced ad.\n')
    for c in out:
        s=c[0][0]; fh.write(f"[{int(s//60):02d}:{s%60:05.2f}] [{who(c[0][0],c[-1][1])}] "+''.join(w[2] for w in c).strip()+'\n')
print(len(M))
