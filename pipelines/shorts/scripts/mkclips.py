# assemble clips.json: pieces + caption words. Caption text is curated per piece (checked against small/medium transcripts),
# timed by aligning to whisper word timestamps (difflib), unmatched tokens interpolated.
import json,re,difflib
def norm(t): return re.sub(r"[^a-z0-9]","",t.lower())
def src_words(tags,a,b):
    W=[]
    for tag in tags: W+=[w for w in json.load(open(f'{tag}.json'))['words'] if a-0.1<=w[0]<b]
    W.sort(key=lambda x:x[0]); out=[]
    for w in W:
        if out and norm(w[2])==norm(out[-1][2]) and abs(w[0]-out[-1][0])<0.3: continue
        out.append(w)
    return out
def align(text,a,b,tags):
    T=text.split(); S=src_words(tags,a,b)
    sm=difflib.SequenceMatcher(None,[norm(x) for x in T],[norm(w[2]) for w in S],autojunk=False)
    tm=[None]*len(T)
    for blk in sm.get_matching_blocks():
        for k in range(blk.size): tm[blk.a+k]=(S[blk.b+k][0],S[blk.b+k][1])
    # anchors at ends
    if tm[0] is None: tm[0]=(a+0.02,a+0.25)
    if tm[-1] is None: tm[-1]=(b-0.3,b-0.02)
    i=0
    while i<len(T):
        if tm[i] is None:
            j=i
            while tm[j] is None: j+=1
            t0=tm[i-1][1]; t1=tm[j][0]; n=j-i+1; st=(t1-t0)/n
            for k in range(i,j): tm[k]=(t0+st*(k-i+0.5)-st/2,t0+st*(k-i+1))
            i=j
        i+=1
    matched=sum(1 for blk in sm.get_matching_blocks() for _ in range(blk.size))
    return [[max(a,min(b,s)),max(a,min(b,e)),t] for (s,e),t in zip(tm,T)], matched/len(T)
SP=json.load(open('sponsor_spec.json')); C=json.load(open('clips_spec.json'))
SP['words'],r=align(SP['text'],SP['start'],SP['end'],['gate4_SP']) if False else align(SP['text'],SP['start'],SP['end'],SP['tags'])
print('sponsor match',round(r,2))
for c in C:
    ws=[]
    for p,txt in zip(c['pieces'],c['text']):
        w,r=align(txt,p[0],p[1],c['tags']); ws+=w; print(c['num'],p[:2],'match',round(r,2))
    c['words']=ws
json.dump({'clips':C,'sponsor':SP},open('clips.json','w'),indent=0)
