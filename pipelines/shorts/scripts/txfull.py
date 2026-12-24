# whole-file pass: faster-whisper small.en, VAD chunking, word timestamps, nothing dropped by thresholds
from faster_whisper import WhisperModel
import json,sys
A=float(sys.argv[1]); B=float(sys.argv[2]); tag=sys.argv[3]
import wave,numpy as np
w=wave.open('ep16k.wav');a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
m=WhisperModel('small.en',device='cpu',compute_type='int8',cpu_threads=4)
seg,_=m.transcribe(a[int(A*16000):int(B*16000)],word_timestamps=True,beam_size=5,language='en',vad_filter=True,vad_parameters=dict(min_silence_duration_ms=500,speech_pad_ms=300),condition_on_previous_text=False,no_speech_threshold=None,log_prob_threshold=None)
W=[];S=[]
for g in seg:
    W+=[[x.start+A,x.end+A,x.word,x.probability] for x in g.words]; S.append([g.start+A,g.end+A,g.avg_logprob,g.compression_ratio,g.no_speech_prob])
    print(round(g.start+A,1),g.text[:70],flush=True)
json.dump({'words':W,'segs':S},open(f'trf_{tag}.json','w')); print('DONE')
