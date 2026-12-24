#!/usr/bin/env python3
import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
"""Extend the Profiler 2027 consensus to 300 prospects using deep boards (Drafttek 600, PFN 340, CBS Renner 200, Tankathon 173)."""
import json, re, collections
RAW=_DC_ROOT+'/raw'; DEEP=RAW+'/deep'
def key(n):
    n=n.lower().replace('.','').replace("'",'').replace('’','')
    n=re.sub(r'\b(jr|sr|ii|iii|iv)\b','',n)
    k=re.sub(r'[^a-z]','',n)
    return {'taejohnson':'brauntaejohnson'}.get(k,k)
POSMAP={'DL':'DT','DL3T':'DT','DL1T':'DT','DL5T':'DT','DT/EDGE':'DT','DE':'EDGE','OLB':'EDGE','LB/EDGE':'LB','ILB':'LB','SAF':'S','SAF/NB':'S','NB':'CB','CBN':'CB','CB/NB':'CB','OG':'IOL','C':'IOL','OC':'IOL','G':'IOL','OL':'IOL','OT/IOL':'OT','WRS':'WR','PK':'K','RB/LB':'RB'}
def normpos(p):
    p=(p or '').split('/')[0].strip() if p not in POSMAP else p
    return POSMAP.get(p,p)
def normschool(s):
    s=(s or '').strip()
    return {'Mississippi':'Ole Miss','Miami':'Miami (FL)','Miami (Fla.)':'Miami (FL)'}.get(s,s)

c=json.load(open(f'{RAW}/computed.json'))
players={}
for r in c['rows']:
    players[r['key']]=dict(key=r['key'],name=r['name'],pos_votes=collections.Counter({r['pos']:1}),school_votes=collections.Counter({r['school']:1}),
        bb=dict(r['bb']),mock=dict(r['mock']),meas={})
def P(name):
    k=key(name)
    if k not in players:
        players[k]=dict(key=k,name=name.strip(),pos_votes=collections.Counter(),school_votes=collections.Counter(),bb={},mock={},meas={})
    return players[k]

sources={s['id']:dict(s) for s in c['sources']}
# deep boards
dt=json.load(open(f'{DEEP}/drafttek_600.json'))
for r in dt:
    p=P(r['name']); p['bb']['drafttek']=r['n']; p['pos_votes'][normpos(r['pos'])]+=2; p['school_votes'][normschool(r['school'])]+=2
    p['meas'].setdefault('drafttek',dict(ht=r['ht'],wt=r['wt'],cls=r['cls'],trk=r['trk']))
sources['drafttek']['depth']=len(dt); sources['drafttek']['deep_note']='Extended to the full 600-player Drafttek board (pages 1 to 4), fetched Dec 19, 2026'

pfn=json.load(open(f'{DEEP}/pfn_full.json'))
for r in pfn:
    p=P(r['name']); p['bb']['pfn']=r['rank']; p['pos_votes'][normpos(r['position'])]+=2; p['school_votes'][normschool(r['school'])]+=2
    p['meas'].setdefault('pfn',dict(ht=r.get('height'),wt=(r.get('weight') or '').replace(' lbs',''),cls=r.get('classYear')))
sources['pfn']['depth']=len(pfn); sources['pfn']['deep_note']='Extended to the full 340-player PFN board embedded in the page, fetched Dec 19, 2026'

cbs=json.load(open(f'{DEEP}/cbs_renner_200.json'))
for r in cbs:
    p=P(r['name']); p['bb']['cbs_renner_board']=r['n']; p['pos_votes'][normpos(r['pos'])]+=2; p['school_votes'][normschool(r['school'])]+=2
sources['cbs_renner_board']['depth']=len(cbs); sources['cbs_renner_board']['deep_note']='Extended to 200 using Renner top 200 article (Dec 9, 2026), same board as the CBS prospect rankings page'
sources['cbs_rankings_page']['deep_note']='Same board as Renner top 200; counted once'

tank=[x for x in json.load(open(f'{DEEP}/tank_all_rows.json')) if not x['future']]
for x in tank:
    pos,school=[s.strip() for s in x['sp'].split('|')]
    p=P(x['name']); p['bb']['tankathon']=int(x['rank']); p['pos_votes'][normpos(pos)]+=2; p['school_votes'][normschool(school)]+=2
    m=re.match(r"(\d'\d+\")\s*(\d+)",x.get('meas',''))
    if m: p['meas'].setdefault('tank',dict(ht=m.group(1),wt=m.group(2)))
sources['tankathon']['depth']=len(tank); sources['tankathon']['date']='2026-12-19'
sources['tankathon']['deep_note']='Refreshed Dec 19, 2026 (page said rankings updated about 1 hour earlier); 173 ranked prospects'
sources['tankathon']['access']='Direct, overall board only'

bb_ids=c['bb_ids']; mock_ids=c['mock_ids']
bb_depth={sid:sources[sid]['depth'] for sid in bb_ids}
RETURNED={'dantemoore':'Returned to Oregon (reported Dec 14, 2026)','devondampier':'Returned to Utah (announced Dec 16, 2026)'}
rows=[]
for k,p in players.items():
    if k in RETURNED: continue
    bbv=list(p['bb'].values()); mkv=list(p['mock'].values())
    if not bbv: continue
    adj=[]
    for sid in bb_ids:
        if sid in p['bb']: adj.append(p['bb'][sid])
        elif bb_depth[sid]>=50: adj.append(bb_depth[sid]+1)
    madj=[p['mock'].get(sid,33) for sid in mock_ids]
    pos=p['pos_votes'].most_common(1)[0][0] if p['pos_votes'] else 'TBD'
    school=p['school_votes'].most_common(1)[0][0] if p['school_votes'] else 'TBD'
    rows.append(dict(key=k,name=p['name'],pos=pos,school=school,bb=p['bb'],mock=p['mock'],meas=p['meas'],
        avg_bb=round(sum(bbv)/len(bbv),1),bb_count=len(bbv),adj_bb=round(sum(adj)/len(adj),2),
        avg_mock=round(sum(mkv)/len(mkv),1) if mkv else None,mock_count=len(mkv),adj_mock=round(sum(madj)/len(madj),2)))
rows.sort(key=lambda r:(r['adj_bb'],r['adj_mock'],-r['bb_count']))
json.dump(dict(rows=rows,sources=list(sources.values()),bb_ids=bb_ids,mock_ids=mock_ids,bb_depth=bb_depth),open(f'{RAW}/computed_300.json','w'),indent=1)
print('players with bb',len(rows))
print(collections.Counter(r['bb_count'] for r in rows))
for i,r in enumerate(rows[:330],1):
    if i<=65 or i%25==0 or i>295:
        print(i,r['name'],r['pos'],r['school'],'bb',r['avg_bb'],r['bb_count'],'adj',r['adj_bb'],'mock',r['avg_mock'],r['mock_count'],'| dt',r['bb'].get('drafttek'),'pfn',r['bb'].get('pfn'))
