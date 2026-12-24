import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
import json, statistics as st
from collections import defaultdict
recs=json.load(open('/tmp/recs.json'))
obs=json.load(open('/tmp/fut_obs.json'))
picks=[p for p in json.load(open(_DC_ROOT+'/raw/gm/picks_all.json'))+json.load(open(_DC_ROOT+'/raw/trades/picks_2017_2019.json')) if p['pick']<=300]
CH={k:{int(p):v for p,v in d.items()} for k,d in json.load(open('/tmp/charts_final.json')).items()}
rp=defaultdict(list)
for p in picks: rp[(p['year'],p['round'])].append(p['pick'])
BASE={(c,y,rd):sum(CH[c][p] for p in ps)/len(ps) for c in ('rh','jj','otc') for (y,rd),ps in rp.items()}
YEARS_BASE=list(range(2020,2027))
ROUND_AVG_POOL={c:{rd:st.mean([BASE[(c,y,rd)] for y in YEARS_BASE]) for rd in range(1,8)} for c in ('rh','jj','otc')}
use=[o for o in obs if o['future_giver_role']!='down']
FACTOR={}
for c in ('rh','jj','otc'):
    FACTOR[c]={}
    allsingle=[o[f'ratio_to_baseline_{c}'] for o in use if o['n_future']==1]
    for rd in range(1,8):
        v=[o[f'ratio_to_baseline_{c}'] for o in use if o['n_future']==1 and o['rounds']==[rd]]
        FACTOR[c][rd]=dict(n=len(v),median=st.median(v) if v else None)
    FACTOR[c]['overall_single_median']=st.median(allsingle)
print(json.dumps(FACTOR,indent=0)[:3000])

def fut_value(c, year, fut, mode):
    fy,ahead,rd=fut
    base = BASE.get((c,year,rd), ROUND_AVG_POOL[c][rd])
    if mode=='round_curve':
        f=FACTOR[c][rd]['median'] if (FACTOR[c][rd]['n']>=1 and 0.1<=FACTOR[c][rd]['median']<=1.2) else FACTOR[c]['overall_single_median']
    elif mode=='flat_median':
        f=FACTOR[c]['overall_single_median']
    elif mode=='next_round':
        if rd<7:
            return BASE.get((c,year,rd+1), ROUND_AVG_POOL[c][rd+1]) * (0.8**(ahead-1))
        f=FACTOR[c][rd]['median'] if FACTOR[c][rd]['n']>=1 else 0.5
    elif mode=='undiscounted':
        f=1.0
    v=base*f
    if ahead>=2 and mode!='next_round':
        v=v*f  # extrapolated: apply the one-year factor again per extra year (no isolated 2-year sample)
    return v

def side_value(c, year, cur, fut, mode):
    return sum(CH[c][p] for p in cur)+sum(fut_value(c,year,f,mode) for f in fut)

for r in recs:
    if not r.get('up_team'): continue
    for c in ('rh','jj','otc'):
        for mode in ('round_curve','flat_median','next_round','undiscounted'):
            paid=side_value(c,r['year'],r['up_sent_cur'],r['up_sent_fut'],mode)
            got=side_value(c,r['year'],r['up_received_cur'],r['up_received_fut'],mode)
            r[f'paid_{c}_{mode}']=round(paid,2); r[f'got_{c}_{mode}']=round(got,2)
            r[f'ratio_{c}_{mode}']=round(paid/got,4) if got else None
json.dump(recs,open('/tmp/recs2.json','w'),indent=1)

def S(v):
    v=[x for x in v if x is not None]
    if not v: return None
    return dict(n=len(v),median_overpay_pct=round((st.median(v)-1)*100,1),mean_overpay_pct=round((st.mean(v)-1)*100,1),min_pct=round((min(v)-1)*100,1),max_pct=round((max(v)-1)*100,1))

R1=[r for r in recs if r.get('up_team') and r['target_round']==1 and r['pick_only']]
for mode in ('round_curve','flat_median','next_round','undiscounted'):
  for c in ('rh','jj'):
    qb=[r for r in R1 if r['target_pick_pos']=='QB']
    nq=[r for r in R1 if r['target_pick_pos']!='QB']
    print(mode,c,'QB',S([r[f'ratio_{c}_{mode}'] for r in qb]),'nonQB',S([r[f'ratio_{c}_{mode}'] for r in nq]))
print()
for r in R1:
    if r['target_pick_pos']=='QB':
        print(r['year'],r['up_team'],r['from_pick'],'->',r['target_pick'],r['target_pick_selection'], 'RH rc',r['ratio_rh_round_curve'],'JJ rc',r['ratio_jj_round_curve'],'RH nr',r['ratio_rh_next_round'], 'fut sent',[(f[0],f[2]) for f in r['up_sent_fut']])
