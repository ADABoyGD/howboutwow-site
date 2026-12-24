import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
import json, re
P=_DC_ROOT+'/data/scouting_reports_61_120.json'
ok=True
def check(c,m):
    global ok
    print(('PASS ' if c else 'FAIL ')+m)
    if not c: ok=False
raw=open(P,encoding='utf-8').read()
d=json.loads(raw)
check(True,'valid JSON')
reps=d['reports']
check(len(reps)==60 and d['count']==60, f'exactly 60 entries (len {len(reps)}, count {d["count"]})')
check([e['consensus_rank'] for e in reps]==list(range(61,121)),'ranks are 61 through 120 in order')
board={p['consensus_rank']:p for p in json.load(open(_DC_ROOT+'/data/consensus_board_2027.json'))['prospects']}
mm=[e['consensus_rank'] for e in reps if any(e[k]!=board[e['consensus_rank']][k] for k in ('name','position','school','height','weight','position_rank'))]
check(not mm, f'identity and measurables match consensus board: {mm}')
bad=[]
for e in reps:
    sr=e.get('scouting_report',{})
    for f in ('broadcast_hook','production','scheme_fit','stock_note'):
        if not str(sr.get(f,'')).strip(): bad.append((e['consensus_rank'],f))
    if len(sr.get('strengths',[]))!=3 or not all(sr['strengths']): bad.append((e['consensus_rank'],'strengths'))
    if len(sr.get('weaknesses',[]))!=3 or not all(sr['weaknesses']): bad.append((e['consensus_rank'],'weaknesses'))
    if not e.get('media_links'): bad.append((e['consensus_rank'],'media_links'))
    if not e.get('sources'): bad.append((e['consensus_rank'],'sources'))
    if not e.get('draft_status_note'): bad.append((e['consensus_rank'],'draft_status_note'))
    for l in e['media_links']:
        if l.get('type') not in ('stats','film','highlights','news','scouting') or not l.get('label') or not l['url'].startswith('https://'):
            bad.append((e['consensus_rank'],'link format'))
check(not bad, f'required fields non-empty, 3 strengths, 3 weaknesses, links and sources present: {bad}')
check('\u2014' not in raw, f'zero em-dashes ({raw.count(chr(8212))})')
check('\u2013' not in raw, f'zero en-dashes ({raw.count(chr(8211))})')
teams=['cowboys','steelers','dallas','pittsburgh','patriots','chiefs','eagles','giants','jets','ravens','bengals','browns','bills','dolphins','packers','bears','lions','vikings','saints','falcons','panthers','buccaneers','cardinals','rams','49ers','seahawks','commanders','titans','colts','jaguars','texans','raiders','broncos','chargers']
hits=[]
for e in reps:
    sr=e['scouting_report']
    txt=' '.join([sr['broadcast_hook'],sr['scheme_fit'],sr['production'],sr['stock_note']]+sr['strengths']+sr['weaknesses']+[e['draft_status_note']]).lower()
    for t in teams:
        if re.search(r'\b'+t+r'\b', txt) and not (t=='raiders' and 'red raiders' in txt): hits.append((e['consensus_rank'],t))
check(not hits, f'no NFL team names in report text: {hits}')
from collections import Counter
print('link counts:', dict(sorted(Counter(len(e["media_links"]) for e in reps).items())))
print('youtube links:', sum(1 for e in reps for l in e['media_links'] if 'youtube.com' in l['url']))
print('ALL PASS' if ok else 'SOME FAIL')
