from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, json
OSW='/usr/share/fonts/truetype/sand-box/google/Oswald/Oswald-VariableFont_wght.ttf'
LIB='/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
def font(p,s,w=None):
    f=ImageFont.truetype(p,s)
    if w:
        try: f.set_variation_by_axes([w])
        except Exception: pass
    return f
# logo: public channel avatar 900x900 (youtube @HowBoutWow), alpha by flood from outside shield
def make_logo():
    im=Image.open('/workspace/shorts_20261202/tpl/avatar900.jpg').convert('RGB').crop((40,120,860,780))
    a=np.array(im).astype(int); bg=np.array(a[3,3]); 
    from scipy import ndimage
    d=np.abs(a-bg).sum(2)<40
    lab,n=ndimage.label(d)
    outside=np.isin(lab,[lab[0,0],lab[0,-1],lab[-1,0],lab[-1,-1]])
    # outside navy only (not shield interior): interior navy is a different component
    alpha=np.where(outside,0,255).astype(np.uint8)
    alpha=np.array(Image.fromarray(alpha).filter(ImageFilter.GaussianBlur(1.2)))
    out=Image.fromarray(a.astype(np.uint8)).convert('RGBA'); out.putalpha(Image.fromarray(alpha))
    return out
LOGO=make_logo(); LOGO.save('logo_rgba.png')
W,H=1080,1920
def bg():
    rng=np.random.default_rng(3)
    y=np.linspace(0,1,H)[:,None]
    base=np.zeros((H,W,3),float)
    top=np.array([20,34,70]);bot=np.array([8,16,36])
    base[:]=(top*(1-y)+bot*y)[:,None,:] if False else (top[None,None,:]*(1-y[:,:,None])+bot[None,None,:]*y[:,:,None])
    base+=rng.normal(0,3.0,(H,W,1))
    im=Image.fromarray(np.clip(base,0,255).astype(np.uint8)).convert('RGBA')
    L=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(L)
    for yy in range(1700,1920,70): d.line([(0,yy),(W,yy)],fill=(255,255,255,16),width=3)  # yard lines
    for xx in range(-200,W,160): d.line([(xx,0),(xx+90,H)],fill=(255,255,255,6),width=2)
    im.alpha_composite(L); return im
def hashtags(d):
    f=font(OSW,40,700)
    for txt,x,anc in (('#HOWBOUTWOW',24,'la'),('#HOWBOUTWOW',W-24,'ra')):
        d.text((x,52),txt,font=f,fill=(120,132,160,255),anchor=anc)
def logo_on(im):
    lg=LOGO.resize((400,int(400*LOGO.height/LOGO.width)),Image.LANCZOS)
    im.alpha_composite(lg,((W-lg.width)//2,28))
    return lg.size
def footer(d):
    d.text((W//2,1872),'HOWBOUTWOW.COM',font=font(OSW,44,600),fill=(215,222,236,255),anchor='mm')
def base_bg():
    im=bg(); d=ImageDraw.Draw(im); hashtags(d); logo_on(im); footer(d); return im
def pill(d,x,y,txt,active):
    f=font(LIB,36); w=int(d.textlength(txt,font=f))+54; h=58
    d.rounded_rectangle((x,y,x+w,y+h),radius=29,fill=(13,32,72,235) if True else None,outline=(235,241,250,255) if active else (110,124,152,255),width=3)
    if active: d.ellipse((x+14,y+h//2-7,x+28,y+h//2+7),fill=(120,230,140,255)); d.text((x+38,y+h//2),txt,font=f,fill=(255,255,255,255),anchor='lm')
    else: d.text((x+27,y+h//2),txt,font=f,fill=(190,200,220,255),anchor='lm')
def title(d,hook):
    f=font(OSW,56,700)
    d.multiline_text((W//2,1598),hook,font=f,fill=(240,244,252,255),anchor='mm',align='center',spacing=6)
def fg_stack(top,hook):
    # top: 'nb' or 'gd' = speaker on top. panels (40,360,1000,562) and (40,960,1000,562)
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    for (x,y,w,h,who,act) in ((40,360,1000,562,top,True),(40,960,1000,562,'gd' if top=='nb' else 'nb',False)):
        col=(240,245,252,255) if act else (88,102,134,255); t=9 if act else 4
        d.rectangle((x-t,y-t,x+w+t-1,y+h+t-1),outline=col,width=t)
        pill(d,x+18,y+h-78,'Newbear' if who=='nb' else 'GD',act)
    title(d,hook); return im
def fg_single(who,hook):
    im=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    x,y,w,h=40,360,1000,1160; t=9
    d.rectangle((x-t,y-t,x+w+t-1,y+h+t-1),outline=(240,245,252,255),width=t)
    pill(d,x+18,y+h-78,'Newbear' if who=='nb' else 'GD',True)
    title(d,hook); return im
if __name__=='__main__':
    base_bg().save('bg.png')
    for who in ('nb','gd'):
        fg_stack(who,'HOOK LINE GOES HERE').save(f'fg_stack_{who}_demo.png')
