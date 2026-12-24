#!/usr/bin/env python3
import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
"""Build the 300-deep 2027 consensus dataset, CSV, sources file from raw/computed_300.json."""
import json, csv, re, collections
RAW=_DC_ROOT+'/raw'; DATA=_DC_ROOT+'/data'
c=json.load(open(f'{RAW}/computed_300.json'))
old=json.load(open(_DC_ROOT+'/backup_top60/consensus_board_2027.json'))
profiles=json.load(open(f'{RAW}/profiles_input.json'))
decl=json.load(open(f'{RAW}/pfn_declarations.json'))
meas_old=json.load(open(f'{RAW}/computed.json'))['meas']
ALIAS={'taejohnson':'brauntaejohnson','sammyomosigho':'samuelomosigho','miquihumphreygrace':'miquisehumphreygrace'}
def key(n):
    n=n.lower().replace('.','').replace("'",'').replace('’','')
    n=re.sub(r'\b(jr|sr|ii|iii|iv)\b','',n)
    k=re.sub(r'[^a-z]','',n)
    return ALIAS.get(k,k)
declmap={key(d['name']):d for d in decl}
RETURNING={k for k,d in declmap.items() if d['status']=='Returning'} | {'dantemoore','devondampier'}

# merge alias duplicates
merged={}
for r in c['rows']:
    k=ALIAS.get(r['key'],r['key'])
    if k not in merged:
        r=dict(r); r['key']=k; merged[k]=r
    else:
        m=merged[k]
        for f in ('bb','mock'):
            for s,v in r[f].items(): m[f].setdefault(s,v)
        m['meas'].update({a:b for a,b in r['meas'].items() if a not in m['meas']})
        if r['name'].startswith('Samuel') or r['name'].startswith("Mi'Quise"): m['name']=r['name']
rows=[r for k,r in merged.items() if k not in RETURNING]
excluded=[(r['name'], declmap.get(r['key'],{}).get('date','')) for k,r in merged.items() if k in RETURNING]

src={s['id']:s for s in c['sources']}
bb_ids=c['bb_ids']; mock_ids=c['mock_ids']; bd=c['bb_depth']
def pct(r):
    v=[]
    for sid in bb_ids:
        D=bd[sid]
        if sid in r['bb']: v.append(r['bb'][sid]/D)
        elif D>=50: v.append((D+1)/D)
    return sum(v)/len(v)
for r in rows:
    bbv=list(r['bb'].values()); mkv=[v for v in r['mock'].values()]
    r['avg_bb']=round(sum(bbv)/len(bbv),1); r['bb_count']=len(bbv)
    r['avg_mock']=round(sum(mkv)/len(mkv),1) if mkv else None; r['mock_count']=len(mkv)
    r['adj_mock']=round(sum(r['mock'].get(s,33) for s in mock_ids)/len(mock_ids),2)
    r['score']=round(pct(r),4)
rows.sort(key=lambda r:(r['score'], r['adj_mock'], -r['bb_count']))
rows=rows[:300]

CBSCLS={'JR':'Junior','SO':'Sophomore','SR':'Senior','FR':'Freshman','RS Junior':'Redshirt junior','RS Sophomore':'Redshirt sophomore','RS Senior':'Redshirt senior'}
DTCLS={'JR':'Junior','RJR':'Redshirt junior','SO':'Sophomore','RSO':'Redshirt sophomore','SR':'Senior','RSR':'Redshirt senior'}
def clean_ht(h):
    if not h: return None
    h=h.replace('-',"'")
    if "'" in h and not h.endswith('"'): h+='"'
    return h
poscount=collections.Counter()
oldmap={key(p['name']):p for p in old['prospects']}
prospects=[]
for i,r in enumerate(rows,1):
    k=r['key']; poscount[r['pos']]+=1
    mo=meas_old.get(k,{}); md=r['meas'].get('drafttek',{}); mp=r['meas'].get('pfn',{}); mt=r['meas'].get('tank',{})
    ht=mo.get('height') or clean_ht(md.get('ht')) or mp.get('ht') or mt.get('ht') or 'TBD'
    wt=mo.get('weight') or md.get('wt') or mp.get('wt') or mt.get('wt') or 'TBD'
    cls=DTCLS.get(md.get('cls','')) or CBSCLS.get(mp.get('cls'), mp.get('cls') if mp.get('cls') not in (None,'','$undefined') else None) or CBSCLS.get((mo.get('cls_cbs') or '').upper()) or 'TBD'
    d=declmap.get(k)
    if d and d['status']=='Declared': status='Declared ('+d['date'].replace('.','')+')'
    elif k=='jeremiahsmith': status='Not declared as of Dec 19'
    elif cls in ('Senior','Redshirt senior'): status='Senior, draft eligible'
    elif cls=='TBD': status='TBD'
    else: status='No declaration logged'
    if r['mock_count']>0:
        rng_mock=True
    if i<=32 or r['mock_count']>=3: rng='Round 1'
    elif i<=64: rng='Round 2'
    elif i<=100: rng='Round 3'
    elif i<=170: rng='Rounds 4-5'
    elif i<=260: rng='Rounds 6-7'
    else: rng='Late Day 3 / Priority FA'
    if rng=='Round 1':
        a=r['adj_mock']
        if a<=5.5: rng='Top 5'
        elif a<=10.5: rng='Top 10'
    o=oldmap.get(k)
    school=r['school']
    school={'Cal':'California','Pittsburgh':'Pitt','Mississippi':'Ole Miss'}.get(school,school)
    p=dict(consensus_rank=i, position_rank=f"{r['pos']}{poscount[r['pos']]}", name=r['name'], position=r['pos'], school=school,
        class_year=cls, draft_status=status, height=ht, weight=str(wt),
        avg_big_board=r['avg_bb'], big_boards_counted=r['bb_count'], consensus_score=r['score'],
        big_board_ranks=dict(sorted(r['bb'].items(), key=lambda x: bb_ids.index(x[0]))),
        avg_mock=r['avg_mock'], mocks_counted=r['mock_count'], adjusted_avg_mock=r['adj_mock'],
        mock_picks=r['mock'], projected_range=rng,
        previous_top60_rank=o['consensus_rank'] if o else None,
        note=o['note'] if o else '')
    if r['name'] in profiles: p['scouting_report']=profiles[r['name']]
    elif o and 'scouting_report' in o: p['scouting_report']=o['scouting_report']
    prospects.append(p)

nb=len(bb_ids); nm=len(mock_ids)
meta=dict(title='Profiler 2027 NFL Draft Consensus Big Board (Top 300)', last_updated='2026-12-19', timezone='America/Chicago',
  depth=300, big_boards_averaged=nb, mock_drafts_averaged=nm,
  methodology=[
   f'Consensus rank uses a depth-adjusted consensus score across {nb} published big boards (latest edition per analyst).',
   'Consensus score: each board rank is divided by that board\'s depth, giving a share of the board. When a board of 50 or more players leaves a prospect unranked, it counts as (depth plus one) divided by depth. Boards shorter than 50 only count where the prospect appears. The score is the mean of those values; lower is better.',
   'Why the change from the top 60 edition: with boards ranging from 25 to 600 deep, the earlier rank-based adjusted average compressed ranks past 100 and lifted players listed on only one deep board. The depth-adjusted score keeps the top of the board stable and orders the full 300 fairly.',
   'Deep boards fetched Dec 19, 2026: Drafttek full board (600), PFN board by Cummings and Infante (340), CBS Sports / Mike Renner top 200 (Dec 9), Tankathon overall board (173, refreshed Dec 19).',
   'Big board avg and R1 mock avg are simple means over the sources where the prospect appears; appearance counts are stored.',
   f'R1 mock avg: mean pick across {nm} December Round 1 mock drafts where the player was mocked in Round 1. Players not mocked in Round 1 show null in JSON and N/A in the CSV.',
   'Projected range: Top 5 or Top 10 when expected slot is in Round 1 and the adjusted R1 mock average (missing Round 1 appearances count as pick 33) is 5.5 or less, or 10.5 or less. Otherwise the band follows expected_draft_slot.',
   'Players listed as returning to school on the PFN declarations tracker (plus Dante Moore and Devon Dampier) are excluded: '+', '.join(n for n,_ in sorted(excluded))+'.',
   'Reference aggregates (MDDB consensus big board and mock, PFN industry consensus, ESPN consensus top 10) are stored for comparison but not averaged in. MDDB consensus and position boards show only the top 100 or about 12 per position publicly.',
   'Measurables: CBS Sports prospect rankings first, then Drafttek, PFN, Tankathon. Class: Drafttek class codes, then PFN, then CBS.',
   'previous_top60_rank stores the rank from the initial top 60 edition for comparison.',
  ],
  excluded_returning=[dict(name=n,date=dt) for n,dt in sorted(excluded)])
srcs=[]
for s in c['sources']:
    s=dict(s)
    if 'deep_note' in s: s['access']=s['access']+'. '+s.pop('deep_note')
    srcs.append(s)
json.dump(dict(metadata=meta,sources=srcs,prospects=prospects),open(f'{DATA}/consensus_board_2027.json','w'),indent=2,ensure_ascii=False)
with open(f'{DATA}/consensus_board_2027.csv','w',newline='') as f:
    w=csv.writer(f)
    w.writerow(['consensus_rank','pos_rank','player','pos','school','class','draft_status','height','weight','avg_big_board','big_boards_counted','consensus_score','r1_mock_avg','mocks_counted','r1_mocks_total','projected_range','previous_top60_rank','has_scouting_report','note'])
    for p in prospects:
        w.writerow([p['consensus_rank'],p['position_rank'],p['name'],p['position'],p['school'],p['class_year'],p['draft_status'],p['height'],p['weight'],p['avg_big_board'],p['big_boards_counted'],p['consensus_score'],p['avg_mock'] if p['avg_mock'] is not None else 'N/A',p['mocks_counted'],19,p['projected_range'],p['previous_top60_rank'] or '', 'yes' if 'scouting_report' in p else '', p['note']])
json.dump(dict(last_updated='2026-12-19', depth=300, sources=srcs), open(f'{DATA}/sources_2027.json','w'), indent=2)
print('prospects',len(prospects),'reports',sum('scouting_report' in p for p in prospects))
print('excluded',sorted(excluded))
print(collections.Counter(p['position'] for p in prospects))
print(collections.Counter(p['projected_range'] for p in prospects))
for p in prospects[:60]:
    print(p['consensus_rank'],p['position_rank'],p['name'],p['position'],p['school'],p['avg_big_board'],p['big_boards_counted'],p['avg_mock'],p['projected_range'],'prev',p['previous_top60_rank'])
