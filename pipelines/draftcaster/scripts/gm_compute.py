import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
import json,re,collections,sys
sys.path.insert(0,_DC_ROOT+'/raw/gm')
from gm_registry import GM
FULL={'Arizona Cardinals':'ARI','Atlanta Falcons':'ATL','Baltimore Ravens':'BAL','Buffalo Bills':'BUF','Carolina Panthers':'CAR','Chicago Bears':'CHI','Cincinnati Bengals':'CIN','Cleveland Browns':'CLE','Dallas Cowboys':'DAL','Denver Broncos':'DEN','Detroit Lions':'DET','Green Bay Packers':'GB','Houston Texans':'HOU','Indianapolis Colts':'IND','Jacksonville Jaguars':'JAX','Kansas City Chiefs':'KC','Las Vegas Raiders':'LV','Los Angeles Chargers':'LAC','Los Angeles Rams':'LAR','Miami Dolphins':'MIA','Minnesota Vikings':'MIN','New England Patriots':'NE','New Orleans Saints':'NO','New York Giants':'NYG','New York Jets':'NYJ','Philadelphia Eagles':'PHI','Pittsburgh Steelers':'PIT','San Francisco 49ers':'SF','Seattle Seahawks':'SEA','Tampa Bay Buccaneers':'TB','Tennessee Titans':'TEN','Washington Commanders':'WAS','Washington Redskins':'WAS','Washington Football Team':'WAS'}
POSMAP={'QB':'QB','WR':'WR','OT':'OL','T':'OL','G':'OL','OG':'OL','C':'OL','OC':'OL','DE':'DL_EDGE','DT':'DL_EDGE','OLB':'DL_EDGE','EDGE':'DL_EDGE','Nose tackle':'DL_EDGE','CB':'DB','S':'DB','FS':'DB','LB':'LB','Linebacker':'LB','RB':'RB','FB':'RB','TE':'TE','K':'ST','PK':'ST','P':'ST','LS':'ST'}
LONG={'Linebacker':'LB','Wide receiver':'WR','Wide reciever':'WR','Kicker':'K','Safety':'S','safety':'S','Running back':'RB','Running Back':'RB','Long snapper':'LS','Quarterback':'QB','Guard':'G','Punter':'P','Cornerback':'CB','Offensive tackle':'OT','Defensive end':'DE','Defensive tackle':'DT','Center':'C'}
prog=json.load(open('fbs_programs.json.parsed'))
idx={}
for s,v in prog.items(): idx[s.lower()]=s; idx[v['full'].lower()]=s
ALIAS={'florida international':'FIU','georgia institute of technology':'Georgia Tech','pitt':'Pittsburgh','louisiana state':'LSU','sam houston state':'Sam Houston','miami':'Miami (FL)'}
def school_conf(c):
    if not c: return None
    c=c.strip()
    if c=='Georgis': c='Georgia'
    c2=re.sub(r'^(University of|The)\s+','',c); c2=re.sub(r'\s+University$','',c2)
    for cand in [c.lower(),c2.lower()]:
        if cand in ALIAS: return prog[ALIAS[cand]]['conf']
        if cand in idx: return prog[idx[cand]]['conf']
    return 'non-FBS'
POWER4={'SEC','Big Ten','Big 12','ACC'}
def school_tier(c):
    conf=school_conf(c)
    if conf in POWER4 or (conf=='Independent' and c and 'Notre Dame' in c): return 'Power 4'
    if conf=='non-FBS': return 'FCS or lower / other'
    return 'Group of 5 / other FBS'
picks=json.load(open('picks_all.json'))
for p in picks:
    p['abbr']=FULL[p['team']]; pos=LONG.get(p['pos'],p['pos']); p['pos_norm']=pos; p['group']=POSMAP[pos]; p['tier']=school_tier(p['college'])
trades=json.load(open('trades_classified.json'))
ras={(r['year'],r['pick']):r['ras'] for r in json.load(open('ras_players.json'))}
for p in picks: p['ras']=ras.get((p['year'],p['pick']))
json.dump(picks,open('picks_enriched.json','w'),indent=0)

def window(ab):
    d=GM[ab]['drafts']
    if len(d)>=2: return d, 'GM tenure with current team (drafts run through 2026)'
    return [2022,2023,2024,2025,2026], 'Team 5-year baseline (2022-2026) because GM has run fewer than 2 drafts with this team'

def stats(ab, yrs):
    ys=set(yrs)
    tp=[p for p in picks if p['abbr']==ab and p['year'] in ys]
    s=collections.OrderedDict()
    s['drafts_in_window']=len(yrs); s['years']=yrs
    s['total_picks']=len(tp); s['picks_per_draft']=round(len(tp)/len(yrs),2)
    dt=[t for t in trades if t['when']=='D' and t['year'] in ys and ab in (t['A'],t['B'])]
    pd=[t for t in trades if t['when']=='PD' and t['year'] in ys and ab in (t['A'],t['B'])]
    s['draft_day_trades']=len(dt); s['draft_day_trades_per_draft']=round(len(dt)/len(yrs),2)
    s['draft_day_trade_ups']=sum(1 for t in dt if t.get('up')==ab)
    s['draft_day_trade_downs']=sum(1 for t in dt if t.get('down')==ab)
    s['draft_day_pick_for_player_trades']=sum(1 for t in dt if t['type']=='pick_for_player')
    s['draft_day_player_acquired']=sum(1 for t in dt if t['type']=='pick_for_player' and t.get('player_buyer')==ab)
    s['draft_day_current_for_future_trades']=sum(1 for t in dt if t['type']=='current_for_future_only')
    s['draft_day_deferred_to_future']=sum(1 for t in dt if t['type']=='current_for_future_only' and t.get('deferred_team')==ab)
    s['r1_trade_ups']=sum(1 for t in dt if t.get('up')==ab and t.get('involves_R1'))
    s['r1_trade_downs']=sum(1 for t in dt if t.get('down')==ab and t.get('involves_R1'))
    s['predraft_pick_trades']=len(pd)
    s['drafts_with_a_draft_day_trade']=len(set(t['year'] for t in dt))
    early=[p for p in tp if p['round']<=3]
    g=collections.Counter(p['group'] for p in early)
    groups=['QB','WR','OL','DL_EDGE','DB','LB','RB','TE','ST']
    s['r1_r3_picks']=len(early)
    s['r1_r3_by_group']={k:g.get(k,0) for k in groups}
    s['r1_r3_share_by_group']={k:round(g.get(k,0)/len(early),3) if early else None for k in groups}
    r1=[p for p in tp if p['round']==1]
    s['r1_picks']=len(r1)
    s['r1_by_group']={k:v for k,v in collections.Counter(p['group'] for p in r1).items()}
    s['r1_positions']=[f"{p['year']} #{p['pick']} {p['player']} ({p['pos_norm']})" for p in sorted(r1,key=lambda p:(p['year'],p['pick']))]
    allt=collections.Counter(p['tier'] for p in tp)
    s['school_tier_all_picks']=dict(allt)
    s['power4_share_all_picks']=round(allt.get('Power 4',0)/len(tp),3) if tp else None
    rs=[p['ras'] for p in tp if p['ras'] is not None]
    s['ras_players_counted']=len(rs)
    s['avg_ras']=round(sum(rs)/len(rs),2) if rs else None
    s['ras_by_year']={}
    for y in yrs:
        ry=[p['ras'] for p in tp if p['year']==y and p['ras'] is not None]
        s['ras_by_year'][str(y)]=round(sum(ry)/len(ry),2) if ry else None
    s['trade_log_draft_day']=[dict(year=t['year'],type=t['type'],role=('up' if t.get('up')==ab else 'down' if t.get('down')==ab else ('acquired player' if t.get('player_buyer')==ab else 'traded player away') if t['type']=='pick_for_player' else ('deferred to future pick' if t.get('deferred_team')==ab else 'acquired current pick for future pick') if t['type']=='current_for_future_only' else 'other'),partner=(t['B'] if t['A']==ab else t['A']),detail=f"{t['A']} to {t['B']}: {t['text']}") for t in sorted(dt,key=lambda t:(t['year'],t['pick']))]
    return s
out={}
for ab in GM:
    yrs,label=window(ab)
    out[ab]=dict(window_label=label, window=stats(ab,yrs), team_2020_2026=stats(ab,list(range(2020,2027))))
# league RAS average
allr=[p['ras'] for p in picks if p['ras'] is not None]
league_ras=sum(allr)/len(allr)
json.dump(dict(teams=out,league_avg_ras=round(league_ras,3)),open('gm_stats.json','w'),indent=1)
print('league avg RAS',round(league_ras,3),len(allr))
for ab,v in out.items():
    w=v['window']
    print(ab, GM[ab]['gm'][:22].ljust(22), w['years'][0], len(w['years']), 'picks',w['total_picks'],'Dtr',w['draft_day_trades'],'up',w['draft_day_trade_ups'],'dn',w['draft_day_trade_downs'],'R1up',w['r1_trade_ups'],'R1dn',w['r1_trade_downs'],'R1-3',w['r1_r3_by_group'],'P4',w['power4_share_all_picks'],'RAS',w['avg_ras'],w['ras_players_counted'])
