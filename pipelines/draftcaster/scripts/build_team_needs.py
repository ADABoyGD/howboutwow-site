#!/usr/bin/env python3
import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
"""Build data/team_needs_2027.json from parsed needs snapshots in raw/needs/."""
import json, re, collections
N=_DC_ROOT+'/raw/needs'; OUT=_DC_ROOT+'/data/team_needs_2027.json'
POS=['QB','RB','WR','TE','OT','IOL','EDGE','DT','LB','CB','S']
PMAP={'QB':'QB','Quarterback':'QB','RB':'RB','Running Back':'RB','WR':'WR','Wide Receiver':'WR','WRS':'WR','TE':'TE','Tight End':'TE',
 'OT':'OT','Offensive Tackle':'OT','IOL':'IOL','Interior Offensive Line':'IOL','OG':'IOL','OC':'IOL','Guard':'IOL','Center':'IOL',
 'EDGE':'EDGE','Edge':'EDGE','OLB':'EDGE','DT':'DT','Defensive Tackle':'DT','DL':'DT','DL3T':'DT','DL5T':'DT','NT':'DT',
 'LB':'LB','Linebacker':'LB','ILB':'LB','CB':'CB','Cornerback':'CB','CBN':'CB','S':'S','Safety':'S','SFTY':'S'}
TEAMS=[('Arizona Cardinals','ARI','Cardinals'),('Atlanta Falcons','ATL','Falcons'),('Baltimore Ravens','BAL','Ravens'),('Buffalo Bills','BUF','Bills'),
 ('Carolina Panthers','CAR','Panthers'),('Chicago Bears','CHI','Bears'),('Cincinnati Bengals','CIN','Bengals'),('Cleveland Browns','CLE','Browns'),
 ('Dallas Cowboys','DAL','Cowboys'),('Denver Broncos','DEN','Broncos'),('Detroit Lions','DET','Lions'),('Green Bay Packers','GB','Packers'),
 ('Houston Texans','HOU','Texans'),('Indianapolis Colts','IND','Colts'),('Jacksonville Jaguars','JAX','Jaguars'),('Kansas City Chiefs','KC','Chiefs'),
 ('Las Vegas Raiders','LV','Raiders'),('Los Angeles Chargers','LAC','Chargers'),('Los Angeles Rams','LAR','Rams'),('Miami Dolphins','MIA','Dolphins'),
 ('Minnesota Vikings','MIN','Vikings'),('New England Patriots','NE','Patriots'),('New Orleans Saints','NO','Saints'),('New York Giants','NYG','Giants'),
 ('New York Jets','NYJ','Jets'),('Philadelphia Eagles','PHI','Eagles'),('Pittsburgh Steelers','PIT','Steelers'),('San Francisco 49ers','SF','Niners'),
 ('Seattle Seahawks','SEA','Seahawks'),('Tampa Bay Buccaneers','TB','Buccaneers'),('Tennessee Titans','TEN','Titans'),('Washington Commanders','WAS','Washington')]
def mp(p):
    p=p.strip()
    if p not in PMAP: raise SystemExit('unmapped pos '+p)
    return PMAP[p]

nfl=json.load(open(f'{N}/nflcom_needs.json'))
extra={'New York Jets':['QB','DT','IOL','LB','WR'],'Dallas Cowboys':['WR','CB','DT','S','Edge'],'Cleveland Browns':['QB','Edge','OT','S','TE']}
nflmap={o['team']:o['needs'] for o in nfl}
nflmap.update(extra)
pfm={o['team']:[n['pos'] for n in o['needs']] for o in json.load(open(f'{N}/pfm_needs.json'))}
mddb=json.load(open(f'{N}/mddb_needs.json'))
dt=json.load(open(f'{N}/drafttek_needs.json'))

# Tankathon round 1 order
import html as H
h=open(f'{N}/tank_mock.html',errors='ignore').read()
seg=h[h.find('mock-draft-board-container'):]
parts=re.split(r'(?=<div class="mock-row nfl")',seg)
order=[]
for p in parts[1:33]:
    pk=int(re.search(r'class="mock-row-pick-number">(\d+)</div>',p).group(1))
    href=re.search(r'<div class="mock-row-logo"><a href="/nfl/([^"]+)"',p).group(1)
    order.append((pk,href))
SLUG={'cardinals':'ARI','falcons':'ATL','ravens':'BAL','bills':'BUF','panthers':'CAR','bears':'CHI','bengals':'CIN','browns':'CLE','cowboys':'DAL','broncos':'DEN','lions':'DET','packers':'GB','texans':'HOU','colts':'IND','jaguars':'JAX','chiefs':'KC','raiders':'LV','chargers':'LAC','rams':'LAR','dolphins':'MIA','vikings':'MIN','patriots':'NE','saints':'NO','giants':'NYG','jets':'NYJ','eagles':'PHI','steelers':'PIT','49ers':'SF','seahawks':'SEA','buccaneers':'TB','titans':'TEN','commanders':'WAS'}
picks=collections.defaultdict(list)
for pk,slug in order: picks[SLUG[slug]].append(pk)

PTS=[3,2,1]
teams=[]
for full,abbr,dtname in TEAMS:
    src={}
    src['nflcom']=[mp(x) for x in nflmap[full]][:3]
    src['pfm']=[mp(x) for x in pfm[full]][:3]
    src['mddb']=[mp(x) for x in mddb[full]][:3]
    t=dt[dtname]['tiers']
    high=[]; 
    for x in t.get('High starter need',[]):
        q=mp(x)
        if q not in high: high.append(q)
    med=[]
    for x in t.get('Medium starter need',[]):
        q=mp(x)
        if q not in med and q not in high: med.append(q)
    score=collections.Counter(); votes=collections.Counter(); bestrank={}
    detail={}
    for sid in ('nflcom','pfm','mddb'):
        for i,q in enumerate(src[sid]):
            score[q]+=PTS[i]; votes[q]+=1; bestrank[q]=min(bestrank.get(q,9),i+1)
    for q in high: score[q]+=2; votes[q]+=1
    for q in med: score[q]+=1
    ranked=sorted(score, key=lambda q:(-score[q], -votes[q], bestrank.get(q,9), POS.index(q)))
    top=ranked[:3]
    needs=[]
    for i,q in enumerate(top,1):
        bits=[]
        for sid,lab in (('nflcom','NFL.com'),('pfm','PFM'),('mddb','MDDB')):
            if q in src[sid]: bits.append(f"{lab} #{src[sid].index(q)+1}")
        if q in high: bits.append('Drafttek high starter need')
        elif q in med: bits.append('Drafttek medium starter need')
        needs.append(dict(rank=i, position=q, score=score[q], sources_listing=votes[q], note='; '.join(bits)))
    teams.append(dict(team=full, abbr=abbr, current_pick=picks[abbr][0] if picks[abbr] else None,
        current_pick_note=('Round 1 picks: '+', '.join(str(x) for x in picks[abbr])) if len(picks[abbr])>1 else ('' if picks[abbr] else 'No Round 1 pick in current Tankathon order'),
        top_3_needs=needs,
        source_needs=dict(nflcom_reuter=src['nflcom'], pfm=src['pfm'], mddb_must_address=src['mddb'], drafttek_high_starter_need=high, drafttek_medium_starter_need=med),
        offseason_moves_log=[]))
teams.sort(key=lambda t:(t['current_pick'] if t['current_pick'] else 99))
by_pos={}
for q in POS:
    lst=[]
    for t in teams:
        for n in t['top_3_needs']:
            if n['position']==q: lst.append(dict(team=t['team'], abbr=t['abbr'], need_rank=n['rank'], current_pick=t['current_pick']))
    lst.sort(key=lambda x:(x['need_rank'], x['current_pick'] or 99))
    by_pos[q]=dict(team_count=len(lst), teams=lst)
out=dict(
 last_updated='2026-12-19',
 phase='Pre-Free Agency (Late Regular Season / CFP)',
 position_codes=POS,
 method=[
  'Four verified team-needs sources were reconciled for each of the 32 teams.',
  'Ordered sources (NFL.com Chad Reuter top five, PFM three needs, MDDB must-address list) use each source\'s top three positions, scored 3 points for #1, 2 for #2, 1 for #3.',
  'Drafttek lists needs by tier, not rank: a position in its High starter need tier gets 2 points, Medium starter need gets 1 point.',
  'Consensus top 3 per team: highest total points, ties broken by number of sources listing the position in a top three or high tier, then best single-source rank.',
  'Position mapping to board codes: Edge/OLB to EDGE; DT/DL/DL3T/DL5T/NT to DT; ILB to LB; OG/OC/interior OL to IOL; nickel CB (CBN) to CB; slot WR (WRS) to WR; safety to S.',
  'current_pick is the team\'s first Round 1 slot in the Tankathon projected 2027 draft order on Dec 19, 2026; extra Round 1 picks from trades are in current_pick_note.',
  'ESPN (Schatz, Reid, NFL Nation, Dec 10) is listed as context only because it names one to three needs per team without consistent ranking and uses broad labels such as defensive back.',
 ],
 sources=[
  dict(id='nflcom_reuter', outlet='NFL.com', author='Chad Reuter', date='2026-12-15', type='draft order and top five needs for every team (entering Week 15)', url='https://www.nfl.com/news/2027-nfl-draft-order-biggest-needs-for-every-team', used_in_consensus=True),
  dict(id='pfm', outlet='Pro Football Mania (PFM)', author='PFM', date='2026-12-11', type='three ranked draft needs per team', url='https://profootballmania.com/nfl-draft/team-needs/', used_in_consensus=True),
  dict(id='mddb', outlet='NFL Mock Draft Database', author='MDDB (compiled from mock draft data)', date='2026-12-19', type='must-address needs per team, ranked by how often analysts mock each position to the team', url='https://www.nflmockdraftdatabase.com/team-needs-2027', used_in_consensus=True),
  dict(id='drafttek', outlet='Drafttek', author='Drafttek staff', date='2026-12-19', type='team needs by tier (High starter need, Medium starter need, etc.) for all 32 team pages', url='https://www.drafttek.com/2027-NFL-Draft-Team-Pages/Cowboys-Draft-Page.asp', used_in_consensus=True),
  dict(id='tankathon_order', outlet='Tankathon', author='Tankathon staff', date='2026-12-19', type='projected 2027 Round 1 draft order (mock draft page, draft order updated after every game)', url='https://www.tankathon.com/nfl/mock_draft', used_in_consensus=False),
  dict(id='espn_schatz', outlet='ESPN', author='Aaron Schatz, Jordan Reid, NFL Nation', date='2026-12-10', type='early offseason needs for free agency and draft (context only)', url='https://www.espn.com/nfl/story/_/id/50726494/2027-nfl-offseason-needs-free-agency-draft-prospects', used_in_consensus=False),
 ],
 teams=teams, by_position=by_pos)
json.dump(out, open(OUT,'w'), indent=2, ensure_ascii=False)
for t in teams:
    print(t['current_pick'], t['abbr'], [(n['position'], n['score']) for n in t['top_3_needs']], '|', t['source_needs'])
print({q:by_pos[q]['team_count'] for q in POS})
