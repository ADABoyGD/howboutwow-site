# speaker per time from lip landmarks: rolling std of mouth opening (1.0s) per panel, normalized per panel
import json,numpy as np
L=np.array(json.load(open('lips_full.json'))['rows']); t=L[:,0]
def act(col):
    x=L[:,col].copy(); miss=x<0; x[miss]=np.nan
    out=np.full(len(x),np.nan)
    for i in range(len(x)):
        s=x[max(0,i-5):i+6]
        if np.isfinite(s).sum()>=6: out[i]=np.nanstd(s)
    return out
nb=act(1); gd=act(2)
nbn=nb/np.nanpercentile(nb,75); gdn=gd/np.nanpercentile(gd,75)
np.save('act.npy',np.vstack([t,nbn,gdn]))
def who(a,b):
    i=(t>=a)&(t<=b)
    n=np.nanmean(nbn[i]) if i.any() else np.nan; g=np.nanmean(gdn[i]) if i.any() else np.nan
    if not np.isfinite(n) or not np.isfinite(g): return '?',n,g
    return ('N' if n>1.4*g else 'G' if g>1.4*n else '?'),n,g
if __name__=='__main__':
    print('missing face frac nb/gd',np.mean(L[:,1]<0),np.mean(L[:,2]<0))
    for a in (44,50,56,62,66,70,100,110,380,400,420,490,500,1700):
        print(a,who(a,a+4))
