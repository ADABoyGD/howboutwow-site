import wave,numpy as np,sys
w=wave.open('/workspace/shorts_20261211/ep48k.wav');A=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)
def trace(a,b,hop=0.01):
    h=int(hop*48000); x=A[int(a*48000):int(b*48000)]; n=len(x)//h
    return 20*np.log10(np.sqrt((x[:n*h].reshape(n,h)**2).mean(1))+1)
def snap(a,b):
    d=trace(a,b,0.005); k=np.convolve(d,np.ones(4)/4,'same'); i=int(np.argmin(k)); return round(a+i*0.005+0.0025,3),round(float(k[i]),1)
if __name__=='__main__':
    for r in sys.argv[1:]:
        a,b=map(float,r.split('-')); t,v=snap(a,b); print(r,'->',t,v,'| 10ms trace:',' '.join(f'{x:.0f}' for x in trace(a,b)))
