# Face-landmark lip opening per panel at 10fps. Left panel = Newbear, right = Gavin (Dec 8 layout, verified by name plates + faces)
import subprocess,numpy as np,json,sys
import mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions
opt=vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path='face_landmarker.task'),running_mode=vision.RunningMode.IMAGE,num_faces=1)
lm=vision.FaceLandmarker.create_from_options(opt)
A=float(sys.argv[1]) if len(sys.argv)>1 else 0; B=float(sys.argv[2]) if len(sys.argv)>2 else 99999; outf=sys.argv[3] if len(sys.argv)>3 else 'lips_full.json'
W,H=960,540
p=subprocess.Popen(['ffmpeg','-v','error','-ss',str(A),'-t',str(B-A),'-i','episode.mp4','-vf',f'fps=10,scale={W}:{H}','-pix_fmt','rgb24','-f','rawvideo','-'],stdout=subprocess.PIPE)
P={'nb':(18,145,470,395),'gd':(490,145,940,395)}
rows=[];i=0
def mo(img):
    r=lm.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=np.ascontiguousarray(img)))
    if not r.face_landmarks: return -1.0
    L=r.face_landmarks[0]; h,w=img.shape[:2]
    pt=lambda k:np.array([L[k].x*w,L[k].y*h])
    return float(np.linalg.norm(pt(13)-pt(14))/ (np.linalg.norm(pt(10)-pt(152))+1e-6))
while True:
    b=p.stdout.read(W*H*3)
    if len(b)<W*H*3: break
    f=np.frombuffer(b,np.uint8).reshape(H,W,3)
    rows.append([round(A+i/10,1)]+[round(mo(f[y0:y1,x0:x1]),4) for (x0,y0,x1,y1) in P.values()]); i+=1
    if i%3000==0: print(i,flush=True)
json.dump({'cols':['t','nb','gd'],'rows':rows},open(outf,'w')); print('done',len(rows))
