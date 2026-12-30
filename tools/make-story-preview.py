#!/usr/bin/env python3
"""Generate a rights-safe subject preview for a story (no faces, no team logos).
Usage: make-story-preview.py <slug> <title> [category]
Writes public/img/previews/<slug>.png.b64 (build decodes to .png) and prints og_image path.
Add to frontmatter: og_image: "/img/previews/<slug>.png"
"""
import base64, io, os, re, sys, textwrap
from PIL import Image, ImageDraw, ImageFont

NAMES = ["Pickens","Prescott","Schottenheimer","Witten","Woodson","Winston","McCarthy","Keim","Spann-Ford","Revel","Schoonmaker","Garrett","Tomlin","Aubrey","Parsons","Lamb","George Pickens","Dak Prescott","Jerry Jones","Brian Schottenheimer","CeeDee Lamb","Jane Slater","Jason Witten","Darren Woodson","Jameis Winston","J.J. McCarthy","Steve Keim","Brevyn Spann-Ford","Shavon Revel Jr.","Luke Schoonmaker","Jason Garrett","Mike Tomlin","Brandon Aubrey","Micah Parsons","Gavin","Newbear","Cowboys","Giants","Jaguars","Lions"]
def subject(title):
    for n in NAMES:
        if n.lower() in title.lower(): return {"Pickens":"GEORGE PICKENS","Prescott":"DAK PRESCOTT","Lamb":"CEEDEE LAMB"}.get(n,n).upper()
    words=[w for w in re.findall(r"[A-Za-z0-9'.-]+",title) if w.lower() not in ("the","a","an","of","to","in","on","for","and","is","are")]
    return " ".join(words[:3]).upper() or "COWBOYS"
def font(size,bold=True):
    for p in ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]:
        if os.path.exists(p): return ImageFont.truetype(p,size)
    return ImageFont.load_default()
def make(slug,title,cat="News"):
    W,H=1200,630; img=Image.new("RGB",(W,H),(7,18,38)); d=ImageDraw.Draw(img,"RGBA")
    for x in range(W):
        t=x/W; d.line([(x,0),(x,H)],fill=(int(7+18*t),int(18+35*t),int(38+70*t)))
    for i in range(-6,14): d.polygon([(i*130,H),(i*130+260,0),(i*130+330,0),(i*130+70,H)],fill=(255,255,255,10))
    # generic football, no logos
    d.ellipse([820,300,1160,520],fill=(122,72,38,255),outline=(255,255,255,220),width=6)
    d.line([(930,410),(1050,410)],fill=(255,255,255),width=8)
    for x in range(950,1040,22): d.line([(x,392),(x,428)],fill=(255,255,255),width=7)
    d.rectangle([0,0,18,H],fill=(255,138,0))
    d.text((64,52),cat.upper()+"  •  HOW BOUT WOW",font=font(30),fill=(255,178,84))
    subj=subject(title); size=92
    while size>44 and d.textlength(subj,font=font(size))>1020: size-=6
    y=120
    for line in textwrap.wrap(subj,width=max(10,int(1020/(size*0.62))))[:2]:
        d.text((64,y),line,font=font(size),fill=(255,255,255)); y+=size+8
    rest=title
    for line in textwrap.wrap(rest,width=42)[:3]:
        d.text((64,y+18),line,font=font(40,False),fill=(205,220,245)); y+=50
    out=f"public/img/previews/{slug}.png.b64"; os.makedirs(os.path.dirname(out),exist_ok=True)
    buf=io.BytesIO(); img.save(buf,"PNG",optimize=True)
    open(out,"w").write(base64.b64encode(buf.getvalue()).decode())
    print(f"/img/previews/{slug}.png")
if __name__=="__main__":
    make(sys.argv[1],sys.argv[2],sys.argv[3] if len(sys.argv)>3 else "News")
