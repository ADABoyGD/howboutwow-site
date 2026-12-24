import json, statistics as st
from collections import defaultdict
C=json.load(open('data/consensus_board_2027.json'))
P=C['prospects']
depth={s['id']:s['depth'] for s in C['sources']}
m=defaultdict(list)
for p in P:
    for s,r in p['big_board_ranks'].items(): m[s].append((r,p['consensus_rank']))
def iso_fit(pairs):
    bl=[]
    for x,y in sorted(pairs):
        bl.append([float(y),1.0,[x]])
        while len(bl)>1 and bl[-2][0]>bl[-1][0]:
            b2=bl.pop(); b1=bl.pop(); w=b1[1]+b2[1]
            bl.append([(b1[0]*b1[1]+b2[0]*b2[1])/w,w,b1[2]+b2[2]])
    pts=[]
    for val,w,xs in bl:
        for x in xs: pts.append((x,val))
    return sorted(pts)
def iso_predict(pts,x):
    if x<=pts[0][0]: return pts[0][1]
    if x>=pts[-1][0]: return pts[-1][1]
    for i in range(len(pts)-1):
        x0,y0=pts[i]; x1,y1=pts[i+1]
        if x0<=x<=x1:
            return y0 if x1==x0 else y0+(y1-y0)*(x-x0)/(x1-x0)
fits={s:iso_fit(v) for s,v in m.items()}
for p in P:
    eq=[iso_predict(fits[s],r) for s,r in p['big_board_ranks'].items()]
    p['_eq']=eq
    p['_beq']=st.mean(eq)
    p['_beq_sd']=st.stdev(eq) if len(eq)>1 else None
for i in list(range(0,100,5))+list(range(100,300,10)):
    p=P[i]; print(p['consensus_rank'],p['name'][:20],p['position'],'avgbb',p['avg_big_board'],'n',p['big_boards_counted'],'beq',round(p['_beq'],1),'beq_sd',None if p['_beq_sd'] is None else round(p['_beq_sd'],1),'rawsd', round(st.stdev(p['big_board_ranks'].values()),1) if p['big_boards_counted']>1 else None)
print('===== tier stats')
tiers=[(1,10),(11,32),(33,64),(65,100),(101,170),(171,220),(221,260),(261,300)]
for a,b in tiers:
    t=[p for p in P if a<=p['consensus_rank']<=b]
    raw=[st.stdev(p['big_board_ranks'].values()) for p in t if p['big_boards_counted']>=2]
    eq=[p['_beq_sd'] for p in t if p['big_boards_counted']>=2]
    eq3=[p['_beq_sd'] for p in t if p['big_boards_counted']>=3]
    raw3=[st.stdev(p['big_board_ranks'].values()) for p in t if p['big_boards_counted']>=3]
    f=lambda L: round(st.median(L),1) if L else None
    print(a,b,len(t),'raw med',f(raw),'eq med',f(eq),'raw3 med',f(raw3),'eq3 med',f(eq3), 'n>=2',len(eq),'n>=3',len(eq3))
print('===== top50 spread')
T=[p for p in P if p['consensus_rank']<=50]
for key,f in [('raw',lambda p: st.stdev(p['big_board_ranks'].values())),('eq',lambda p:p['_beq_sd']),('rel_eq',lambda p:p['_beq_sd']/p['consensus_rank'])]:
    s=sorted(T,key=f,reverse=True)
    print(key,'widest',[(p['consensus_rank'],p['name'],p['position'],round(f(p),2),p['big_boards_counted']) for p in s[:6]])
    print(key,'tightest',[(p['consensus_rank'],p['name'],p['position'],round(f(p),2),p['big_boards_counted']) for p in s[-6:]])
for p in T:
    if p['name'] in ('Jordan Seaton','Ashton Hampton','Xavier Gilliam','Cam Coleman','Trevor Goosby'):
        print(p['name'], p['big_board_ranks'], [round(x,1) for x in p['_eq']])
print('===== normalized')
allp=[p for p in P if p['big_boards_counted']>=3]
xs=[p['consensus_rank'] for p in allp]
import math
def locmed(vals_x, vals_y, x, k=12):
    idx=sorted(range(len(vals_x)), key=lambda i: abs(math.log(vals_x[i]+3)-math.log(x+3)))[:k]
    return st.median([vals_y[i] for i in idx])
for lab,f in [('raw',lambda p: st.stdev(p['big_board_ranks'].values())),('eq',lambda p:p['_beq_sd'])]:
    ys=[f(p) for p in allp]
    T=[p for p in P if p['consensus_rank']<=50]
    sc=[(f(p)/locmed(xs,ys,p['consensus_rank']),p) for p in T]
    sc.sort(key=lambda t:-t[0])
    print(lab,'widest',[(p['consensus_rank'],p['name'],p['position'],round(s,2),round(f(p),1),p['big_boards_counted']) for s,p in sc[:8]])
    print(lab,'tightest',[(p['consensus_rank'],p['name'],p['position'],round(s,2),round(f(p),1),p['big_boards_counted']) for s,p in sc[-8:]])
print('===== ratios eq/raw and mock/board')
for a,b in [(1,10),(11,32),(33,64),(65,100),(101,170),(171,220),(221,260),(261,300)]:
    t=[p for p in P if a<=p['consensus_rank']<=b and p['big_boards_counted']>=3]
    rr=[p['_beq_sd']/st.stdev(p['big_board_ranks'].values()) for p in t if st.stdev(p['big_board_ranks'].values())>0]
    print(a,b,len(t),'median eq/raw',round(st.median(rr),2) if rr else None)
for p in P:
    mk=list(p['mock_picks'].values())
    if len(mk)>=3:
        raw=st.stdev(p['big_board_ranks'].values())
        print(p['consensus_rank'],p['name'][:18],'mocksd',round(st.stdev(mk),2),'n',len(mk),'boardsd',round(raw,1),'eqsd',round(p['_beq_sd'],1), 'ratio mock/board', round(st.stdev(mk)/raw,2))
