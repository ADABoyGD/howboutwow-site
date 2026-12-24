import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
import json,re,statistics as st
from collections import defaultdict
B=_DC_ROOT+'/'
raw=json.load(open('/tmp/charts_raw.json'))
JJ={int(k):v for k,v in raw['jj'].items()}; RH={int(k):v for k,v in raw['rh'].items()}
sn=json.load(open('/tmp/sn_charts.json'))
for p in range(257,263): JJ[p]=sn[0][str(p)]
otc=json.load(open(B+'raw/picks/charts_extra/otc_calc_variables.json'))
OTC={int(k):float(v['points']) for k,v in otc['fs_chart']['picks'].items()}
CH={'rh':RH,'jj':JJ,'otc':OTC}
json.dump({k:{str(p):v for p,v in c.items()} for k,c in CH.items()},open('/tmp/charts_final.json','w'))

picks=[p for p in json.load(open(B+'raw/gm/picks_all.json'))+json.load(open(B+'raw/trades/picks_2017_2019.json')) if p['pick']<=300]  # drops supplemental picks (no overall number)
PK={(p['year'],p['pick']):p for p in picks}
ROUND_PICKS=defaultdict(list)
for p in picks: ROUND_PICKS[(p['year'],p['round'])].append(p['pick'])

def rnd_of(year,overall):
    return PK[(year,overall)]['round']

# ---- 2017-2019 R1 draft-day trades ----
import importlib.util
spec=importlib.util.spec_from_file_location('ptp',B+'scripts/tp_parse_trades.py'); ptp=importlib.util.module_from_spec(spec); spec.loader.exec_module(ptp)
units=json.load(open(B+'raw/trades/trade_units_2017_2019.json'))
ABBR={'Arizona':'ARI','Atlanta':'ATL','Baltimore':'BAL','Buffalo':'BUF','Carolina':'CAR','Chicago':'CHI','Cincinnati':'CIN','Cleveland':'CLE','Dallas':'DAL','Denver':'DEN','Detroit':'DET','Green Bay':'GB','Houston':'HOU','Indianapolis':'IND','Jacksonville':'JAX','Kansas City':'KC','Las Vegas':'LV','Oakland':'LV','LA Chargers':'LAC','Los Angeles Chargers':'LAC','LA Rams':'LAR','Los Angeles Rams':'LAR','Miami':'MIA','Minnesota':'MIN','New England':'NE','New Orleans':'NO','NY Giants':'NYG','NY Jets':'NYJ','Philadelphia':'PHI','Pittsburgh':'PIT','San Francisco':'SF','Seattle':'SEA','Tampa Bay':'TB','Tennessee':'TEN','Washington':'WAS'}
old=[]
for u in units:
    if u['when']!='D' or u['pick']>32: continue
    sp=ptp.split_sides(u['text'])
    a=ptp.parse_side(sp[0],u['year']); b=ptp.parse_side(sp[1],u['year'])
    has_pl=any(z['kind']=='player' for z in a+b)
    old.append(dict(idx=None,year=u['year'],pick=u['pick'],A=ABBR[u['frm']],B=ABBR[u['to']],text=u['text'],A_assets=a,B_assets=b,type='pick_for_player' if has_pl else 'move'))
for x in old:
    for s in ('A_assets','B_assets'):
        for z in x[s]:
            if z['kind']=='cur' and (len(z['overall'])!=len(z['rounds']) or 'overall_unassigned' in z):
                print('OLD MISMATCH',x['year'],x['text'])
print('old R1 D trades',len(old))
json.dump(old,open(B+'raw/trades/r1_draft_day_trades_2017_2019_parsed.json','w'),indent=1)

D=json.load(open(B+'raw/trades/draft_day_trades_2020_2026_parsed.json'))

def cur_list(side):
    return sorted(o for z in side if z['kind']=='cur' for o in z['overall'])
def fut_list(side,year):
    return [(z['year'],z['year']-year,r) for z in side if z['kind']=='fut' for r in z['rounds']]
def players(side):
    return [z['desc'] for z in side if z['kind']=='player']

def build(x, sample):
    y=x['year']
    A_cur=cur_list(x['A_assets']); B_cur=cur_list(x['B_assets'])
    A_fut=fut_list(x['A_assets'],y); B_fut=fut_list(x['B_assets'],y)
    A_pl=players(x['A_assets']); B_pl=players(x['B_assets'])
    rec=dict(sample=sample,year=y,note_pick=x['pick'],team_a=x['A'],team_b=x['B'],text=x['text'],
             a_cur=A_cur,b_cur=B_cur,a_fut=A_fut,b_fut=B_fut,a_players=A_pl,b_players=B_pl)
    rec['involves_player']=bool(A_pl or B_pl)
    rec['involves_future']=bool(A_fut or B_fut)
    rec['pick_only']=not rec['involves_player']
    # up team: receives best current pick
    if A_cur and B_cur:
        ba=min(A_cur); bb=min(B_cur)
        if ba<bb: down,up='A','B'
        elif bb<ba: down,up='B','A'
        else: down=up=None
    elif A_cur or B_cur:
        # one side receives only future picks/players: the side giving current picks moved out (deferred)
        down,up=None,None
    else:
        down=up=None
    if up:
        rec['up_team']=x[up]; rec['down_team']=x[down]
        rec['up_sent_cur']=A_cur if up=='A' else B_cur
        rec['up_received_cur']=B_cur if up=='A' else A_cur
        rec['up_sent_fut']=A_fut if up=='A' else B_fut
        rec['up_received_fut']=B_fut if up=='A' else A_fut
        tgt=min(rec['up_received_cur'])
        rec['target_pick']=tgt; rec['target_round']=rnd_of(y,tgt)
        sel=PK.get((y,tgt))
        rec['target_pick_selection']=f"{sel['player']} ({sel['pos']}, {sel['team']})" if sel else ''
        rec['target_pick_pos']=sel['pos'] if sel else ''
        rec['target_pick_team']=sel['team'] if sel else ''
        rec['from_pick']=min(rec['up_sent_cur'])
        rec['spots_jumped']=rec['from_pick']-tgt
    else:
        rec['up_team']=rec['down_team']=None
        if A_cur and not B_cur:
            rec['deferred_team']=x['A']; rec['defer_cur']=A_cur; rec['defer_fut_received']=B_fut; rec['defer_cur_received']=B_cur
        elif B_cur and not A_cur:
            rec['deferred_team']=x['B']; rec['defer_cur']=B_cur; rec['defer_fut_received']=A_fut; rec['defer_cur_received']=A_cur
    return rec

recs=[build(x,'2020-2026 draft-day') for x in D]+[build(x,'2017-2019 Round 1 draft-day supplement') for x in old]
json.dump(recs,open('/tmp/recs.json','w'),indent=1)
from collections import Counter
print(Counter((r['sample'],r['up_team'] is not None, r['pick_only']) for r in recs))
for r in recs:
    if r['up_team'] and r['target_round']==1:
        print(r['year'],r['up_team'],'up from',r['from_pick'],'to',r['target_pick'],'| sel:',r['target_pick_selection'],'| up recv',r['up_received_cur'],r['up_received_fut'],'up sent',r['up_sent_cur'],r['up_sent_fut'],'P' if r['involves_player'] else '')

recs=json.load(open('/tmp/recs.json'))
def val(chart, picks): return sum(CH[chart][p] for p in picks)
def bucket(rec):
    t=rec['target_pick']; rd=rec['target_round']
    if rd==1:
        if t<=5: return 'R1 Top 5'
        if t<=15: return 'R1 6-15'
        return 'R1 16-32'
    if rd==2: return 'R2'
    if rd==3: return 'R3'
    return 'Day 3 (R4-7)'
def summ(vals):
    if not vals: return None
    vals=sorted(vals)
    q=st.quantiles(vals,n=4) if len(vals)>=2 else [vals[0]]*3
    return dict(n=len(vals),median=round(st.median(vals),3),mean=round(st.mean(vals),3),q1=round(q[0],3),q3=round(q[2],3),min=round(vals[0],3),max=round(vals[-1],3))

for r in recs:
    if r.get('up_team'):
        r['bucket']=bucket(r)
        for c in ('rh','jj','otc'):
            paid=val(c,r['up_sent_cur']); got=val(c,r['up_received_cur'])
            r[f'up_sent_cur_{c}']=round(paid,1); r[f'up_received_cur_{c}']=round(got,1)
            if not r['involves_future'] and r['pick_only']:
                r[f'ratio_{c}']=round(paid/got,4)
                r[f'overpay_pct_{c}']=round((paid/got-1)*100,1)
json.dump(recs,open('/tmp/recs.json','w'),indent=1)

main=[r for r in recs if r['sample'].startswith('2020')]
same=[r for r in main if r['pick_only'] and not r['involves_future'] and r.get('up_team')]
print('2020-2026 pick-only same-year move trades',len(same))
for b in ['R1 Top 5','R1 6-15','R1 16-32','R2','R3','Day 3 (R4-7)']:
    rs=[r for r in same if r['bucket']==b]
    print(b, 'RH',summ([r['ratio_rh'] for r in rs]),'JJ',summ([r['ratio_jj'] for r in rs]))
print('ALL', 'RH', summ([r['ratio_rh'] for r in same]),'JJ',summ([r['ratio_jj'] for r in same]))
# future trades
fut=[r for r in main if r['pick_only'] and r['involves_future']]
print('future pick-only',len(fut), 'with up', sum(1 for r in fut if r.get('up_team')))

# ---------- future pick baseline: average chart value of the round in the trade's draft year ----------
BASE={}
for c in ('rh','jj','otc'):
    for (y,rd),ps in ROUND_PICKS.items():
        BASE[(c,y,rd)]=sum(CH[c][p] for p in ps)/len(ps)

fut_obs=[]
for r in recs:
    if not r['sample'].startswith('2020') or not r['pick_only'] or not r['involves_future']:
        continue
    # sides: future giver(s)
    if r.get('up_team'):
        sides=[('up',r['up_sent_cur'],r['up_sent_fut'],r['up_received_cur'],r['up_received_fut']),
               ('down',r['up_received_cur'],r['up_received_fut'],r['up_sent_cur'],r['up_sent_fut'])]
    else:
        sides=[('deferred',r['defer_cur'],[],r['defer_cur_received'],r['defer_fut_received']),
               ('receiver',r['defer_cur_received'],r['defer_fut_received'],r['defer_cur'],[])]
    givers=[s for s in sides if s[2]]
    if len(givers)!=1:
        r['future_obs_status']='future picks on both sides, not isolatable'
        continue
    role,sent_cur,sent_fut,recv_cur,recv_fut=givers[0]
    obs=dict(year=r['year'],text=r['text'],future_giver_role=role,futures=sent_fut,
             n_future=len(sent_fut),years_ahead=sorted(set(f[1] for f in sent_fut)),rounds=sorted(f[2] for f in sent_fut))
    for c in ('rh','jj','otc'):
        implied=val(c,recv_cur)-val(c,sent_cur)
        base=sum(BASE[(c,r['year'],f[2])] for f in sent_fut)
        obs[f'implied_{c}']=round(implied,1); obs[f'baseline_{c}']=round(base,1)
        obs[f'ratio_to_baseline_{c}']=round(implied/base,4) if base else None
    fut_obs.append(obs)
json.dump(fut_obs,open('/tmp/fut_obs.json','w'),indent=1)
for o in fut_obs:
    print(o['year'],o['future_giver_role'],'fut',[(f[1],f[2]) for f in o['futures']],'RH impl',o['implied_rh'],'base',o['baseline_rh'],'ratio',o['ratio_to_baseline_rh'],'| JJ ratio',o['ratio_to_baseline_jj'],'|',o['text'][:150])
