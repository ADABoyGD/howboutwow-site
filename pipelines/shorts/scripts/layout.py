import subprocess,numpy as np,json
W,H=192,108
raw=subprocess.run(['ffmpeg','-v','error','-i','episode.mp4','-vf','fps=1,scale=192:108,format=gray','-f','rawvideo','-'],capture_output=True).stdout
fr=np.frombuffer(raw,np.uint8).reshape(-1,H,W).astype(float)
ref=fr[300]
# compare frame chrome: top band + lower-third band + middle divider
mask=np.zeros((H,W),bool); mask[0:25,:]=1; mask[80:108,:]=1; mask[25:80,92:100]=1
d=[float(np.abs(f-ref)[mask].mean()) for f in fr]
json.dump(d,open('layout.json','w'))
runs=[];cur=None
for i,x in enumerate(d):
    bad=x>=12
    if bad and cur is None: cur=i
    if not bad and cur is not None: runs.append((cur,i));cur=None
if cur is not None: runs.append((cur,len(d)))
print('frames',len(d),'max',max(d),'nonstandard runs:',runs)
