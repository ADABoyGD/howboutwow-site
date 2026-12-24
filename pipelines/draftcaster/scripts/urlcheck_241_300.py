import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
import json, subprocess, sys, concurrent.futures as cf
from urllib.parse import quote
P = _DC_ROOT+'/data/scouting_reports_241_300.json'
d = json.load(open(P, encoding='utf-8'))
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
urls = sorted({l['url'] for r in d['reports'] for l in r['media_links']} | {u for r in d['reports'] for u in r['sources']})
def curl(u, extra=()):
    out = subprocess.run(['curl','-sL','-o','/dev/null','-w','%{http_code}|%{url_effective}','-A',UA,'--max-time','25',*extra,u],capture_output=True,text=True).stdout
    code,_,eff = out.partition('|')
    return code, eff
def body(u):
    return subprocess.run(['curl','-sL','-A',UA,'--max-time','25',u],capture_output=True,text=True).stdout
espn_ids = {r['consensus_rank']: [l['url'].rsplit('/',2)[-2] for l in r['media_links'] if 'espn.com/college-football/player' in l['url']][0] for r in d['reports']}
names = {r['consensus_rank']: r['name'] for r in d['reports']}
owner = {}
for r in d['reports']:
    for l in r['media_links']: owner.setdefault(l['url'], []).append(r['consensus_rank'])
def check(u):
    k = owner[u][0]
    if 'youtube.com/watch' in u:
        code, _ = curl('https://www.youtube.com/oembed?format=json&url=' + quote(u, safe=''))
        return u, code, 'yt-oembed'
    if 'espn.com/college-football/player/_/id/' in u:
        eid = u.rsplit('/',2)[-2]
        b = body(f'https://site.web.api.espn.com/apis/common/v3/search?region=us&lang=en&query={quote(names[k])}&limit=20&type=player')
        code, _ = curl(f'https://sports.core.api.espn.com/v2/sports/football/leagues/college-football/athletes/{eid}')
        ok = eid in b
        return u, ('200' if code=='200' and ok else f'{code}/search={ok}'), 'espn-api'
    if 'espn.com/video/clip' in u:
        cid = u.split('id=')[-1]
        code, _ = curl(f'https://site.api.espn.com/apis/site/v2/sports/football/college-football/news?limit=1')  # connectivity noop
        b = body(f'https://content.core.api.espn.com/v1/video/clips/{cid}')
        ok = cid in b and '"error' not in b[:200].lower()
        return u, ('200' if ok else 'clip-missing'), 'espn-video-api'
    if 'espn.com/college-football/story/_/id/' in u:
        sid = u.split('/_/id/')[1].split('/')[0]
        b = body(f'https://content.core.api.espn.com/v1/sports/news/{sid}')
        ok = f'"id":{sid}' in b.replace(' ','')
        return u, ('200' if ok else 'story-missing'), 'espn-news-api'
    code, eff = curl(u)
    if 'draftcountdown' in u and code in ('202','403'):
        return u, code, 'dc-botcheck'
    return u, code, 'curl eff=' + eff
res = {}
with cf.ThreadPoolExecutor(8) as ex:
    for u, code, how in ex.map(check, urls):
        res[u] = (code, how)
bad = {u:v for u,v in res.items() if v[0] != '200'}
print('urls', len(urls), 'ok', len(urls)-len(bad), 'not ok', len(bad))
for u,v in bad.items(): print(' ', owner[u], v, u)
json.dump(res, open(_DC_ROOT+'/raw/reports_241_300/urlcheck_241_300.json','w'), indent=1)
