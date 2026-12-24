# transcribe exact cut ranges to confirm first/last words (medium.en)
import sys,wave,numpy as np
from faster_whisper import WhisperModel
m=WhisperModel(sys.argv[1],device='cpu',compute_type='int8',cpu_threads=4)
w=wave.open('ep16k.wav');A=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
for r in sys.argv[2:]:
    a,b=map(float,r.split('-')); x=np.concatenate([np.zeros(8000,np.float32),A[int(a*16000):int(b*16000)],np.zeros(8000,np.float32)])
    seg,_=m.transcribe(x,word_timestamps=True,beam_size=5,language='en',vad_filter=False,condition_on_previous_text=False,temperature=0)
    ws=[(round(x.start-0.5+a,2),x.word.strip(),round(x.probability,2)) for g in seg for x in g.words]
    print(r,' '.join(f'{t}:{wd}({p})' for t,wd,p in ws),flush=True)
