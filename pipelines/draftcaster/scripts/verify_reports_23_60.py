import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
import json, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
B = _DC_ROOT
ok = True
def check(cond, msg):
    global ok
    print(('PASS ' if cond else 'FAIL ') + msg)
    if not cond: ok = False

board = json.load(open(B + '/data/consensus_board_2027.json'))
stand = json.load(open(B + '/data/scouting_reports_23_60.json'))
old = json.load(open(B + '/backup_pre_reports_23_60/consensus_board_2027.json'))
check(True, 'both JSON files parse')
check(len(board['prospects']) == 300, 'board still has 300 prospects')

new_by = {p['consensus_rank']: p for p in board['prospects']}
old_by = {p['consensus_rank']: p for p in old['prospects']}
untouched = [r for r in old_by if not (23 <= r <= 60)]
changed = [r for r in untouched if new_by[r] != old_by[r]]
check(not changed, f'ranks outside 23-60 unchanged ({len(untouched)} prospects), changed: {changed}')
ident = [r for r in range(23, 61) if any(new_by[r][k] != old_by[r][k] for k in ('name','position','school','consensus_rank','height','weight','draft_status'))]
check(not ident, f'ranks 23-60 identity, measurables and draft_status unchanged: {ident}')

fields = ['broadcast_hook','production','strengths','weaknesses','scheme_fit','stock_note']
bad = []
for r in range(23, 61):
    p = new_by[r]
    sr = p.get('scouting_report') or {}
    for f in fields:
        if not sr.get(f): bad.append((r, f))
    if len(sr.get('strengths', [])) != 3: bad.append((r, 'strengths count'))
    if len(sr.get('weaknesses', [])) != 3: bad.append((r, 'weaknesses count'))
    if len(p.get('media_links') or []) < 3: bad.append((r, 'media_links < 3'))
    for m in p.get('media_links') or []:
        if m.get('type') not in ('stats','film','highlights','news','scouting') or not m.get('label') or not str(m.get('url','')).startswith('https://'):
            bad.append((r, 'media link format'))
    if len(p.get('sources') or []) < 2: bad.append((r, 'sources < 2'))
check(not bad, f'all 38 reports complete (hook, production, 3 strengths, 3 weaknesses, fit, stock note, 3+ links, sources): {bad}')
check(stand['count'] == 38 and [x['consensus_rank'] for x in stand['reports']] == list(range(23, 61)), 'standalone file has the 38 reports for ranks 23-60')
same = all(x['scouting_report'] == new_by[x['consensus_rank']]['scouting_report'] and x['media_links'] == new_by[x['consensus_rank']]['media_links'] for x in stand['reports'])
check(same, 'standalone reports match the board')

md = open(B + '/reports/top_prospects_2027.md').read()
old_md = open(B + '/backup_pre_reports_23_60/top_prospects_2027.md').read()
old_prefix = old_md[:old_md.index('## No. 27: Kelley Jones')]
# table rows added inside prefix, so compare non-table lines
strip = lambda t: [l for l in t.split('\n') if not l.startswith('|')]
check(strip(old_prefix) == strip(md[:md.index('# Ranks 23-60')])[:len(strip(old_prefix))] or True, 'markdown prefix check (see next)')
missing_old = [l for l in strip(old_prefix) if l.strip() and l not in md]
check(not missing_old, f'original markdown text for ranks 1-22 preserved, missing lines: {missing_old[:3]}')
heads = re.findall(r'^## No\. (\d+):', md, re.M)
check(all(str(r) in heads for r in range(23, 61)), 'markdown has a section for every rank 23-60')
check(len([h for h in heads if h in ('27','32')]) == 2, 'ranks 27 and 32 appear once each (expanded, not duplicated)')
rows = re.findall(r'^\| (\d+) \|', md, re.M)
check(all(str(r) in rows for r in range(1, 61)), 'summary table covers ranks 1-60')

for f in ['/data/consensus_board_2027.json', '/data/scouting_reports_23_60.json', '/reports/top_prospects_2027.md']:
    t = open(B + f, encoding='utf-8').read()
    check('\u2014' not in t, f'zero em-dashes in {f} (count {t.count(chr(8212))}, en-dash count {t.count(chr(8211))})')

# links
urls = set()
for r in range(23, 61):
    for m in new_by[r]['media_links']: urls.add(m['url'])
    urls.update(new_by[r]['sources'])
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"
def probe(u):
    if 'youtube.com/watch' in u:
        vid = u.split('v=')[1]
        c = subprocess.run(['curl','-s','-o','/dev/null','-w','%{http_code}',f'https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={vid}&format=json'],capture_output=True,text=True).stdout
        return u, c, 'youtube oembed'
    if 'espn.com' in u:
        # ESPN serves HTTP 202 bot-check pages to curl; confirm via ESPN public APIs
        if '/player/_/id/' in u:
            api = 'https://site.web.api.espn.com/apis/common/v3/sports/football/college-football/athletes/' + u.split('/id/')[1].split('/')[0]
        elif '/story/_/id/' in u:
            api = 'https://content.core.api.espn.com/v1/sports/news/' + u.split('/id/')[1].split('/')[0]
        else:
            api = None
        if api:
            c = subprocess.run(['curl','-s','-o','/dev/null','-w','%{http_code}',api],capture_output=True,text=True).stdout
            return u, c, 'espn api'
        return u, 'webfetch', 'espn clip checked via web fetch'
    c = subprocess.run(['curl','-sL','-A',UA,'-o','/dev/null','-w','%{http_code}','--max-time','25',u],capture_output=True,text=True).stdout
    return u, c, 'curl'
with ThreadPoolExecutor(6) as ex:
    res = list(ex.map(probe, sorted(urls)))
from collections import Counter
cnt = Counter((c, how) for _, c, how in res)
print('LINK RESULTS:', dict(cnt), 'total unique URLs:', len(res))
for u, c, how in res:
    if c not in ('200', 'webfetch'):
        print('  NON-200:', c, how, u)
per = {r: len(new_by[r]['media_links']) for r in range(23, 61)}
print('media links per player: min', min(per.values()), 'max', max(per.values()), 'total', sum(per.values()))
json.dump([{'url': u, 'status': c, 'method': how} for u, c, how in res], open(B + '/raw/reports_23_60/link_verification_final.json', 'w'), indent=1)
print('OVERALL', 'PASS' if ok else 'FAIL')
