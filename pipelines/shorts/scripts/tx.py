# transcription in short overlapping pieces: 8s windows, 6s step, keep words centered in [s+1,s+7)
from faster_whisper import WhisperModel
import json,wave,numpy as np,sys
A,B,tag=float(sys.argv[1]),float(sys.argv[2]),sys.argv[3]
m=WhisperModel('small.en',device='cpu',compute_type='int8',cpu_threads=4)
w=wave.open('ep16k.wav');a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
dur=len(a)/16000; words=[]; segs=[]; s=max(0,A-1)
while s<min(B,dur):
  seg=a[int(s*16000):int(min(dur,s+8)*16000)]
  lo=s+1 if s>0 else 0; hi=s+7
  r,_=m.transcribe(seg,word_timestamps=True,beam_size=5,condition_on_previous_text=False,language='en',vad_filter=False)
  for g in r:
    ws=[[x.start+s,x.end+s,x.word,x.probability] for x in g.words if lo<=(x.start+x.end)/2+s<hi]
    words+=ws
    if ws: segs.append([g.start+s,g.end+s,g.avg_logprob,g.compression_ratio,g.no_speech_prob])
  s+=6
  if int(s)%60<6: print(f'{s:.0f} {len(words)}',flush=True); json.dump({'words':words,'segs':segs},open(f'tr_{tag}.json','w'))
json.dump({'words':words,'segs':segs},open(f'tr_{tag}.json','w')); print('DONE',flush=True)
