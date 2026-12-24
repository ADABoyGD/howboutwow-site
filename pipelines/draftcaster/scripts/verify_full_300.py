#!/usr/bin/env python3
import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
"""Verify the Draftcaster 300-player scouting database."""
import json, csv, os, re, subprocess, concurrent.futures as cf
from urllib.parse import quote
ROOT = _DC_ROOT
PRODUCT = 'Draftcaster. The Ultimate NFL Draft Simulator.'
TOP_KEYS = ['consensus_rank','position_rank','name','position','school','class_year','draft_status','draft_status_note','height','weight','projected_range','avg_big_board','big_boards_counted','avg_mock','mocks_counted','scouting_report','media_links','sources']
SR_REQ = ['broadcast_hook','production','strengths','weaknesses','scheme_fit','stock_note','note']
results = []
def check(name, ok, detail=''):
    results.append((name, ok, detail)); print(('PASS' if ok else 'FAIL'), name, detail)

# 1. master JSON
try:
    m = json.load(open(f'{ROOT}/data/scouting_reports_2027_300.json', encoding='utf-8')); valid = True
except Exception as e:
    m = None; valid = False; print(e)
check('master JSON valid', valid)
R = m['reports']
ranks = [r['consensus_rank'] for r in R]
check('exactly 300 entries', len(R) == 300, f'count={len(R)}')
check('ranks 1-300 in order, no duplicates, no gaps', ranks == list(range(1, 301)), f'unique={len(set(ranks))}')
check('product name in metadata', m.get('product') == PRODUCT and PRODUCT in m.get('title', ''))
bad_keys = [r['consensus_rank'] for r in R if list(r.keys())[:len(TOP_KEYS)] != TOP_KEYS]
check('consistent entry schema', not bad_keys, f'mismatched={bad_keys[:10]}')
bad_sr = [r['consensus_rank'] for r in R if any(k not in r['scouting_report'] for k in SR_REQ) or not r['scouting_report']['broadcast_hook'] or not r['scouting_report']['strengths'] or not r['scouting_report']['weaknesses'] or not r['scouting_report']['scheme_fit']]
check('every entry has full scouting report fields', not bad_sr, f'incomplete={bad_sr[:10]}')
no_links = [r['consensus_rank'] for r in R if len(r['media_links']) < 3 or not r['sources']]
check('every entry has media links and sources', not no_links, f'missing={no_links[:10]}')
links_total = len({l['url'] for r in R for l in r['media_links']} | {u for r in R for u in r['sources']})
print('INFO distinct URLs in master:', links_total, '| media link entries:', sum(len(r['media_links']) for r in R))

# board alignment
b = json.load(open(f'{ROOT}/data/consensus_board_2027.json', encoding='utf-8'))
BP = {p['consensus_rank']: p for p in b['prospects']}
check('board has 300 prospects ranks 1-300', [p['consensus_rank'] for p in b['prospects']] == list(range(1, 301)))
mm = [r['consensus_rank'] for r in R if BP[r['consensus_rank']]['name'] != r['name'] or BP[r['consensus_rank']]['position'] != r['position']]
check('master names/positions align with board', not mm, f'mismatches={mm[:10]}')
rows = list(csv.DictReader(open(f'{ROOT}/data/consensus_board_2027.csv', encoding='utf-8')))
check('CSV has 300 rows ranks 1-300', [int(x['consensus_rank']) for x in rows] == list(range(1, 301)))
STATUS = {
 78: 'Declared (around Dec 18, 2026)',
 79: 'Status conflict: declared Dec 10, 2026, then posted Dec 15, 2026 that he will be in college another year',
 187: 'Entering transfer portal (Dec 15, 2026); not a 2027 declaration',
 195: 'Returning to school (announced Dec 15, 2026)',
 216: 'Declared (Dec 18, 2026)',
 221: 'Planning to enter the 2027 NFL Draft (reported Dec 18, 2026)',
 268: 'Returning to school (re-signed with TCU, Dec 19, 2026)',
 287: 'Returning to school (announced Dec 17, 2026)',
}
RB = {r['consensus_rank']: r for r in R}
CR = {int(x['consensus_rank']): x for x in rows}
sbad = [k for k, v in STATUS.items() if not (RB[k]['draft_status'] == v and BP[k]['draft_status'] == v and CR[k]['draft_status'] == v and RB[k]['draft_status_note'] and BP[k].get('draft_status_note') and CR[k].get('draft_status_note'))]
check('8 late status updates synced across master, board JSON and CSV', not sbad, f'unsynced={sbad}')
smm = [r['consensus_rank'] for r in R if BP[r['consensus_rank']]['draft_status'] != r['draft_status']]
check('draft_status aligned between master and board for all 300', not smm, f'mismatches={smm[:10]}')

# markdown
top = open(f'{ROOT}/reports/top_prospects_2027.md', encoding='utf-8').read()
th = [int(x) for x in re.findall(r'^## No\. (\d+):', top, re.M)]
check('top_prospects_2027.md has No. 1-60 in order', th == list(range(1, 61)), f'found={len(th)}')
full = open(f'{ROOT}/reports/scouting_reports_2027_300.md', encoding='utf-8').read()
fh = [int(x) for x in re.findall(r'^## No\. (\d+):', full, re.M)]
check('scouting_reports_2027_300.md has No. 1-300 in order', fh == list(range(1, 301)), f'found={len(fh)}')

# branding
for f in ['README.md', 'reports/simulator_product_spec_notes.md', 'reports/top_prospects_2027.md', 'reports/scouting_reports_2027_300.md']:
    s = open(f'{ROOT}/{f}', encoding='utf-8').read()
    check(f'branding present: {f}', PRODUCT in s)
prof = []
for dp, dn, fn in os.walk(ROOT):
    if '/raw' in dp or 'backup' in dp or '__pycache__' in dp: continue
    for f in fn:
        if f.endswith(('.md', '.tsx')):
            s = open(os.path.join(dp, f), encoding='utf-8').read()
            if re.search(r'Profiler', s): prof.append(os.path.relpath(os.path.join(dp, f), ROOT))
check('no stale "Profiler" product naming in active README/reports', not prof, f'files={prof}')

# em-dashes
em = []
for sub in ['data', 'reports']:
    for dp, dn, fn in os.walk(f'{ROOT}/{sub}'):
        for f in fn:
            p = os.path.join(dp, f)
            try: s = open(p, encoding='utf-8').read()
            except Exception: continue
            c = s.count('\u2014') + s.count('\\u2014')
            if c: em.append((os.path.relpath(p, ROOT), c))
for f in ['README.md']:
    if '\u2014' in open(f'{ROOT}/{f}', encoding='utf-8').read(): em.append((f, 1))
nfiles = sum(len(fn) for dp, dn, fn in os.walk(f'{ROOT}/data')) + sum(len(fn) for dp, dn, fn in os.walk(f'{ROOT}/reports'))
check('zero em-dashes in data/ and reports/ (plus README)', not em, f'files_scanned={nfiles}; hits={em}')

# league neutrality
team = re.compile(r'cowboys|steelers', re.I)
thits = []
for r in R:
    sr = r['scouting_report']
    for k in ['broadcast_hook', 'scheme_fit', 'strengths', 'weaknesses', 'production']:
        v = sr.get(k)
        txt = ' '.join(v) if isinstance(v, list) else str(v)
        if team.search(txt): thits.append((r['consensus_rank'], k))
    if team.search(sr['scheme_fit']) : pass
for f in ['reports/top_prospects_2027.md', 'reports/scouting_reports_2027_300.md']:
    for line in open(f'{ROOT}/{f}', encoding='utf-8'):
        if line.startswith('**Scheme fit') and team.search(line): thits.append((f, line[:80]))
check('league-neutral scouting text (no Cowboys/Steelers scheme assumptions)', not thits, f'hits={thits}')
city = [(r['consensus_rank'], r['scouting_report']['scheme_fit']) for r in R if re.search(r'dallas|pittsburgh', r['scouting_report']['scheme_fit'], re.I)]
check('no Dallas/Pittsburgh mentions inside scheme_fit fields', not city, f'hits={city}')
mock_notes = [(r['consensus_rank'], k) for r in R for k in ['stock_note', 'note'] if re.search(r'dallas|pittsburgh', str(r['scouting_report'].get(k, '')), re.I)]
print('INFO mock landing notes mentioning Dallas/Pittsburgh (factual mock slots, not scheme fit):', mock_notes)

# URL live checks for ranks 1-22 (includes 20 and 21)
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
def curl(u):
    return subprocess.run(['curl','-sL','-o','/dev/null','-w','%{http_code}','-A',UA,'--max-time','25',u],capture_output=True,text=True).stdout
def body(u):
    return subprocess.run(['curl','-sL','-A',UA,'--max-time','25',u],capture_output=True,text=True).stdout
owner = {}
for r in R[:22]:
    for u in [l['url'] for l in r['media_links']] + r['sources']:
        owner.setdefault(u, []).append(r['consensus_rank'])
def checkurl(u):
    k = owner[u][0]
    if 'youtube.com/watch' in u:
        return u, curl('https://www.youtube.com/oembed?format=json&url=' + quote(u, safe='')), 'yt-oembed'
    if 'espn.com/college-football/player/_/id/' in u:
        eid = u.split('/_/id/')[1].split('/')[0]
        bb = body('https://site.web.api.espn.com/apis/common/v3/search?query=' + quote(RB[k]['name']) + '&limit=20&type=player')
        code = curl(f'https://site.web.api.espn.com/apis/common/v3/sports/football/college-football/athletes/{eid}')
        return u, ('200' if code == '200' and eid in bb else f'{code}/search={eid in bb}'), 'espn-api'
    return u, curl(u), 'curl'
res = {}
with cf.ThreadPoolExecutor(8) as ex:
    for u, code, how in ex.map(checkurl, sorted(owner)):
        res[u] = {'ranks': owner[u], 'status': code, 'method': how}
bad = {u: v for u, v in res.items() if v['status'] != '200'}
for rk in (20, 21):
    sub_ = {u: v for u, v in res.items() if rk in v['ranks']}
    badsub = {u: v['status'] for u, v in sub_.items() if v['status'] != '200'}
    check(f'rank {rk} URLs live-checked and non-404', not badsub, f'checked={len(sub_)}; bad={badsub}')
    for u, v in sub_.items(): print('   ', rk, v['status'], v['method'], u)
check('ranks 1-22 URLs live-checked and non-404', not bad, f'checked={len(res)}; bad={ {u: v["status"] for u, v in bad.items()} }')
json.dump(res, open(f'{ROOT}/raw/merge_300/urlcheck_top22.json', 'w'), indent=1)

fails = [n for n, ok, d in results if not ok]
print(f'\nSUMMARY: {len(results) - len(fails)} passed, {len(fails)} failed' + (f' -> {fails}' if fails else ''))
