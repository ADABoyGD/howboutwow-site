#!/usr/bin/env python3
import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
"""Build the 2027 Profiler consensus big board from parsed source files in pipelines/draftcaster/raw.
Re-run after refreshing raw source snapshots. Outputs data/consensus_board_2027.json and .csv."""
import json, re, csv, os, glob
RAW=_DC_ROOT+'/raw'; DATA=_DC_ROOT+'/data'
MDDB='https://www.nflmockdraftdatabase.com'

def key(n):
    n=n.lower().replace('.','').replace("'",'').replace('’','')
    n=re.sub(r'\b(jr|sr|ii|iii|iv)\b','',n)
    k=re.sub(r'[^a-z]','',n)
    return {'taejohnson':'brauntaejohnson'}.get(k,k)

POSMAP={'DL':'DT','DL3T':'DT','DL1T':'DT','DE':'EDGE','OLB':'EDGE','ILB':'LB','SAF':'S','OG':'IOL','C':'IOL','G':'IOL','OL':'IOL','DB':'CB'}
def normpos(p):
    p=p.split('/')[0].strip()
    return POSMAP.get(p,p)
SCHOOLMAP={'Ole Miss':'Mississippi','Miami':'Miami (FL)','Miami (Fla.)':'Miami (FL)','Arizona St.':'Arizona State','Miss. State':'Mississippi State','Mississippi St.':'Mississippi State','Penn St.':'Penn State','Boise St.':'Boise State','Ohio St.':'Ohio State','Oklahoma St.':'Oklahoma State','New Mexico St.':'New Mexico State'}
def normschool(s): return SCHOOLMAP.get(s.strip(), s.strip())

players={}
def P(name):
    k=key(name)
    if k not in players:
        players[k]=dict(key=k,name=name.strip(),pos_votes={},school_votes={},bb={},mock={})
    return players[k]
def vote(p,field,val):
    if val: p[field][val]=p[field].get(val,0)+1

mddb=json.load(open(f'{RAW}/mddb_parsed.json'))

# ---- Big board sources (latest edition per analyst) ----
BB_MDDB=[
 # id, file, outlet, author, date, url slug
 ('fox_rang','_big-boards_2027_fox-sports-2027-rob-rang-big-board_date_2026-12-17.txt','Fox Sports','Rob Rang','2026-12-17','/big-boards/2027/fox-sports-2027-rob-rang-big-board?date=2026-12-17'),
 ('yahoo_edholm','_big-boards_2027_yahoo-2027-eric-edholm-big-board_date_2026-12-18.txt','Yahoo Sports','Eric Edholm','2026-12-18','/big-boards/2027/yahoo-2027-eric-edholm-big-board?date=2026-12-18'),
 ('cbs_renner_board','_big-boards_2027_cbs-2027-michael-renner-big-board_date_2026-12-09.txt','CBS Sports','Mike Renner','2026-12-09','/big-boards/2027/cbs-2027-michael-renner-big-board?date=2026-12-09'),
 ('si_manzano','_big-boards_2027_si-2027-gilbert-manzano-big-board_date_2026-12-08.txt','Sports Illustrated','Gilbert Manzano','2026-12-08','/big-boards/2027/si-2027-gilbert-manzano-big-board?date=2026-12-08'),
 ('athletic_brugler','_big-boards_2027_the-athletic-2027-dane-brugler-big-board_date_2026-11-12.txt','The Athletic','Dane Brugler','2026-11-12','/big-boards/2027/the-athletic-2027-dane-brugler-big-board?date=2026-11-12'),
 ('sportstalk_teets','_big-boards_2027_sports-talk-2027-sam-teets-big-board_date_2026-12-04.txt','Sports Talk','Sam Teets','2026-12-04','/big-boards/2027/sports-talk-2027-sam-teets-big-board?date=2026-12-04'),
 ('finsfaithful_albarran','_big-boards_2027_fins-faithful-2027-george-albarran-big-board_date_2026-12-07.txt','Fins Faithful','George Albarran','2026-12-07','/big-boards/2027/fins-faithful-2027-george-albarran-big-board?date=2026-12-07'),
 ('fs365_lundberg','_big-boards_2027_football-scout-365-2027-brandon-lundberg-big-board_date_2026-11-20.txt','Football Scout 365','Brandon Lundberg','2026-11-20','/big-boards/2027/football-scout-365-2027-brandon-lundberg-big-board?date=2026-11-20'),
 ('rosterwatch_carpentier','_big-boards_2027_roster-watch-2027-cody-carpentier-big-board_date_2026-11-26.txt','Roster Watch','Cody Carpentier','2026-11-26','/big-boards/2027/roster-watch-2027-cody-carpentier-big-board?date=2026-11-26'),
 ('devyroyale_williams','_big-boards_2027_the-devy-royale-2027-christian-williams-big-board_date_2026-11-27.txt','The Devy Royale','Christian Williams','2026-11-27','/big-boards/2027/the-devy-royale-2027-christian-williams-big-board?date=2026-11-27'),
 ('draftcountdown_lamb','_big-boards_2027_draft-countdown-2027-brian-lamb-big-board_date_2026-11-16.txt','Draft Countdown','Brian Lamb','2026-11-16','/big-boards/2027/draft-countdown-2027-brian-lamb-big-board?date=2026-11-16'),
 ('lastword_keech','_big-boards_2027_last-word-on-sports-2027-david-keech-big-board_date_2026-11-14.txt','Last Word on Sports','David Keech','2026-11-14','/big-boards/2027/last-word-on-sports-2027-david-keech-big-board?date=2026-11-14'),
 ('yahoo_tice','_big-boards_2027_yahoo-2027-nate-tice-big-board_date_2026-11-07.txt','Yahoo Sports','Nate Tice','2026-11-07','/big-boards/2027/yahoo-2027-nate-tice-big-board?date=2026-11-07'),
 ('ourlads','_big-boards_2027_ourlads-2027-big-board_date_2026-11-06.txt','Ourlads','Ourlads staff','2026-11-06','/big-boards/2027/ourlads-2027-big-board?date=2026-11-06'),
 ('draftcountdown_bosarge','_big-boards_2027_draft-countdown-2027-brian-bosarge-big-board_date_2026-10-31.txt','Draft Countdown','Brian Bosarge','2026-10-31','/big-boards/2027/draft-countdown-2027-brian-bosarge-big-board?date=2026-10-31'),
 ('gamehaus_ditullio','_big-boards_2027_the-game-haus-2027-joe-ditullio-big-board_date_2026-10-28.txt','The Game Haus','Joe DiTullio','2026-10-28','/big-boards/2027/the-game-haus-2027-joe-ditullio-big-board?date=2026-10-28'),
 ('sparkscouting','_big-boards_2027_sparkscouting-2027-big-board_date_2026-10-26.txt','Sparq Scouting','Sparq Scouting staff','2026-10-26','/big-boards/2027/sparkscouting-2027-big-board?date=2026-10-26'),
 ('realgm_risdon','_big-boards_2027_realgm-2027-jeff-risdon-big-board_date_2026-10-24.txt','RealGM','Jeff Risdon','2026-10-24','/big-boards/2027/realgm-2027-jeff-risdon-big-board?date=2026-10-24'),
]
sources=[]
def add_bb(sid, rows, depth):
    for n,name,pos,school in rows:
        p=P(name); p['bb'][sid]=n
        vote(p,'pos_votes',normpos(pos)); vote(p,'school_votes',normschool(school))

for sid,f,outlet,author,date,slug in BB_MDDB:
    rows=mddb[f]; depth=max(r[0] for r in rows)
    add_bb(sid,[(r[0],r[1],r[2],r[3]) for r in rows],depth)
    sources.append(dict(id=sid,outlet=outlet,author=author,date=date,type='big_board',depth=depth,url=MDDB+slug,access='MDDB mirror of the published board (public page)',in_average=True))

# Tankathon (direct)
tank=json.load(open(f'{RAW}/tank_bb.json'))
add_bb('tankathon',[(r['n'],r['name'],r['pos'],r['school']) for r in tank],len(tank))
sources.append(dict(id='tankathon',outlet='Tankathon',author='Tankathon staff',date='2026-12-13',type='big_board',depth=len(tank),url='https://www.tankathon.com/nfl/big_board',access='Direct (page says rankings updated 6 days before Dec 19; MDDB dates it 12/13/26)',in_average=True))
# CBS prospect rankings direct: identical to Renner 12/9 board, kept as verification only
sources.append(dict(id='cbs_rankings_page',outlet='CBS Sports',author='CBS Sports (matches Mike Renner board)',date='2026-12-09',type='big_board',depth=200,url='https://www.cbssports.com/nfl/draft/prospect-rankings/',access='Direct; order matches Renner 12/9 board on MDDB, so counted once via cbs_renner_board',in_average=False))
# Drafttek direct
dt=json.load(open(f'{RAW}/drafttek_bb.json'))
add_bb('drafttek',[(r['n'],r['name'],r['pos'],r['school']) for r in dt],len(dt))
sources.append(dict(id='drafttek',outlet='Drafttek',author='Drafttek staff',date='2026-12-19',type='big_board',depth=len(dt),url='https://www.drafttek.com/2027-NFL-Draft-Big-Board/Top-NFL-Draft-Prospects-2027-Page-1.asp',access='Direct',in_average=True))
# PFN direct
pfn=json.load(open(f'{RAW}/pfn_bb.json'))
add_bb('pfn',[(r['n'],r['name'],re.sub(r'\d','',r['posrk']),r['school']) for r in pfn],len(pfn))
sources.append(dict(id='pfn',outlet='Pro Football Network',author='Ian Cummings and Jacob Infante',date='2026-12-14',type='big_board',depth=len(pfn),url='https://www.profootballnetwork.com/nfl-draft-hq/big-board',access='Direct',in_average=True))

# ESPN Kiper (Dec 4) and Reid (Dec 2) from fetched markdown
def parse_espn(path):
    m=open(path).read(); out=[]
    for mm in re.finditer(r'## (\d+)\. ([^,]+), ([^,]+), ([^\n*]+)\*?',m):
        out.append((int(mm.group(1)),mm.group(2).strip(),mm.group(3).strip(),mm.group(4).strip()))
    # dedupe by rank
    seen=set(); res=[]
    for r in out:
        if r[0] in seen: continue
        seen.add(r[0]); res.append(r)
    return res
kip=parse_espn(f'{RAW}/espn_kiper_bigboard.md')
add_bb('espn_kiper',kip,max(r[0] for r in kip))
sources.append(dict(id='espn_kiper',outlet='ESPN',author='Mel Kiper Jr.',date='2026-12-04',type='big_board',depth=len(kip),url='https://www.espn.com/nfl/story/_/id/50182998',access='Direct via fetch (ESPN blocks curl with HTTP 202)',in_average=True))
reid=parse_espn(f'{RAW}/espn_reid_top50.md')
add_bb('espn_reid',reid,max(r[0] for r in reid))
sources.append(dict(id='espn_reid',outlet='ESPN',author='Jordan Reid',date='2026-12-02',type='big_board',depth=len(reid),url='https://www.espn.com/nfl/draft2027/story/_/id/50068479/2027-nfl-draft-rankings-jordan-reid-top-prospects-players-positions',access='Direct via fetch; ESPN position rankings page (Dec 16) lists Reid board last updated Dec 15, full updated list not separately retrievable',in_average=True))

bb_ids=[s['id'] for s in sources if s['type']=='big_board' and s['in_average']]
bb_depth={s['id']:s['depth'] for s in sources}

# ---- Mock drafts ----
MOCK_MDDB=[
 ('mock_usatoday','_mock-drafts_2027_usa-today-2027-michael-middlehurst-schwartz_date_2026-12-18.txt','USA Today','Michael Middlehurst-Schwartz','2026-12-18','/mock-drafts/2027/usa-today-2027-michael-middlehurst-schwartz?date=2026-12-18'),
 ('mock_atoz','_mock-drafts_2027_a-to-z-sports-2027_date_2026-12-18.txt','A to Z Sports','A to Z Sports staff','2026-12-18','/mock-drafts/2027/a-to-z-sports-2027?date=2026-12-18'),
 ('mock_pfn_cummings','_mock-drafts_2027_pro-football-network-2027-ian-cummings_date_2026-12-18.txt','Pro Football Network','Ian Cummings','2026-12-18','/mock-drafts/2027/pro-football-network-2027-ian-cummings?date=2026-12-18'),
 ('mock_fansided','_mock-drafts_2027_fansided-2027-cody-williams_date_2026-12-18.txt','FanSided','Cody Williams','2026-12-18','/mock-drafts/2027/fansided-2027-cody-williams?date=2026-12-18'),
 ('mock_athlon','_mock-drafts_2027_athlon-sports-2027-luke-easterling_date_2026-12-17.txt','Athlon Sports','Luke Easterling','2026-12-17','/mock-drafts/2027/athlon-sports-2027-luke-easterling?date=2026-12-17'),
 ('mock_jetpress','_mock-drafts_2027_the-jet-press-2027-mike-luciano_date_2026-12-17.txt','The Jet Press','Mike Luciano','2026-12-17','/mock-drafts/2027/the-jet-press-2027-mike-luciano?date=2026-12-17'),
 ('mock_draftwire','_mock-drafts_2027_draftwire-2027-curt-popejoy_date_2026-12-17.txt','Draftwire (USA Today)','Curt Popejoy','2026-12-17','/mock-drafts/2027/draftwire-2027-curt-popejoy?date=2026-12-17'),
 ('mock_espn_yates','_mock-drafts_2027_espn-2027-field-yates_date_2026-12-16.txt','ESPN','Field Yates','2026-12-16','/mock-drafts/2027/espn-2027-field-yates?date=2026-12-16'),
 ('mock_atoz_stanley','_mock-drafts_2027_a-to-z-sports-2027-austin-stanley_date_2026-12-16.txt','A to Z Sports','Austin Stanley','2026-12-16','/mock-drafts/2027/a-to-z-sports-2027-austin-stanley?date=2026-12-16'),
 ('mock_cbs_renner','_mock-drafts_2027_cbs-2027-michael-renner_date_2026-12-15.txt','CBS Sports','Mike Renner','2026-12-15','/mock-drafts/2027/cbs-2027-michael-renner?date=2026-12-15'),
 ('mock_draftblaster','_mock-drafts_2027_draftblaster-2027_date_2026-12-15.txt','DraftBlaster','DraftBlaster staff','2026-12-15','/mock-drafts/2027/draftblaster-2027?date=2026-12-15'),
 ('mock_pff','_mock-drafts_2027_pro-football-focus-2027-daire-carragher_date_2026-12-14.txt','PFF','Daire Carragher','2026-12-14','/mock-drafts/2027/pro-football-focus-2027-daire-carragher?date=2026-12-14'),
 ('mock_si_melo','_mock-drafts_2027_si-2027-justin-melo_date_2026-12-14.txt','Sports Illustrated','Justin Melo','2026-12-14','/mock-drafts/2027/si-2027-justin-melo?date=2026-12-14'),
 ('mock_spinzone','_mock-drafts_2027_nfl-spin-zone-2027-sayre-bedinger_date_2026-12-14.txt','NFL Spin Zone','Sayre Bedinger','2026-12-14','/mock-drafts/2027/nfl-spin-zone-2027-sayre-bedinger?date=2026-12-14'),
 ('mock_nflmocks_vaughan','_mock-drafts_2027_nfl-mocks-2027-tarringo-basile-vaughan_date_2026-12-13.txt','NFL Mocks','Tarringo Basile-Vaughan','2026-12-13','/mock-drafts/2027/nfl-mocks-2027-tarringo-basile-vaughan?date=2026-12-13'),
 ('mock_si_druin','_mock-drafts_2027_si-2027-donnie-druin_date_2026-12-12.txt','Sports Illustrated','Donnie Druin','2026-12-12','/mock-drafts/2027/si-2027-donnie-druin?date=2026-12-12'),
 ('mock_pfn_sheath','_mock-drafts_2027_pro-football-network-2027-cameron-sheath_date_2026-12-12.txt','Pro Football Network','Cameron Sheath','2026-12-12','/mock-drafts/2027/pro-football-network-2027-cameron-sheath?date=2026-12-12'),
]
mock_meta={}
for sid,f,outlet,author,date,slug in MOCK_MDDB:
    rows=mddb[f]; depth=max(r[0] for r in rows)
    for n,name,pos,school in rows:
        p=P(name); p['mock'][sid]=n
        vote(p,'pos_votes',normpos(pos)); vote(p,'school_votes',normschool(school))
    mock_meta[sid]=depth
    sources.append(dict(id=sid,outlet=outlet,author=author,date=date,type='mock_draft',depth=depth,url=MDDB+slug,access='MDDB mirror of the published mock (public page)',in_average=True))
tm=json.load(open(f'{RAW}/tank_mock.json'))
tm=[r for r in tm if r['n']<=32]
for r in tm:
    p=P(r['name']); p['mock']['mock_tankathon']=r['n']; vote(p,'pos_votes',normpos(r['pos'])); vote(p,'school_votes',normschool(r['school']))
mock_meta['mock_tankathon']=32
sources.append(dict(id='mock_tankathon',outlet='Tankathon',author='Tankathon staff',date='2026-12-13',type='mock_draft',depth=32,url='https://www.tankathon.com/nfl/mock_draft',access='Direct, Round 1 only used',in_average=True))
dm=json.load(open(f'{RAW}/drafttek_mock.json'))
for n,team,name,school,pos in dm:
    p=P(name); p['mock']['mock_drafttek']=n; vote(p,'pos_votes',normpos(pos[0])); vote(p,'school_votes',normschool(school))
mock_meta['mock_drafttek']=32
sources.append(dict(id='mock_drafttek',outlet='Drafttek',author='Drafttek staff',date='2026-12-17',type='mock_draft',depth=32,url='https://www.drafttek.com/2027-NFL-Mock-Draft/2027-NFL-Mock-Draft-Round-1.asp',access='Direct (Revision 14)',in_average=True))
mock_ids=list(mock_meta)

# partial mocks excluded (only top 10 public)
for sid,f,outlet,author,date in [
 ('mock_essentially','','Essentially Sports','Luke Hubbard','2026-12-18'),
 ('mock_sportsnaut','','Sportsnaut','Matt Johnson','2026-12-14'),
 ('mock_biglead','','The Big Lead','Josh Sanchez','2026-12-16'),
 ('mock_nflmocks_shortt','','NFL Mocks','Simon Shortt','2026-12-16')]:
    sources.append(dict(id=sid,outlet=outlet,author=author,date=date,type='mock_draft',depth=10,url=MDDB+'/mock-drafts/2027',access='Only top 10 picks visible publicly on MDDB; excluded from averages',in_average=False))

# reference aggregates (not in averages)
cons_bb=mddb['big-boards_2027_consensus-big-board-2027.txt']
cons_mock=mddb['mock-drafts_2027_consensus-mock-draft-2027.txt']
sources.append(dict(id='mddb_consensus_bb',outlet='NFL Mock Draft Database',author='MDDB consensus (83 big boards, 388 mocks, 321 team mocks)',date='2026-12-19',type='consensus_reference',depth=100,url=MDDB+'/big-boards/2027/consensus-big-board-2027',access='Direct',in_average=False))
sources.append(dict(id='mddb_consensus_mock',outlet='NFL Mock Draft Database',author='MDDB consensus mock',date='2026-12-19',type='consensus_reference',depth=32,url=MDDB+'/mock-drafts/2027/consensus-mock-draft-2027',access='Direct',in_average=False))
sources.append(dict(id='mddb_official_mock',outlet='NFL Mock Draft Database',author='Official MDDB Mock (Denny)',date='2026-12-19',type='mock_draft',depth=32,url=MDDB+'/mock-drafts/2027/mddb-mock-draft-2027?date=2026-12-19',access='Direct; MDDB-generated mock, excluded to avoid double counting consensus',in_average=False))
sources.append(dict(id='pfn_industry_consensus',outlet='Pro Football Network',author='PFN Industry Consensus (PFN, CBS, ESPN, James Foster, The Athletic, The Ringer, Yahoo)',date='2026-12',type='consensus_reference',depth=350,url='https://www.profootballnetwork.com/nfl-draft-hq/industry-consensus-big-board',access='Direct; still lists Dante Moore (returned to Oregon Dec 14), so treated as reference only',in_average=False))
sources.append(dict(id='espn_position_consensus',outlet='ESPN',author='Mel Kiper Jr., Jordan Reid, Field Yates',date='2026-12-16',type='consensus_reference',depth=10,url='https://www.espn.com/nfl/draft2027/story/_/id/50771977/2027-nfl-draft-rankings-top-prospects-position-board',access='Direct via fetch',in_average=False))

mddb_cb={key(r[1]):r[0] for r in cons_bb}
mddb_cm={key(r[1]):r[0] for r in cons_mock}

# ---- measurables / class ----
meas={}
cbs=json.load(open(f'{RAW}/cbs_rank.json'))
for r in cbs:
    meas.setdefault(key(r['name']),{})
    meas[key(r['name'])].update(height=r['ht'].replace('-','\'' )+'"' if '-' in r['ht'] else r['ht'], weight=r['wt'], cls_cbs=r['year'], cbs_stats=r['extra'])
for r in dt:
    m=meas.setdefault(key(r['name']),{})
    m.setdefault('height',r['ht']); m.setdefault('weight',r['wt'])
    m['cls_drafttek']=r['cls']; m['trk_drafttek']=r['trk']
for r in tank:
    m=meas.setdefault(key(r['name']),{})
    m.setdefault('height',r['ht']); m['tank_stats']=r.get('stats','')
    if r.get('wt'): m.setdefault('weight',r['wt'])

RETURNED={'dantemoore':'Returned to Oregon (reported Dec 14, 2026)','devondampier':'Returned to Utah (announced Dec 16, 2026)'}

rows=[]
for k,p in players.items():
    if k in RETURNED: continue
    bbv=list(p['bb'].values()); mkv=list(p['mock'].values())
    if not bbv and not mkv: continue
    pos=max(p['pos_votes'],key=p['pos_votes'].get) if p['pos_votes'] else 'TBD'
    school=max(p['school_votes'],key=p['school_votes'].get) if p['school_votes'] else 'TBD'
    # positional normalization overrides for known DT/EDGE cases: majority vote handles
    adj=[]
    for sid in bb_ids:
        if sid in p['bb']: adj.append(p['bb'][sid])
        elif bb_depth[sid]>=50: adj.append(bb_depth[sid]+1)
    madj=[]
    for sid in mock_ids:
        madj.append(p['mock'].get(sid, mock_meta[sid]+1))
    rows.append(dict(p=p,pos=pos,school=school,
        avg_bb=round(sum(bbv)/len(bbv),1) if bbv else None, bb_count=len(bbv),
        adj_bb=round(sum(adj)/len(adj),2) if adj else None,
        avg_mock=round(sum(mkv)/len(mkv),1) if mkv else None, mock_count=len(mkv),
        adj_mock=round(sum(madj)/len(madj),2)))

def sortkey(r):
    a=r['adj_bb'] if r['adj_bb'] is not None else 999
    b=r['adj_mock']
    return (a, b, -(r['bb_count']))
rows.sort(key=sortkey)
json.dump(dict(rows=[dict({k:v for k,v in r.items() if k!='p'}, key=r['p']['key'], name=r['p']['name'], bb=r['p']['bb'], mock=r['p']['mock']) for r in rows],
               sources=sources, bb_ids=bb_ids, mock_ids=mock_ids, mddb_cb=mddb_cb, mddb_cm=mddb_cm, meas=meas),
          open(f'{RAW}/computed.json','w'), indent=1)
print('boards',len(bb_ids),'mocks',len(mock_ids),'players',len(rows))
for i,r in enumerate(rows[:60],1):
    print(i, r['p']['name'], r['pos'], r['school'], 'bb',r['avg_bb'], r['bb_count'], 'adj',r['adj_bb'], '| mock',r['avg_mock'], r['mock_count'], 'adjm',r['adj_mock'], '| mddb', mddb_cb.get(r['p']['key']))
