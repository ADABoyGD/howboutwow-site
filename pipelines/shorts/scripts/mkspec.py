# Dec 11 spec: 2 shorts from XoYqPmQSXx0 + Gavin's opening sponsor read (2 pieces). Caption text is hand-cleaned; timings borrowed from dense whisper words.
import json,re,difflib
W=[]
for f in ['gate4_G_moore.json','gate4_N_nobody.json','gate4_SP.json']: W+=json.load(open(f))['words']
W.sort(key=lambda w:w[0]); D=[]
for w in W:
    if w[1]-w[0]<0.01 and D and abs(w[0]-D[-1][0])<0.06: continue
    if D and abs(w[0]-D[-1][0])<0.02: continue
    D.append(w)
nm=lambda t:re.sub(r'[^a-z0-9]','',t.lower())
def timed(p0,p1,text):
    ref=text.split(); hyp=[w for w in D if p0-0.05<=w[0]<p1-0.02]
    t=[None]*len(ref)
    sm=difflib.SequenceMatcher(None,[nm(x) for x in ref],[nm(w[2]) for w in hyp],autojunk=False)
    for b in sm.get_matching_blocks():
        for k in range(b.size): t[b.a+k]=(max(p0,hyp[b.b+k][0]),min(p1,hyp[b.b+k][1]))
    # interpolate gaps
    for i in range(len(ref)):
        if t[i] is None:
            j=i
            while j<len(ref) and t[j] is None: j+=1
            a=t[i-1][1] if i>0 else p0; b=t[j][0] if j<len(ref) else p1
            n=j-i
            for k in range(n): t[i+k]=(a+(b-a)*k/n,a+(b-a)*(k+1)/n)
    return [[round(x[0],3),round(x[1],3),r] for x,r in zip(t,ref)]
G=[(788.52,793.78,'gd',"I know a lot of people are gonna turn their nose up at the Kellen Moore idea. Here's what I'm thinking there."),
   (794.40,799.76,'gd',"Dak Prescott's got 11 years into this thing. He's not looking to learn the new bells and whistles."),
   (801.40,803.76,'gd',"Kellen Moore knows what Dak Prescott wants."),
   (804.10,805.76,'sgd',"Dak Prescott might like it static."),
   (805.95,808.89,'sgd',"Might not want to be in play action as much as we would like."),
   (809.05,814.03,'sgd',"He might not want as much motion as we would like, but he's gonna score about 30 points per game."),
   (815.19,818.70,'gd',"As long as, you know, he's comfortable with the OC,"),
   (820.30,821.53,'gd',"I don't want Kellen Moore as a head coach."),
   (821.60,822.68,'gd',"I want him as an OC."),
   (823.00,824.80,'gd',"That would free you up to go find"),
   (825.96,829.47,'gd',"a defensive minded head coach with skins on the wall,"),
   (829.82,837.65,'gd',"whether that's Dan Quinn or somebody else that could allow you to put your full emphasis on making sure you get this defense right for Dak's final couple years.")]
N=[(235.34,242.13,'nb',"Nobody wanted him in the end of him, he was out, and it appears nobody wants him. It's actually a present tense thing."),
   (242.37,251.86,'nb',"They kept the guy off the first ballot Hall of Fame, the pettiness associated with this stuff is fascinating relative to the winning on the other side of it."),
   (251.88,263.80,'snb',"And I guess what you're doing if you take the long view is you're taking the cheating scandals and you're taking Tom Brady and then you're saying, well, what did he look like when he didn't have cameras pointed at everyone? And what did he look like without Tom Brady? Not great."),
   (268.80,272.27,'nb',"Was it really Tom Brady? Was it really everything else?"),
   (272.62,276.00,'nb',"That Belichick isn't this genius. He failed in Cleveland."),
   (276.34,278.22,'nb',"He failed after Brady, he failed."),
   (285.79,295.30,'snb',"At the same time, this dude has a Super Bowl game plan in the Hall of Fame because he had to convince Lawrence Taylor and Carl Banks to let Thurman Thomas run for a hundred yards."),
   (295.95,297.62,'nb',"We can't ignore the man's genius.")]
SP=[(37.92,41.08,'gd',"Brought to you by USA Energy Partners."),(45.33,48.30,'gd',"Email Chris at USAEnergyPartners.com.")]
def clip(num,slug,lead,hook,P):
    return {'num':num,'slug':slug,'lead':lead,'hook':hook,'pieces':[[a,b,l] for a,b,l,_ in P],'text':[t for *_,t in P],'words':sum((timed(a,b,t) for a,b,_,t in P),[])}
C={'clips':[clip(1,'gavin_kellen_moore_for_dak','Gavin',"BRING BACK|KELLEN MOORE?",G),clip(2,'newbear_nobody_wants_belichick','Newbear',"NOBODY WANTS|BELICHICK?",N)],
   'sponsor':{'pieces':[[a,b,l] for a,b,l,_ in SP],'start':SP[0][0],'end':SP[-1][1],'layout':'gd','text':' '.join(t for *_,t in SP),'words':sum((timed(a,b,t) for a,b,_,t in SP),[])}}
json.dump(C,open('clips.json','w'),indent=1)
for c in C['clips']: print(c['num'],round(sum(p[1]-p[0] for p in c['pieces']),2),'+sp',round(sum(p[1]-p[0] for p in C['sponsor']['pieces']),2))
print(C['sponsor']['words'])
