import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
import json, csv
B=_DC_ROOT+'/'
A=json.load(open('/tmp/analysis.json'))
rows={x['trade_id']:x for x in csv.DictReader(open(B+'data/historical_trades_2020_2026.csv'))}
charts=[]
for x in csv.DictReader(open(B+'data/trade_value_charts.csv')):
    charts.append({'pick':int(x['pick']),'rich_hill':float(x['rich_hill']),'jimmy_johnson':float(x['jimmy_johnson']),'otc_fitzgerald_spielberger':float(x['otc_fitzgerald_spielberger'])})
TEAM={'ARI':'Arizona','ATL':'Atlanta','BAL':'Baltimore','BUF':'Buffalo','CAR':'Carolina','CHI':'Chicago','CIN':'Cincinnati','CLE':'Cleveland','DAL':'Dallas','DEN':'Denver','DET':'Detroit','GB':'Green Bay','HOU':'Houston','IND':'Indianapolis','JAX':'Jacksonville','KC':'Kansas City','LAC':'LA Chargers','LAR':'LA Rams','LV':'Las Vegas','MIA':'Miami','MIN':'Minnesota','NE':'New England','NO':'New Orleans','NYG':'NY Giants','NYJ':'NY Jets','PHI':'Philadelphia','PIT':'Pittsburgh','SF':'San Francisco','SEA':'Seattle','TB':'Tampa Bay','TEN':'Tennessee','WAS':'Washington'}
def ordinal(n):
    n=int(n); suf='th' if 10<=n%100<=20 else {1:'st',2:'nd',3:'rd'}.get(n%10,'th'); return f'{n}{suf}'
def joinlist(items):
    if not items: return ''
    if len(items)==1: return items[0]
    return ', '.join(items[:-1])+' and '+items[-1]
def phrase(cur,fut):
    items=[f'No. {c}' for c in cur.split()]
    for f in fut.split():
        fy,rd=f.split('R'); rd=int(rd)
        items.append(f'a {fy} 1st' if rd==1 else f'a {fy} {ordinal(rd)}-rounder')
    return joinlist(items)
def verdict(v):
    p=round((v-1)*100,1)
    if p>1: return f'{p}% over chart value'
    if p<-1: return f'{abs(p)}% under chart value'
    return 'a price about even with chart value'
THE={'NYG','NYJ','LAR','LAC'}
def comp(tid,bucket,lesson):
    x=rows[tid]
    up=TEAM[x['moved_up_team']]; dn=TEAM[x['moved_down_team']]
    up_line=('the '+up) if x['moved_up_team'] in THE else up
    dn_line=('the '+dn) if x['moved_down_team'] in THE else dn
    sent=phrase(x['moved_up_sent_current_picks'],x['moved_up_sent_future_picks'])
    recv=phrase(x['moved_up_received_current_picks'],x['moved_up_received_future_picks'])
    sel=x['selection_at_target_pick'].rsplit(' (',1)[0]; pos=x['position_selected_at_target_pick']
    line=f"In {x['draft_year']}, {up_line} moved up from No. {x['from_pick']} to No. {x['target_pick']} with {dn_line}, sending {sent} for {recv}, and drafted {sel} ({pos})."
    rh=float(x['ratio_paid_over_received_rh_future_adjusted']); jj=float(x['ratio_paid_over_received_jj_future_adjusted'])
    return {'comp_id':tid,'jump_bucket':bucket,'year':int(x['draft_year']),'sample':x['sample'],
      'trade_up_team':x['moved_up_team'],'trade_down_team':x['moved_down_team'],
      'from_pick':int(x['from_pick']),'target_pick':int(x['target_pick']),'spots_jumped':int(x['spots_jumped']),
      'selection_at_target_pick':x['selection_at_target_pick'],'qb_trade_up':x['qb_trade_up']=='True',
      'includes_future_picks':x['involves_future_picks']=='True',
      'trade_up_team_sent':{'current_picks':[int(i) for i in x['moved_up_sent_current_picks'].split()],'future_picks':x['moved_up_sent_future_picks'].split()},
      'trade_up_team_received':{'current_picks':[int(i) for i in x['moved_up_received_current_picks'].split()],'future_picks':x['moved_up_received_future_picks'].split()},
      'ratio_paid_over_received_rh_future_adjusted':rh,'ratio_paid_over_received_jj_future_adjusted':jj,
      'on_screen_line':line,
      'on_screen_value_line':f"Rich Hill chart: {(up_line + ' paid ')}{verdict(rh)}. Jimmy Johnson chart: {up_line} paid {verdict(jj)}.",
      'lesson':lesson,'source_trade_text':x['trade_text']}

comps=[
 comp('T108','Top 5','Getting into the top 5 takes a future 1st on top of current picks. Houston also got No. 105 back, which kept the price manageable.'),
 comp('T175','Top 5','Jacksonville moved from 5 to 2 for Travis Hunter by adding a future 1st, and got Nos. 104 and 200 back.'),
 comp('T001','Top 5','Chicago moved up one spot to No. 2 for Mitchell Trubisky. On the Rich Hill chart the package came in under value, a reminder that one-spot jumps are priced by leverage, not just the chart.'),
 comp('T007','Picks 6-12','Buffalo sent its 1st and two 2nds to climb from 12 to 7 for Josh Allen, the largest QB trade-up overpay in the sample.'),
 comp('T047','Picks 6-12','Chicago jumped nine spots for Justin Fields using a future 1st and 4th. Discount those future picks and the deal is about 13 percent over Rich Hill value; count them at full value and it looks far richer.'),
 comp('T002','Picks 6-12','Kansas City moved from 27 to 10 for Patrick Mahomes with No. 27, No. 91 and a future 1st. With the future 1st discounted, it priced close to chart value.'),
 comp('T003','Picks 6-12','Houston gave Cleveland No. 25 and a future 1st to move up to No. 12 for Deshaun Watson.'),
 comp('T075','Picks 6-12','Detroit climbed 20 spots from 32 to 12 for Jameson Williams by packaging its 1st, 2nd and 3rd, and got No. 46 back.'),
 comp('T009','Picks 13-22','New Orleans moved from 27 to 14 for Marcus Davenport with a future 1st, a classic future-1st price for a mid-first jump.'),
 comp('T048','Picks 13-22','The Jets moved from 23 to 14 for Alijah Vera-Tucker and sent two 3rds, getting No. 143 back.'),
 comp('T148','Picks 13-22','Minnesota moved from 23 to 17 for Dallas Turner using future 3rd and 4th round picks instead of current ones.'),
 comp('T021','Picks 13-22','The Chargers moved from 37 to 23 for Kenneth Murray by sending a 2nd and a 3rd.'),
 comp('T211','Late Round 1','Philadelphia moved from 23 to 20 for Makai Lemon by sending two 4ths, and Dallas added a future 7th to the return.'),
 comp('T023','Late Round 1','Green Bay moved from 30 to 26 for Jordan Love by adding a 4th. Late first-round jumps are usually settled with a Day 2 or Day 3 sweetener.'),
 comp('T176','Late Round 1','The Giants moved from 34 to 25 for Jaxson Dart by sending a 3rd and a future 3rd.'),
 comp('T013','Late Round 1','Baltimore moved from 52 to 32 for Lamar Jackson with No. 52, No. 125 and a future 2nd, getting No. 132 back.'),
 comp('T083','Round 2','Green Bay sent two 2nds, Nos. 53 and 59, to move up to No. 34 for Christian Watson.'),
 comp('T113','Round 2','Tennessee moved up to No. 33 for Will Levis with a future 3rd in the package, and got No. 81 back.'),
 comp('T154','Round 2','The Rams moved from 52 to 39 for Braden Fiske with a 5th and a future 2nd.'),
 comp('T030','Round 3','New Orleans sent four picks (4th, 5th, 6th and 7th) to move from 130 to 105 for Adam Trautman. Volume of late picks rarely adds up to one early Day 2 pick on the Jimmy Johnson chart.'),
 comp('T093','Round 3','Carolina moved from 137 to 94 for Matt Corral with a future 3rd, a common way to buy a Day 2 pick without giving up current ones.'),
]
for c in comps: print(c['comp_id'],c['on_screen_line'],'||',c['on_screen_value_line'])
json.dump(comps,open('/tmp/comps.json','w'),indent=1)
