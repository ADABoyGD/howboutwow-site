# per-2s who-is-talking map (lip activity) + speech presence, for whole episode
import numpy as np,json,wave
t,nb,gd=np.load('act.npy')
w=wave.open('ep16k.wav');A=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)
import sys
a0,b0=float(sys.argv[1]),float(sys.argv[2]); step=float(sys.argv[3]) if len(sys.argv)>3 else 2
s=a0;out=[]
while s<b0:
    i=(t>=s)&(t<s+step); n=np.nanmean(nb[i]); g=np.nanmean(gd[i])
    x=A[int(s*16000):int((s+step)*16000)]; db=20*np.log10(np.sqrt((x**2).mean())+1)
    lab='N' if n>1.4*g else 'G' if g>1.4*n else '?'
    out.append(f'{s:.0f}:{lab}({n:.1f}/{g:.1f})'); s+=step
print(' '.join(out))
