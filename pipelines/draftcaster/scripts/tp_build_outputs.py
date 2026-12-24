import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
import json, csv, statistics as st, random
from collections import defaultdict, Counter
B=_DC_ROOT+'/'
recs=json.load(open('/tmp/recs2.json'))
obs=json.load(open('/tmp/fut_obs.json'))
CH={k:{int(p):v for p,v in d.items()} for k,d in json.load(open('/tmp/charts_final.json')).items()}
picks=[p for p in json.load(open(B+'raw/gm/picks_all.json'))+json.load(open(B+'raw/trades/picks_2017_2019.json')) if p['pick']<=300]
rp=defaultdict(list)
for p in picks: rp[(p['year'],p['round'])].append(p['pick'])
BASE={(c,y,rd):sum(CH[c][p] for p in ps)/len(ps) for c in ('rh','jj','otc') for (y,rd),ps in rp.items()}
POOL={c:{rd:st.mean([BASE[(c,y,rd)] for y in range(2020,2027)]) for rd in range(1,8)} for c in ('rh','jj','otc')}
use=[o for o in obs if o['future_giver_role']!='down']

def pct(v,p):
    v=sorted(v); k=(len(v)-1)*p; f=int(k); c=min(f+1,len(v)-1); return v[f]+(v[c]-v[f])*(k-f)
def r3(x): return None if x is None else round(x,3)
def summ(vals):
    v=sorted(x for x in vals if x is not None)
    if not v: return {'n':0}
    return {'n':len(v),'median_ratio':r3(st.median(v)),'mean_ratio':r3(st.mean(v)),
            'median_overpay_pct':round((st.median(v)-1)*100,1),'mean_overpay_pct':round((st.mean(v)-1)*100,1),
            'p10_ratio':r3(pct(v,0.10)),'p25_ratio':r3(pct(v,0.25)),'p75_ratio':r3(pct(v,0.75)),'p90_ratio':r3(pct(v,0.90)),
            'min_ratio':r3(v[0]),'max_ratio':r3(v[-1]),
            'share_moving_up_team_paid_above_chart':round(sum(1 for x in v if x>1)/len(v),3)}

# ---------------- charts CSV ----------------
with open(B+'data/trade_value_charts.csv','w',newline='') as f:
    w=csv.writer(f); w.writerow(['pick','rich_hill','jimmy_johnson','otc_fitzgerald_spielberger'])
    for p in range(1,263):
        fmt=lambda x: ('%g'%x)
        w.writerow([p,fmt(CH['rh'][p]),fmt(CH['jj'][p]),fmt(CH['otc'][p])])

# ---------------- future discount curve ----------------
curve={}
FACTOR={}
for c in ('rh','jj','otc'):
    allsingle=[o[f'ratio_to_baseline_{c}'] for o in use if o['n_future']==1]
    overall=st.median(allsingle)
    rows=[]
    FACTOR[c]={}
    for rd in range(1,8):
        v=[o[f'ratio_to_baseline_{c}'] for o in use if o['n_future']==1 and o['rounds']==[rd]]
        med=st.median(v) if v else None
        fallback = (len(v)==0) or (med is not None and (med>1.2 or med<0.1))
        model = overall if fallback else med
        FACTOR[c][rd]=model
        nxt = POOL[c][rd+1]/POOL[c][rd] if rd<7 else None
        rows.append({'future_pick_round':rd,'isolated_trades_n':len(v),
                     'observed_median_ratio_to_same_round_avg':r3(med),
                     'observed_min':r3(min(v)) if v else None,'observed_max':r3(max(v)) if v else None,
                     'model_ratio_used':r3(model),'model_discount_pct':round((1-model)*100,1),
                     'fallback_to_overall_median':fallback,
                     'next_round_avg_over_same_round_avg':r3(nxt),
                     'same_round_avg_value_2020_2026_pool':round(POOL[c][rd],1),
                     'modeled_future_pick_value_pool':round(POOL[c][rd]*model,1)})
    curve[c]={'overall_single_future_median_ratio':r3(overall),'by_round':rows}

fut_obs_out=[]
for o in obs:
    fut_obs_out.append({'year':o['year'],'future_giver_role':o['future_giver_role'],
        'future_picks':[f'{f[0]} round {f[2]}' for f in o['futures']],'years_ahead':o['years_ahead'],
        'included_in_curve':o['future_giver_role']!='down',
        'exclusion_reason':'' if o['future_giver_role']!='down' else 'Future pick was a small sweetener added by the team moving down; the residual is dominated by the main pick exchange and is not a usable price for the future pick',
        'implied_value_rh':o['implied_rh'],'baseline_same_round_avg_rh':o['baseline_rh'],'ratio_rh':o['ratio_to_baseline_rh'],
        'implied_value_jj':o['implied_jj'],'baseline_same_round_avg_jj':o['baseline_jj'],'ratio_jj':o['ratio_to_baseline_jj'],
        'trade_text':o['text']})

# ---------------- empirical benchmarks ----------------
main=[r for r in recs if r['sample'].startswith('2020')]
po_main=[r for r in main if r['pick_only'] and r.get('up_team')]
po_all=[r for r in recs if r['pick_only'] and r.get('up_team')]
BUCKETS=['R1 Top 5','R1 6-15','R1 16-32','R2','R3','Day 3 (R4-7)']
bench={}
for scope,src in [('2020_2026',po_main),('2017_2026_with_round1_supplement',po_all)]:
    bench[scope]={}
    for fut_label,ff in [('same_year_picks_only',lambda r:not r['involves_future']),('including_future_pick_trades_future_adjusted',lambda r:True)]:
        bench[scope][fut_label]={}
        for b in BUCKETS:
            rs=[r for r in src if ff(r) and r['bucket']==b]
            bench[scope][fut_label][b]={c:summ([r[f'ratio_{c}_round_curve'] for r in rs]) for c in ('rh','jj','otc')}
        rs=[r for r in src if ff(r)]
        bench[scope][fut_label]['all_buckets']={c:summ([r[f'ratio_{c}_round_curve'] for r in rs]) for c in ('rh','jj','otc')}

# ---------------- QB premium ----------------
R1=[r for r in recs if r.get('up_team') and r['target_round']==1 and r['pick_only']]
qb=[r for r in R1 if r['target_pick_pos']=='QB']
nq=[r for r in R1 if r['target_pick_pos']!='QB']
def deal(r):
    return {'year':r['year'],'sample':r['sample'],'trade_up_team':r['up_team'],'trade_down_team':r['down_team'],
            'from_pick':r['from_pick'],'to_pick':r['target_pick'],'spots_jumped':r['spots_jumped'],
            'selection_at_target_pick':r['target_pick_selection'],
            'trade_up_team_sent_current_picks':r['up_sent_cur'],'trade_up_team_sent_future_picks':[f'{f[0]} round {f[2]}' for f in r['up_sent_fut']],
            'trade_up_team_received_current_picks':r['up_received_cur'],'trade_up_team_received_future_picks':[f'{f[0]} round {f[2]}' for f in r['up_received_fut']],
            'ratio_rh_future_adjusted':r['ratio_rh_round_curve'],'ratio_jj_future_adjusted':r['ratio_jj_round_curve'],
            'ratio_rh_future_picks_undiscounted':r['ratio_rh_undiscounted'],'ratio_jj_future_picks_undiscounted':r['ratio_jj_undiscounted'],
            'trade_text':r['text']}
def perm_p(A,Bs):
    obs_=st.median(A)-st.median(Bs); pool=list(A)+list(Bs); random.seed(7); cnt=0; N=20000
    for i in range(N):
        random.shuffle(pool)
        if st.median(pool[:len(A)])-st.median(pool[len(A):])>=obs_: cnt+=1
    return round(cnt/N,4)
qbprem={'definition':'Round 1 draft-day trade-ups (pick-only trades) where the team moving up selected a QB with the acquired pick, versus all other Round 1 draft-day trade-ups. Ratio = value the moving-up team paid divided by value it received, with future picks valued on the empirical future-pick curve.',
 'qb_trade_ups':[deal(r) for r in sorted(qb,key=lambda r:(r['year'],r['target_pick']))],
 'summary':{}}
for mode in ('round_curve','next_round','undiscounted'):
    qbprem['summary'][mode]={}
    for c in ('rh','jj'):
        qbprem['summary'][mode][c]={'qb':summ([r[f'ratio_{c}_{mode}'] for r in qb]),'non_qb':summ([r[f'ratio_{c}_{mode}'] for r in nq])}
qbprem['summary']['round_curve']['rh']['permutation_p_one_sided_median_difference']=perm_p([r['ratio_rh_round_curve'] for r in qb],[r['ratio_rh_round_curve'] for r in nq])
splits={}
for lab,f in [('jumped_5_or_more_spots',lambda r:r['spots_jumped']>=5),('jumped_fewer_than_5_spots',lambda r:r['spots_jumped']<5),('target_pick_top_12',lambda r:r['target_pick']<=12),('included_future_picks',lambda r:r['involves_future']),('same_year_picks_only',lambda r:not r['involves_future'])]:
    splits[lab]={c:{'qb':summ([r[f'ratio_{c}_round_curve'] for r in qb if f(r)]),'non_qb':summ([r[f'ratio_{c}_round_curve'] for r in nq if f(r)])} for c in ('rh','jj')}
qbprem['splits_future_adjusted']=splits
qbprem['finding']=("With future picks valued on the empirical discount curve, the 10 verified Round 1 QB trade-ups do not show a consistent extra premium over other Round 1 trade-ups: on the Rich Hill chart the median QB trade-up paid about 2 percent above chart value, versus about 2 percent for non-QB trade-ups (permutation p about 0.64). "
  "The QB premium is deal-specific. The biggest QB overpays were Buffalo moving from 12 to 7 for Josh Allen in 2018 (about 29 percent over on Rich Hill) and Chicago moving from 20 to 11 for Justin Fields in 2021 (about 13 percent over after discounting its future first and fourth). Other QB trade-ups, including Kansas City for Mahomes, Houston for Watson, and Baltimore for Lamar Jackson, priced at or below chart value once future picks are discounted. "
  "If future picks are counted at full current-year value with no discount, QB trade-ups look far more expensive (median about 20 percent over on Rich Hill versus about 3 percent for non-QB trade-ups), because 6 of the 10 QB trade-ups included future picks. How future picks are valued decides whether a QB tax appears, which is why the simulator should show the future-pick discount on screen.")
json.dump({'bench':bench,'curve':curve,'FACTOR':FACTOR,'qbprem':qbprem,'fut_obs_out':fut_obs_out},open('/tmp/analysis.json','w'),indent=1)
print('ok')
print(json.dumps(qbprem['summary']['round_curve'],indent=0))
print(json.dumps(splits['jumped_5_or_more_spots']))
for c in ('rh','jj'):
    print(c,[(x['future_pick_round'],x['isolated_trades_n'],x['observed_median_ratio_to_same_round_avg'],x['model_ratio_used']) for x in curve[c]['by_round']])
