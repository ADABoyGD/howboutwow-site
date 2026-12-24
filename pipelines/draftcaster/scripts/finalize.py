#!/usr/bin/env python3
import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
"""Turn raw/computed.json + raw/profiles_input.json into the durable dataset, CSV, sources, and markdown report."""
import json, csv, re, datetime
RAW=_DC_ROOT+'/raw'; DATA=_DC_ROOT+'/data'; REP=_DC_ROOT+'/reports'
c=json.load(open(f'{RAW}/computed.json'))
profiles=json.load(open(f'{RAW}/profiles_input.json'))
decl=json.load(open(f'{RAW}/pfn_declarations.json'))
meas=c['meas']
src={s['id']:s for s in c['sources']}
def key(n):
    n=n.lower().replace('.','').replace("'",'').replace('’','')
    n=re.sub(r'\b(jr|sr|ii|iii|iv)\b','',n)
    return re.sub(r'[^a-z]','',n)
declmap={}
for d in decl: declmap[key(d['name'])]=d
CLS={'JR':'Junior','RJR':'Redshirt junior','SO':'Sophomore','RSO':'Redshirt sophomore','SR':'Senior','RSR':'Redshirt senior'}
rows=[r for r in c['rows'] if r['bb_count']>=3][:60]
def school(s): return 'Ole Miss' if s=='Mississippi' else s
def rng(r):
    if r['mock_count']==0: return 'Day 2'
    a=r['adj_mock']
    if a<=5.5: return 'Top 5'
    if a<=10.5: return 'Top 10'
    if a<=20.5: return 'Mid 1st'
    if a<=32.5 and r['mock_count']>=5: return 'Late 1st'
    if a<=32.5: return 'Late 1st / Day 2'
    return 'Day 2'
NOTES={
 'jeremiahsmith':'Has not declared as of Dec 19; 2026 Heisman winner',
 'drewmestemaker':'Declared Dec 12; consensus mock No. 1',
 'austinsimmons':'Declared Dec 7; mocked far higher than board rank',
 'dylanstewart':'Declared Dec 10; 2026 suspension flags',
 'ashtonhampton':'Declared Dec 15',
 'xaviergilliam':'Kiper: biggest stock riser since season start',
 'archmanning':'Faller: preseason No. 1 pick favorite, now outside top 40',
 'cjcarr':'Mocked well ahead of board rank (QB premium)',
 'darianmensah':'Mocked ahead of board rank (QB premium)',
 'zereouewilliams':'Mocked ahead of board rank',
 'jordanseaton':'Top OT; mocked ahead of board rank',
 'kelleyjones':'Declared Dec 18; Drafttek mocks him to Dallas at 16',
 'trinidadchambliss':'Drafttek mocks him to Pittsburgh at 22',
 'reedharris':'Declared Dec 18',
 'davidstone':'Declared Dec 17',
 'ryancolemanwilliams':'Declared Dec 7',
 'treydezgreen':'Declared Dec 11',
 'gregjohnson':'Declared Dec 12',
 'yhonzaepierre':'Declared Dec 16',
 'elijahpaige':'Declared Dec 14',
 'jacksonharris':'Kiper: among biggest stock risers since August',
 'kjduff':'High ankle surgery; expected back in January',
}
poscount={}
prospects=[]
for i,r in enumerate(rows,1):
    k=r['key']
    poscount[r['pos']]=poscount.get(r['pos'],0)+1
    m=meas.get(k,{})
    d=declmap.get(k)
    cls=CLS.get(m.get('cls_drafttek',''), CLS.get((m.get('cls_cbs') or '').upper(), m.get('cls_cbs','TBD')))
    status='TBD'
    if d: status=('Declared' if d['status']=='Declared' else 'Returning')+f" ({d['date']})"
    elif m.get('cls_cbs')=='Sr': status='Senior, draft eligible'
    else: status='No declaration logged'
    if k=='jeremiahsmith': status='Not declared as of Dec 19'
    name=r['name']
    p=dict(
      consensus_rank=i, position_rank=f"{r['pos']}{poscount[r['pos']]}", name=name, position=r['pos'], school=school(r['school']),
      class_year=cls, draft_status=status,
      height=m.get('height','TBD'), weight=m.get('weight','TBD'),
      avg_big_board=r['avg_bb'], big_boards_counted=r['bb_count'], adjusted_avg_big_board=r['adj_bb'],
      big_board_ranks=r['bb'],
      avg_mock=r['avg_mock'], mocks_counted=r['mock_count'], adjusted_avg_mock=r['adj_mock'],
      mock_picks=r['mock'],
      projected_range=rng(r),
      mddb_consensus_big_board_rank=c['mddb_cb'].get(k), mddb_consensus_mock_pick=c['mddb_cm'].get(k),
      note=NOTES.get(k,''),
    )
    if name in profiles: p['scouting_report']=profiles[name]
    prospects.append(p)
nb=len(c['bb_ids']); nm=len(c['mock_ids'])
meta=dict(
  title='Profiler 2027 NFL Draft Consensus Big Board',
  last_updated='2026-12-19', timezone='America/Chicago',
  big_boards_averaged=nb, mock_drafts_averaged=nm,
  methodology=[
    f'Consensus rank is ordered by adjusted average big board rank across {nb} published big boards (latest edition per analyst).',
    'Adjusted average: when a board of 50 or more players leaves a prospect unranked, that board counts as its depth plus one. Boards shorter than 50 only count where the prospect appears.',
    f'Big board avg and R1 mock avg are simple means over the sources where the prospect appears; appearance counts are stored.',
    f'R1 mock avg: mean pick across {nm} December mock drafts (latest per analyst or outlet). Adjusted R1 mock avg counts a prospect missing from a Round 1 mock as pick 33.',
    'Projected range from adjusted mock: Top 5 (<=5.5), Top 10 (<=10.5), Mid 1st (<=20.5), Late 1st (<=32.5 with 5+ mock appearances), Late 1st / Day 2 (<=32.5 with fewer), Day 2 (no Round 1 mock appearances).',
    'Players reported returning to school (Dante Moore, Oregon; Devon Dampier, Utah) are excluded.',
    'Reference aggregates (MDDB consensus big board and mock, PFN industry consensus, ESPN consensus top 10) are stored for comparison but not averaged in.',
    'Measurables: CBS Sports prospect rankings first, Drafttek or Tankathon when CBS lacks them. Class: Drafttek class codes, CBS year as fallback.',
  ])
out=dict(metadata=meta, sources=c['sources'], prospects=prospects)
json.dump(out, open(f'{DATA}/consensus_board_2027.json','w'), indent=2, ensure_ascii=False)
with open(f'{DATA}/consensus_board_2027.csv','w',newline='') as f:
    w=csv.writer(f)
    w.writerow(['consensus_rank','pos_rank','player','pos','school','class','draft_status','height','weight','avg_big_board','big_boards_counted','avg_mock','mocks_counted','projected_range','mddb_consensus_rank','note'])
    for p in prospects:
        w.writerow([p['consensus_rank'],p['position_rank'],p['name'],p['position'],p['school'],p['class_year'],p['draft_status'],p['height'],p['weight'],p['avg_big_board'],p['big_boards_counted'],p['avg_mock'] if p['avg_mock'] is not None else '',p['mocks_counted'],p['projected_range'],p['mddb_consensus_big_board_rank'] or '',p['note']])
json.dump(dict(last_updated='2026-12-19', sources=c['sources']), open(f'{DATA}/sources_2027.json','w'), indent=2)

# markdown report
L=[]
L.append('# 2027 NFL Draft: Radio-Ready Scouting Reports')
L.append('')
L.append(f'Profiler Consensus Big Board, updated Saturday, Dec 19, 2026. Averages from {nb} big boards and {nm} mock drafts.')
L.append('')
L.append('| Rank | Pos Rank | Player | Pos | School | Big board avg | R1 mock avg | Range |')
L.append('|---|---|---|---|---|---|---|---|')
for p in prospects[:25]:
    L.append(f"| {p['consensus_rank']} | {p['position_rank']} | {p['name']} | {p['position']} | {p['school']} | {p['avg_big_board']} | {p['avg_mock'] if p['avg_mock'] is not None else 'NR'} | {p['projected_range']} |")
L.append('')
order=[p for p in prospects if 'scouting_report' in p]
for p in order:
    s=p['scouting_report']
    L.append(f"## No. {p['consensus_rank']}: {p['name']}, {p['position']}, {p['school']}")
    L.append('')
    L.append(f"**Profile:** {p['height']}, {p['weight']} lbs | {p['class_year']} | {p['position_rank']} | Status: {p['draft_status']}")
    L.append('')
    L.append(f"**Production:** {s['production']}")
    L.append('')
    L.append('**Strengths**')
    for x in s['strengths']: L.append(f'- {x}')
    L.append('')
    L.append('**Weaknesses**')
    for x in s['weaknesses']: L.append(f'- {x}')
    L.append('')
    L.append(f"**Scheme fit / projection:** {s['scheme_fit']}")
    L.append('')
    am = p['avg_mock'] if p['avg_mock'] is not None else 'NR'
    L.append(f"**Draft range:** {p['projected_range']} | big board avg {p['avg_big_board']} ({p['big_boards_counted']}/23 boards) | R1 mock avg {am} ({p['mocks_counted']}/19 mocks)")
    if s.get('note'):
        L.append('')
        L.append(f"**Note:** {s['note']}")
    L.append('')
open(f'{REP}/top_prospects_2027.md','w').write('\n'.join(L))
for p in prospects[:50]:
    print(p['consensus_rank'],p['position_rank'],p['name'],p['position'],p['school'],p['class_year'],p['height'],p['weight'],p['avg_big_board'],p['big_boards_counted'],p['avg_mock'],p['mocks_counted'],p['projected_range'],p['mddb_consensus_big_board_rank'],p['draft_status'],'|',p['note'], 'REPORT' if 'scouting_report' in p else '')
