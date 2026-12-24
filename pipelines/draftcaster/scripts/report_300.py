#!/usr/bin/env python3
import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
import json
d=json.load(open(_DC_ROOT+'/data/consensus_board_2027.json'))
P=d['prospects']
L=['# 2027 NFL Draft: Radio-Ready Scouting Reports','',
'Profiler Consensus Big Board (Top 300), updated Saturday, Dec 19, 2026. Averages from 23 big boards and 19 mock drafts. Ranks reflect the 300-player edition, which uses a depth-adjusted consensus score.','',
'| Rank | Pos Rank | Player | Pos | School | Big board avg | R1 mock avg | Range |','|---|---|---|---|---|---|---|---|']
for p in P[:25]:
    L.append(f"| {p['consensus_rank']} | {p['position_rank']} | {p['name']} | {p['position']} | {p['school']} | {p['avg_big_board']} ({p['big_boards_counted']}/23) | {p['avg_mock'] if p['avg_mock'] is not None and p['mocks_counted']>1 else ('suppressed ('+str(p['mocks_counted'])+'/19)' if p['mocks_counted']==1 else 'no R1 mock avg (0/19)')} | {p['projected_range']} |")
L.append('')
for p in P:
    if 'scouting_report' not in p: continue
    s=p['scouting_report']
    L+= [f"## No. {p['consensus_rank']}: {p['name']}, {p['position']}, {p['school']}",'',
         f"**Profile:** {p['height']}, {p['weight']} lbs | {p['class_year']} | {p['position_rank']} | Status: {p['draft_status']}",'',
         f"**Production:** {s['production']}",'','**Strengths**']
    L+= [f'- {x}' for x in s['strengths']]
    L+= ['','**Weaknesses**']
    L+= [f'- {x}' for x in s['weaknesses']]
    L+= ['',f"**Scheme fit / projection:** {s['scheme_fit']}",'']
    am=('no R1 mock avg (0/19 mocks)' if p['avg_mock'] is None or p['mocks_counted']==0 else (f"R1 mock avg suppressed ({p['mocks_counted']}/19 mocks, thin sample)" if p['mocks_counted']<=1 else f"R1 mock avg {p['avg_mock']} ({p['mocks_counted']}/19 mocks" + (", thin sample" if p['mocks_counted']<=2 else "") + ")"))
    L.append(f"**Draft range:** {p['projected_range']} | big board avg {p['avg_big_board']} ({p['big_boards_counted']}/23 boards) | {am}")
    if s.get('note'): L+=['',f"**Note:** {s['note']}"]
    L.append('')
open(_DC_ROOT+'/reports/top_prospects_2027.md','w').write('\n'.join(L))
print('reports', sum('scouting_report' in p for p in P))
