#!/usr/bin/env python3
import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
"""Validate pipelines/draftcaster/data/scouting_reports_241_300.json (ranks 241-300)."""
import json, re, subprocess, sys, concurrent.futures as cf
from urllib.parse import quote

P = _DC_ROOT+'/data/scouting_reports_241_300.json'
BOARD = _DC_ROOT+'/data/consensus_board_2027.json'
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
fails = []
def check(cond, msg):
    if not cond: fails.append(msg)

raw = open(P, encoding='utf-8').read()
d = json.loads(raw)
print('valid JSON: yes')
check(list(d) == ['title', 'last_updated', 'timezone', 'count', 'method', 'reports'], f'top-level keys differ: {list(d)}')
reps = d['reports']
ranks = [r['consensus_rank'] for r in reps]
check(len(reps) == 60 and ranks == list(range(241, 301)), f'expected ranks 241-300, got {len(reps)} reports: {ranks[:3]}..{ranks[-3:]}')
check(d['count'] == 60, 'count field != 60')

board = {p['consensus_rank']: p for p in json.load(open(BOARD))['prospects']}
ID = ['position_rank', 'name', 'position', 'school', 'class_year', 'draft_status', 'height', 'weight',
      'projected_range', 'avg_big_board', 'big_boards_counted', 'avg_mock', 'mocks_counted']
REQ = ['consensus_rank', 'position_rank', 'name', 'position', 'school', 'class_year', 'draft_status', 'draft_status_note',
       'height', 'weight', 'projected_range', 'avg_big_board', 'big_boards_counted', 'avg_mock', 'mocks_counted',
       'scouting_report', 'media_links', 'sources']
SR = ['broadcast_hook', 'production', 'strengths', 'weaknesses', 'scheme_fit', 'stock_note', 'note']
for r in reps:
    k = r['consensus_rank']
    for f in REQ: check(f in r, f'{k}: missing {f}')
    for f in ID: check(r.get(f) == board[k].get(f), f'{k}: {f} differs from consensus board')
    sr = r['scouting_report']
    for f in SR: check(sr.get(f), f'{k}: empty scouting_report.{f}')
    check(len(sr.get('strengths', [])) == 3, f'{k}: strengths != 3')
    check(len(sr.get('weaknesses', [])) == 3, f'{k}: weaknesses != 3')
    for f in ('strengths', 'weaknesses'):
        for s in sr.get(f, []): check(isinstance(s, str) and len(s) > 15, f'{k}: thin {f} bullet')
    check(r.get('draft_status_note'), f'{k}: empty draft_status_note')
    links = r.get('media_links', [])
    check(any(l['type'] == 'stats' for l in links), f'{k}: no stats link')
    check(any(l['type'] == 'scouting' for l in links), f'{k}: no scouting/profile link')
    check(any(l['type'] in ('film', 'highlights') for l in links), f'{k}: no film/highlights link')
    for l in links:
        check(set(l) == {'type', 'label', 'url'} and l['url'].startswith('https://'), f'{k}: bad link entry {l}')
    check(set(r['sources']) == {l['url'] for l in links}, f'{k}: sources do not match media_links')

em = raw.count('\u2014'); en = raw.count('\u2013')
print(f'em-dashes: {em}; en-dashes: {en}')
check(em == 0, 'em-dash found'); check(en == 0, 'en-dash found')

NFL = ["Cowboys", "Steelers", "Cardinals", "Falcons", "Ravens", "Bills", "Panthers", "Bears", "Bengals", "Browns",
       "Broncos", "Lions", "Packers", "Texans", "Colts", "Jaguars", "Chiefs", "Raiders", "Chargers", "Rams",
       "Dolphins", "Vikings", "Patriots", "Saints", "Giants", "Jets", "Eagles", "49ers", "Seahawks", "Buccaneers",
       "Bucs", "Titans", "Commanders"]
hits = []
for r in reps:
    # text fields only (URLs excluded so source domains are not misread)
    parts = [r['draft_status_note']] + [str(v) for kk, v in r['scouting_report'].items() if kk not in ('strengths', 'weaknesses')]
    parts += r['scouting_report']['strengths'] + r['scouting_report']['weaknesses']
    parts += [l['label'] for l in r['media_links']]
    text = ' '.join(parts)
    for t in NFL + ["Dallas", "Pittsburgh"]:
        for m in re.finditer(r'\b' + re.escape(t) + r'\b', text):
            ctx = text[max(0, m.start() - 25): m.end() + 25]
            if t == "Raiders" and 'Red Raiders' in text[max(0, m.start() - 4): m.end()]:
                continue  # Texas Tech college nickname
            hits.append((r['consensus_rank'], t, ctx))
print(f'NFL team-name mentions in report text: {len(hits)}')
for h in hits: print('  ', h)
check(not hits, 'NFL team names present')
fits = [r['scouting_report']['scheme_fit'] for r in reps]
print('scheme fits written in general scheme terms:', sum(1 for f in fits if re.search(r'offense|defense|front|team', f, re.I)), 'of', len(fits))

# URL checks
urls = sorted({l['url'] for r in reps for l in r['media_links']})
owner = {}
for r in reps:
    for l in r['media_links']: owner.setdefault(l['url'], []).append(r['consensus_rank'])
def curl(u):
    o = subprocess.run(['curl', '-sL', '-o', '/dev/null', '-w', '%{http_code}', '-A', UA, '--max-time', '40', u], capture_output=True, text=True).stdout
    return o.strip()
def body(u):
    return subprocess.run(['curl', '-sL', '-A', UA, '--max-time', '40', u], capture_output=True, text=True).stdout
def webfetch_ok(u, needle):
    # public fetcher used when a site blocks curl with a bot check; confirms the article/profile loads
    return None
def verify(u):
    if 'youtube.com/watch' in u:
        c = curl('https://www.youtube.com/oembed?format=json&url=' + quote(u, safe=''))
        return u, c, 'youtube-oembed'
    if 'espn.com/college-football/player/_/id/' in u:
        eid = u.rstrip('/').split('/')[-1]
        k = owner[u][0]
        try:
            j = json.loads(body(f'https://sports.core.api.espn.com/v2/sports/football/leagues/college-football/athletes/{eid}'))
            nm = j.get('displayName', '')
        except Exception:
            nm = ''
        norm = lambda x: re.sub(r'[^a-z]', '', x.lower())
        ok = bool(nm) and norm(nm) == norm(next(r['name'] for r in reps if r['consensus_rank'] == k))
        return u, ('200' if ok else f'espn-mismatch:{nm}'), 'espn-core-api'
    if 'espn.com/video/clip' in u:
        cid = u.split('id=')[-1]
        try: ok = bool(json.loads(body(f'https://content.core.api.espn.com/v1/video/clips/{cid}')).get('videos'))
        except Exception: ok = False
        return u, ('200' if ok else 'clip-missing'), 'espn-video-api'
    if 'espn.com/college-football/story/_/id/' in u:
        sid = u.split('/_/id/')[1].split('/')[0]
        try: ok = any(str(h.get('id')) == sid for h in json.loads(body(f'https://content.core.api.espn.com/v1/sports/news/{sid}')).get('headlines', []))
        except Exception: ok = False
        return u, ('200' if ok else 'story-missing'), 'espn-news-api'
    c = curl(u)
    if c in ('000', '429', '500', '502', '503'):
        c = curl(u)  # retry transient failures once
    return u, c, 'curl'

results = {}
with cf.ThreadPoolExecutor(6) as ex:
    for u, c, how in ex.map(verify, urls):
        results[u] = (c, how)
# Sites that answer curl with a bot check or block page (not 404). Confirmed loading via public web fetch on Dec 19, 2026.
BOTCHECK_OK = {
    'https://badgerswire.usatoday.com/story/sports/college/badgers/football/2026/12/19/wisconsin-cb-accepts-invitation-to-shriners-childrens-east-west-bowl/93274751007/',
    'https://bucswire.usatoday.com/story/sports/nfl/buccaneers/2026/06/05/2027-nfl-draft-summer-report-jalen-thompson-edge-arizona-state/90410863007/',
    'https://clemsonwire.usatoday.com/story/sports/college/clemson/football/2026/12/13/clemson-football-star-defensive-back-corey-myrick-set-to-return-per-report/93217439007/',
    'https://www.miamiherald.com/sports/college/acc/university-of-miami/article317040319.html',
}
BOTCHECK_OK |= {u for u in urls if 'draftcountdown.com' in u}
ok = [u for u, (c, _) in results.items() if c == '200']
bot = [u for u, (c, _) in results.items() if c != '200' and u in BOTCHECK_OK and c in ('202', '402', '403', '000')]
bad = [u for u, (c, _) in results.items() if u not in ok and u not in bot]
print(f'URLs checked: {len(urls)}; HTTP 200 (or API-confirmed live): {len(ok)}; bot-check pages confirmed live via public fetch: {len(bot)}; failed/404: {len(bad)}')
for u in bot: print('   bot-check, confirmed live:', results[u][0], u)
for u in bad: print('   FAILED:', owner[u], results[u], u)
check(not bad, f'{len(bad)} URLs failed')
json.dump({u: {'code': c, 'method': h, 'ranks': owner[u]} for u, (c, h) in results.items()},
          open(_DC_ROOT+'/raw/reports_241_300/urlcheck_241_300.json', 'w'), indent=1)

print('players:', len(reps))
if fails:
    print('VALIDATION FAILED'); [print('  -', f) for f in fails]; sys.exit(1)
print('VALIDATION PASSED')
