# Audio quality gate for a source range: medium.en words + objective level analysis
import json,sys,wave,numpy as np
from faster_whisper import WhisperModel
m=WhisperModel('small.en',device='cpu',compute_type='float32',cpu_threads=int(__import__('os').environ.get('THR','6')))
w=wave.open('ep16k.wav');A16=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
w=wave.open('ep48k.wav');A48=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)
def words(a,b):
    # dense overlapping windows (10s, step 3s); keep most-central copy of each word -> robust to whisper truncating a window
    cand=[];s=max(0,a-2)
    while s<b:
        e=s+10
        r,_=m.transcribe(A16[int(s*16000):int(e*16000)],word_timestamps=True,beam_size=5,condition_on_previous_text=False,language='en',vad_filter=False)
        for g in r:
            for x in g.words:
                t0,t1=x.start+s,x.end+s; mid=(t0+t1)/2
                if a<=mid<b: cand.append([t0,t1,x.word.strip(),round(x.probability,2),min(mid-s,e-mid)])
        s+=3
    cand.sort(key=lambda w:-w[4]); out=[]
    for w in cand:
        if w[4]<0.4: continue
        if any(min(w[1],o[1])-max(w[0],o[0])>0.4*max(0.05,min(w[1]-w[0],o[1]-o[0])) for o in out): continue
        out.append(w)
    out.sort(key=lambda w:w[0]); return [w[:4] for w in out]
def db10(a,b):
    x=A48[int(a*48000):int(b*48000)]; hop=480; n=len(x)//hop
    return 20*np.log10(np.sqrt((x[:n*hop].reshape(n,hop)**2).mean(1))+1)
def gate(a,b,tag):
    W=words(a,b); d=db10(a,b); sp=np.percentile(d,75)
    rep=[(round(W[i][0],2),W[i][2]) for i in range(1,len(W)) if W[i][2].lower().strip(',.?')==W[i-1][2].lower().strip(',.?')]
    low=[(round(x[0],2),x[2],x[3]) for x in W if x[3]<0.35]
    gaps=[]
    for i in range(len(W)-1):
        g0,g1=W[i][1],W[i+1][0]
        if g1-g0>0.35 and not W[i][2].endswith(('.',',','?','!')):
            seg=d[int((g0-a)*100):int((g1-a)*100)]
            gaps.append((round(g0,2),round(g1-g0,2),W[i][2],W[i+1][2],round(float(seg.min()-sp),1) if len(seg) else 0))
    # dead spots: >=60ms at < sp-45 dB (digital-silence noise gate) inside a word
    dead=[]
    for x in W:
        i0,i1=int((x[0]+0.04-a)*100),int((x[1]-0.04-a)*100); run=0
        for v in d[max(0,i0):max(0,i1)]:
            run=run+1 if v<sp-40 else 0
            if run>=6: dead.append((round(x[0],2),x[2])); break
    clip=float(np.mean(np.abs(A48[int(a*48000):int(b*48000)])>32000))
    # 1s level trace dips during speech
    lv=[float(np.mean(d[k:k+100])) for k in range(0,len(d)-100,50)]
    dips=[round(a+k*0.5,1) for k in range(1,len(lv)-1) if lv[k]<min(lv[k-1],lv[k+1])-12]
    res={'range':[a,b],'n':len(W),'meanp':round(float(np.mean([x[3] for x in W])),2),'low':low,'repeats':rep,'midphrase_gaps':gaps,'inword_dead':dead,'clip_pct':round(clip*100,4),'level_dips':dips,'first5':[(x[2],x[3]) for x in W if x[0]<a+5]}
    json.dump({'res':res,'words':W},open(f'gate4_{tag}.json','w'))
    print(tag,json.dumps(res)); print(' '.join(f"{x[2]}[{x[0]:.2f}]" for x in W)); print(flush=True)
for r in sys.argv[1:]:
    tag,rng=r.split('='); a,b=map(float,rng.split('-')); gate(a,b,tag)
