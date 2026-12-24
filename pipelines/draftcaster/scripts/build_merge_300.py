#!/usr/bin/env python3
import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
"""Build Draftcaster 300-player scouting dataset, top prospects page, board status sync."""
import json, csv, copy, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../raw/merge_300')
from links_top22 import LINKS
from top22_text import HOOKS, FIT_OVERRIDE, NEW

ROOT = _DC_ROOT
PRODUCT = 'Draftcaster. The Ultimate NFL Draft Simulator.'
TOP_KEYS = ['consensus_rank','position_rank','name','position','school','class_year','draft_status','draft_status_note','height','weight','projected_range','avg_big_board','big_boards_counted','avg_mock','mocks_counted','scouting_report','media_links','sources']
SR_KEYS = ['broadcast_hook','production','strengths','weaknesses','scheme_fit','stock_note','note','scouting_depth']

def load(p): return json.load(open(os.path.join(ROOT, p), encoding='utf-8'))

board = json.load(open(os.path.join(ROOT, 'backup_pre_merge_300/consensus_board_2027.json'), encoding='utf-8'))
BP = {p['consensus_rank']: p for p in board['prospects']}
batches = {}
for f in ['scouting_reports_23_60','scouting_reports_61_120','scouting_reports_121_180','scouting_reports_181_240','scouting_reports_241_300']:
    for r in load(f'data/{f}.json')['reports']:
        batches[r['consensus_rank']] = copy.deepcopy(r)

def fmt_mock(p):
    if p['avg_mock'] is None or p['mocks_counted'] == 0:
        return 'no R1 mock avg (0/19 mocks)'
    if p['mocks_counted'] <= 1:
        return f"R1 mock avg suppressed ({p['mocks_counted']}/19 mocks, thin sample)"
    thin = ', thin sample' if p['mocks_counted'] <= 2 else ''
    return f"R1 mock avg {p['avg_mock']} ({p['mocks_counted']}/19 mocks{thin})"

def media_for(rank, p):
    L = LINKS[rank]
    out = [
        {'type':'stats','label':f"ESPN player page: {p['name']}",'url':f"https://www.espn.com/college-football/player/_/id/{L['espn']}"},
        {'type':'stats','label':'Tankathon player page and game log','url':f"https://www.tankathon.com/nfl/players/{L['tank']}"},
        {'type':'highlights','label':L['yt'][1],'url':f"https://www.youtube.com/watch?v={L['yt'][0]}"},
    ]
    for lab, u in L.get('news', []):
        out.append({'type':'news','label':lab,'url':u})
    import re, unicodedata
    s = unicodedata.normalize('NFKD', p['name']).encode('ascii','ignore').decode().lower().replace("'",'')
    s = re.sub(r'[^a-z0-9]+','-',s).strip('-')
    out.append({'type':'scouting','label':f"PFN draft profile: {p['name']}",'url':f"https://www.profootballnetwork.com/players/{s}/draft"})
    out.append({'type':'scouting','label':f"Bleacher Report scouting report: {p['name']}",'url':L['br']})
    return out

def build_top22(rank):
    p = BP[rank]
    if rank in NEW:
        sr0 = NEW[rank]
        dsn = sr0['draft_status_note']
        depth = 'Full published scouting from PFN and Bleacher Report, stats from Tankathon and ESPN, declaration news from SI, On3 and A to Z Sports; written fresh for the merge on Dec 19, 2026'
    else:
        sr0 = p['scouting_report']
        dsn = ''
        depth = 'Structured from the earlier top 22 radio-ready report (ESPN Kiper/Reid, Bleacher Report, CBS Sports, Tankathon, Fox Sports); stats and traits unchanged, broadcast hook and links added'
    status = p['draft_status']
    stock = f"{status}." if not dsn or dsn.startswith(status) else f"{status}."
    if dsn and not dsn.startswith(status):
        stock = f"{status}. {dsn}"
    elif dsn:
        stock = dsn
    if sr0.get('note') and rank not in NEW:
        stock += ' ' + sr0['note']
    stock += f" Consensus No. {rank} and {p['position_rank']}, big board avg {p['avg_big_board']} ({p['big_boards_counted']}/23 boards), {fmt_mock(p)}."
    fit = FIT_OVERRIDE.get(rank, sr0['scheme_fit'])
    sr = {
        'broadcast_hook': HOOKS[rank],
        'production': sr0['production'],
        'strengths': list(sr0['strengths']),
        'weaknesses': list(sr0['weaknesses']),
        'scheme_fit': fit,
        'stock_note': stock,
        'note': sr0.get('note',''),
        'scouting_depth': depth,
    }
    ml = media_for(rank, p)
    e = {
        'consensus_rank': rank, 'position_rank': p['position_rank'], 'name': p['name'], 'position': p['position'],
        'school': p['school'], 'class_year': p['class_year'], 'draft_status': status, 'draft_status_note': dsn,
        'height': p['height'], 'weight': p['weight'], 'projected_range': p['projected_range'],
        'avg_big_board': p['avg_big_board'], 'big_boards_counted': p['big_boards_counted'],
        'avg_mock': p['avg_mock'], 'mocks_counted': p['mocks_counted'],
        'scouting_report': sr, 'media_links': ml, 'sources': [m['url'] for m in ml],
    }
    return e

# status updates from batch research
STATUS = {
 78: ('Declared (around Dec 18, 2026)', 'Declared for the 2027 NFL Draft, announced on social media around Dec 18, 2026 (247Sports).'),
 79: ('Status conflict: declared Dec 10, 2026, then posted Dec 15, 2026 that he will be in college another year', 'Status conflict: declared for the 2027 NFL Draft on Dec 10, 2026, but on Dec 15, 2026 Rhodes posted that he had decided to be in college for another year, without saying where (SI, Best of Arkansas Sports). MockPro lists him as returning to school.'),
 187: ('Entering transfer portal (Dec 15, 2026); not a 2027 declaration', 'Plans to enter the transfer portal after one season at Kansas State (Scouting Grade declaration tracker, Dec 15, 2026; MockPro tracker). NFL Draft Buzz lists him as a 2028 draft prospect.'),
 195: ('Returning to school (announced Dec 15, 2026)', 'Announced in a video released by Washington that he will return to the Huskies for a final season (Seattle Times via Scouting Grade declaration tracker, Dec 15, 2026; MockPro tracker lists him Returning to school).'),
 216: ('Declared (Dec 18, 2026)', 'Declared for the 2027 NFL Draft on Dec 18, 2026, announcing it on social media (FSU Wire, SI, 247Sports). Accepted 2027 Senior Bowl invitation (seniorbowl.com accepted invites list).'),
 221: ('Planning to enter the 2027 NFL Draft (reported Dec 18, 2026)', 'Reported planning to enter the 2027 NFL Draft after a career-best season (UGA Wire, Dec 18, 2026). Listed on the Shriners Children\'s East-West Bowl player acceptances roster.'),
 268: ('Returning to school (re-signed with TCU, Dec 19, 2026)', 'Announced Dec 19, 2026 that he re-signed with TCU for 2027, so he is returning to school rather than entering the draft.'),
 287: ('Returning to school (announced Dec 17, 2026)', 'Announced Dec 17, 2026 that he will return to Arizona State for a fifth season in 2027.'),
}

def normalize(e):
    sr = e['scouting_report']
    sr.setdefault('scouting_depth', 'Full published scouting cross-checked across multiple outlets')
    e['scouting_report'] = {k: sr[k] for k in SR_KEYS}
    if e['consensus_rank'] in STATUS:
        st, note = STATUS[e['consensus_rank']]
        e['draft_status'] = st
        e['draft_status_note'] = note
        for key in ('stock_note','note'):
            t = e['scouting_report'].get(key, '')
            t = t.replace(' The consensus board still lists no declaration logged.', '')
            e['scouting_report'][key] = t
    return {k: e[k] for k in TOP_KEYS}

reports = []
for rank in range(1, 301):
    e = build_top22(rank) if rank <= 22 else batches[rank]
    reports.append(normalize(e))

master = {
  'product': PRODUCT,
  'title': f'{PRODUCT} 2027 NFL Draft scouting reports, consensus ranks 1-300',
  'hosted_on': 'howboutwow.com (a How Bout Wow product)',
  'last_updated': '2026-12-19',
  'timezone': 'America/Chicago',
  'count': len(reports),
  'schema': {'entry_fields': TOP_KEYS, 'scouting_report_fields': SR_KEYS, 'media_link_fields': ['type','label','url']},
  'method': 'Ranks 23-300 come from the five batch files (23-60, 61-120, 121-180, 181-240, 241-300). Ranks 1-19 and 22 are structured from the earlier top 22 radio-ready reports with a broadcast hook, stock note and live-checked links added. Ranks 20 (Boubacar Traore) and 21 (Trey\'Dez Green) were newly researched from PFN, Bleacher Report, Tankathon, ESPN, SI and A to Z Sports. Late-December status updates from batch research are synced. All scheme fits are league-neutral.',
  'status_updates_applied': [{'consensus_rank': k, 'name': next(r['name'] for r in reports if r['consensus_rank']==k), 'draft_status': v[0], 'draft_status_note': v[1]} for k, v in STATUS.items()],
  'reports': reports,
}
json.dump(master, open(os.path.join(ROOT, 'data/scouting_reports_2027_300.json'), 'w', encoding='utf-8'), indent=2, ensure_ascii=False)
json.dump(reports[:22], open(os.path.join(ROOT, 'raw/merge_300/top22_structured.json'), 'w', encoding='utf-8'), indent=2, ensure_ascii=False)
print('master reports', len(reports))

# ---- board sync ----
def na(v): return 'N/A' if v is None else v
RBY = {r['consensus_rank']: r for r in reports}
for p in board['prospects']:
    k = p['consensus_rank']
    r = RBY[k]
    if k in STATUS:
        p['draft_status'], p['draft_status_note'] = STATUS[k]
        p['status_note'] = STATUS[k][1]
    if k <= 22:
        p['scouting_report'] = copy.deepcopy(r['scouting_report'])
        p['media_links'] = copy.deepcopy(r['media_links'])
        p['sources'] = list(r['sources'])
        if r['draft_status_note']:
            p['draft_status_note'] = r['draft_status_note']
md = board['metadata']
md['title'] = f'{PRODUCT} 2027 NFL Draft Consensus Big Board (Top 300)'
md['product'] = PRODUCT
md['scouting_reports_file'] = 'data/scouting_reports_2027_300.json (all 300 prospects, same schema)'
md['status_updates_dec_19'] = master['status_updates_applied']
json.dump(board, open(os.path.join(ROOT, 'data/consensus_board_2027.json'), 'w', encoding='utf-8'), indent=2, ensure_ascii=False)

rows = list(csv.DictReader(open(os.path.join(ROOT, 'backup_pre_merge_300/consensus_board_2027.csv'), encoding='utf-8', newline='')))
cols = list(rows[0].keys())
if 'draft_status_note' not in cols:
    cols.insert(cols.index('draft_status') + 1, 'draft_status_note')
BPP = {p['consensus_rank']: p for p in board['prospects']}
for row in rows:
    k = int(row['consensus_rank'])
    p = BPP[k]
    row['draft_status'] = p['draft_status']
    row['draft_status_note'] = p.get('draft_status_note', '')
    row['has_scouting_report'] = 'yes'
with open(os.path.join(ROOT, 'data/consensus_board_2027.csv'), 'w', encoding='utf-8', newline='') as f:
    w = csv.DictWriter(f, fieldnames=cols, lineterminator='\n')
    w.writeheader(); w.writerows(rows)
print('board synced')

# ---- markdown ----
def na(v): return 'N/A' if v is None else v

def entry_md(r, level='##'):
    sr = r['scouting_report']
    L = [f"{level} No. {r['consensus_rank']}: {r['name']}, {r['position']}, {r['school']}", '']
    prof = f"**Profile:** {r['height']}, {r['weight']} lbs | {r['class_year']} | {r['position_rank']} | Status: {r['draft_status']}"
    if r['draft_status_note'] and not r['draft_status_note'].startswith(r['draft_status'].rstrip('.')):
        prof += f" | {r['draft_status_note']}"
    L += [prof, '']
    L += [f"**Broadcast hook:** {sr['broadcast_hook']}", '']
    L += [f"**Production:** {sr['production']}", '']
    L += ['**Strengths**'] + [f"- {s}" for s in sr['strengths']] + ['']
    L += ['**Weaknesses**'] + [f"- {s}" for s in sr['weaknesses']] + ['']
    L += [f"**Scheme fit / projection:** {sr['scheme_fit']}", '']
    L += [f"**Draft range:** {r['projected_range']} | big board avg {r['avg_big_board']} ({r['big_boards_counted']}/23 boards) | " + ("no R1 mock avg (0/19 mocks)" if r['avg_mock'] is None or r['mocks_counted']==0 else (f"R1 mock avg suppressed ({r['mocks_counted']}/19 mocks, thin sample)" if r['mocks_counted']<=1 else f"R1 mock avg {r['avg_mock']} ({r['mocks_counted']}/19 mocks" + (", thin sample" if r['mocks_counted']<=2 else "") + ")")), '']
    L += [f"**Stock note:** {sr['stock_note']}", '']
    if sr.get('note') and sr['note'] not in sr['stock_note']:
        L += [f"**Note:** {sr['note']}", '']
    if sr.get('scouting_depth') and r['consensus_rank'] > 180:
        L += [f"**Scouting depth:** {sr['scouting_depth']}", '']
    L += ['**Links**'] + [f"- {m['type'].capitalize()}: [{m['label']}]({m['url']})" for m in r['media_links']] + ['']
    return '\n'.join(L)

# top prospects page
old = open(os.path.join(ROOT, 'backup_pre_merge_300/top_prospects_2027.md'), encoding='utf-8').read()
table_start = old.index('| Rank |')
table_end = old.index('## No. 1:')
table = old[table_start:table_end].rstrip() + '\n\n'
head = [
 f'# {PRODUCT}', '',
 '## 2027 NFL Draft: Radio-Ready Scouting Reports, Top 60', '',
 'Draftcaster Consensus Big Board (Top 300), a How Bout Wow product hosted on howboutwow.com. Updated Saturday, Dec 19, 2026. Averages from 23 big boards and 19 mock drafts. Ranks reflect the 300-player edition, which uses a depth-adjusted consensus score.', '',
 'All 60 Top 60 prospects are listed below in consensus order, including No. 20 Boubacar Traore and No. 21 Trey\'Dez Green, whose full reports were newly researched and added in the Dec 19 merge. Every prospect carries a broadcast hook, production, strengths, weaknesses, a league-neutral scheme fit, draft range and live-checked player card links. The full 300-player set is in reports/scouting_reports_2027_300.md and data/scouting_reports_2027_300.json.', '', '',
]
top = '\n'.join(head) + table + '\n'.join(entry_md(r) for r in reports[:60])
open(os.path.join(ROOT, 'reports/top_prospects_2027.md'), 'w', encoding='utf-8').write(top.rstrip() + '\n')

full = [
 f'# {PRODUCT}', '',
 '## 2027 NFL Draft Scouting Reports: Consensus Ranks 1-300', '',
 'Draftcaster Consensus Big Board, a How Bout Wow product hosted on howboutwow.com. Updated Saturday, Dec 19, 2026. 300 prospects in consensus order. Averages from 23 big boards and 19 Round 1 mocks. R1 mock avg counts Round 1 mock appearances only; suppressed means the player was mocked in 0 or 1 of 19 Round 1 mocks. Scheme fits are written in league-neutral terms. Structured data: data/scouting_reports_2027_300.json.', '',
 '| Rank | Pos Rank | Player | Pos | School | Status | Big board avg | R1 mock avg | Range |', '|---|---|---|---|---|---|---|---|---|',
]
for r in reports:
    full.append(f"| {r['consensus_rank']} | {r['position_rank']} | {r['name']} | {r['position']} | {r['school']} | {r['draft_status']} | {r['avg_big_board']} ({r['big_boards_counted']}/23) | {('no R1 mock avg (0/19)' if r['avg_mock'] is None or r['mocks_counted']==0 else ('suppressed ('+str(r['mocks_counted'])+'/19)' if r['mocks_counted']<=1 else str(r['avg_mock'])+' ('+str(r['mocks_counted'])+'/19)'))} | {r['projected_range']} |")
full.append('')
body = '\n'.join(full) + '\n'
sections = [(1, 60, 'Ranks 1-60'), (61, 120, 'Ranks 61-120'), (121, 180, 'Ranks 121-180'), (181, 240, 'Ranks 181-240'), (241, 300, 'Ranks 241-300')]
for a, b, t in sections:
    body += f'\n# {t}\n\n' + '\n'.join(entry_md(r) for r in reports[a-1:b])
open(os.path.join(ROOT, 'reports/scouting_reports_2027_300.md'), 'w', encoding='utf-8').write(body.rstrip() + '\n')
print('markdown written')
