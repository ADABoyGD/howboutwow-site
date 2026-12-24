for t in 120 160 760 1200 1250 1720; do ffmpeg -v error -y -ss $t -i episode.mp4 -frames:v 1 -vf "crop=600:500:1100:290,scale=300:250" work/gc_$t.png; done
for t in 230 600 990 1350 1850; do ffmpeg -v error -y -ss $t -i episode.mp4 -frames:v 1 -vf "crop=600:500:240:290,scale=300:250" work/nc_$t.png; done
python3 - <<'P'
from PIL import Image,ImageDraw
import glob
fs=sorted(glob.glob('work/gc_*.png'))+sorted(glob.glob('work/nc_*.png'))
g=Image.new('RGB',(300*6,500),'white')
for i,f in enumerate(fs):
  im=Image.open(f); d=ImageDraw.Draw(im)
  if 'gc_' in f:
    for x in (1212,1270): d.rectangle(((x-1100)/2,(293-290)/2,(x+424-1100)/2,(293+492-290)/2),outline='red' if x==1212 else 'lime')
  else: d.rectangle(((328-240)/2,1,(328+424-240)/2,246),outline='lime')
  d.text((5,5),f.split('_')[1],fill='yellow'); g.paste(im,((i%6)*300,(i//6)*250))
g.save('work/croptest.jpg')
P
