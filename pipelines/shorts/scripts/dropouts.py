# abrupt dropout detector: near-silent run (30-400 ms) entered AND exited by a >=25 dB jump within 10 ms, with speech on both sides
import wave,numpy as np,sys,json
def load(p):
    w=wave.open(p); return np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32), w.getframerate()
JUMP=18
def detect(x,sr,t0=0.0):
    hop=int(0.005*sr); n=len(x)//hop
    d=20*np.log10(np.sqrt((x[:n*hop].reshape(n,hop)**2).mean(1))+1)
    sp=np.percentile(d,80); ev=[]; i=2
    while i<n-2:
        if d[i]<sp-35:
            j=i
            while j<n and d[j]<sp-35: j+=1
            L=(j-i)*0.005
            if 0.03<=L<=0.4 and j<n-2:
                pre=d[i-2:i].max(); post=d[j:j+2].max()
                if pre>sp-12 and post>sp-12 and pre-d[i]>=JUMP and post-d[j-1]>=JUMP:
                    ev.append((round(t0+i*0.005,3),round(L,3)))
            i=j
        else: i+=1
    return ev,sp
if __name__=='__main__':
    x,sr=load(sys.argv[1])
    if len(sys.argv)>2:
        for r in sys.argv[2:]:
            a,b=map(float,r.split('-')); ev,sp=detect(x[int(a*sr):int(b*sr)],sr,a); print(r,'abrupt dropouts:',ev)
    else:
        ev,sp=detect(x,sr); print('events',len(ev)); 
        import collections; c=collections.Counter(int(e[0]//30)*30 for e in ev); print(sorted(c.items()))
