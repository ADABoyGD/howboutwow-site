# QA a final short: duration, transcript (medium.en over whole file), junction check, gap content->read, audio gate, frames
import json,sys,subprocess,wave,numpy as np
from faster_whisper import WhisperModel
sys.path.insert(0,'/workspace/shorts_20261211'); import dropouts as D
f=sys.argv[1]; meta=json.load(open(sys.argv[2])); tag=sys.argv[3]
dur=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout)
vs=subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height,r_frame_rate','-of','csv=p=0',f],capture_output=True,text=True).stdout.strip()
raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout
a=np.frombuffer(raw,np.int16).astype(np.float32)
m=WhisperModel('small.en',device='cpu',compute_type='float32',cpu_threads=6)
x=a/32768; T=len(x)/16000; cand=[]; s0=0.0
while s0<T-0.5:
    e0=min(T,s0+10)
    r,_=m.transcribe(x[int(s0*16000):int(e0*16000)],word_timestamps=True,beam_size=5,language='en',vad_filter=False,condition_on_previous_text=False)
    for g in r:
        for wd in g.words:
            t0,t1=wd.start+s0,wd.end+s0; mid=(t0+t1)/2
            cen=min(mid-s0 if s0>0 else 99, e0-mid if e0<T else 99)
            cand.append([round(t0,2),round(t1,2),wd.word.strip(),round(wd.probability,2),cen])
    s0+=3
cand.sort(key=lambda w:-w[4]); W=[]
for w in cand:
    if w[4]<0.4: continue
    if any(min(w[1],o[1])-max(w[0],o[0])>0.4*max(0.05,min(w[1]-w[0],o[1]-o[0])) for o in W): continue
    W.append(w)
W.sort(key=lambda w:w[0]); W=[tuple(w[:4]) for w in W]
ce=meta['content_end']
last=[w for w in W if w[0]<ce]; first_sp=[w for w in W if w[0]>=ce-0.05]
# gap between last content word and first sponsor word measured on the audio: silence run straddling the cut
h=80; n=len(a)//h; d=20*np.log10(np.sqrt((a[:n*h].reshape(n,h)**2).mean(1))+1); sp=np.percentile(d,80)
k=int(ce*200); i=k
while i>0 and d[i-1]<sp-30: i-=1
j=k
while j<n and d[j]<sp-30: j+=1
gap=(j-i)*0.005
ev,_=D.detect(a,16000)
# junction silences at every piece cut
junc=[]
for s in meta['segs'][1:]:
    k=int(s[0]*200); i2=k
    while i2>0 and d[i2-1]<sp-30: i2-=1
    j2=k
    while j2<n and d[j2]<sp-30: j2+=1
    junc.append((round(s[0],2),round((j2-i2)*0.005,3)))
lv=[float(np.mean(d[k:k+200])) for k in range(0,n-200,100)]
dips=[round(k*0.5,1) for k in range(1,len(lv)-1) if lv[k]<min(lv[k-1],lv[k+1])-12]
clip=float(np.mean(np.abs(a)>32000))
rep=[(w[0],w[2]) for p,w in zip(W,W[1:]) if w[2].lower().strip(',.?!')==p[2].lower().strip(',.?!')]
res={'file':f,'duration':round(dur,3),'video':vs,'content_s':round(ce,2),'sponsor_s':round(dur-ce,2),'gap_content_to_read_s':round(gap,3),
 'junction_silences':junc,'abrupt_dropouts':ev,'level_dips':dips,'clip_pct':round(clip*100,4),'meanp':round(float(np.mean([w[3] for w in W])),2),
 'low_conf':[(w[0],w[2],w[3]) for w in W if w[3]<0.4],'repeats':rep,'first3s':[w[2] for w in W if w[0]<3],'last_content_words':[w[2] for w in last[-4:]],'sponsor_words':' '.join(w[2] for w in first_sp)}
json.dump({'res':res,'words':W},open(f'/workspace/shorts_20261211/work/qa_{tag}.json','w'))
import difflib,re
nm=lambda t:re.sub(r"[^a-z0-9]","",t.lower())
C=json.load(open('/workspace/shorts_20261211/clips.json')); num=int(tag[1:])
c=[x for x in C['clips'] if x['num']==num][0]
ref=(' '.join(c['text'])+' '+C['sponsor']['text']).split(); hyp=[w[2] for w in W]
sm=difflib.SequenceMatcher(None,[nm(x) for x in ref],[nm(x) for x in hyp],autojunk=False)
res['ref_match']=round(sum(b.size for b in sm.get_matching_blocks())/len(ref),3)
res['diffs']=[(op,' '.join(ref[i1:i2]),' '.join(hyp[j1:j2])) for op,i1,i2,j1,j2 in sm.get_opcodes() if op!='equal']
print(json.dumps(res)); print('TRANSCRIPT:',' '.join(w[2] for w in W))
# frames: first 3 s and last 10 s
for t in [0.05,1.0,2.0,2.9]+[dur-10+x for x in range(0,10,2)]+[dur-0.1]:
    subprocess.run(['ffmpeg','-v','error','-y','-ss',f'{t:.2f}','-i',f,'-frames:v','1','-vf','scale=540:960',f'/workspace/shorts_20261211/work/fr_{tag}_{t:05.1f}.png'])
