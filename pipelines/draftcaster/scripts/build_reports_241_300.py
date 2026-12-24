import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
import json, sys
from urllib.parse import quote_plus
sys.path.insert(0, _DC_ROOT+'/raw/reports_241_300')
from content_a_241_300 import C as A
from content_b_241_300 import C as B
from content_c_241_300 import C as Cc
C = {**A, **B, **Cc}
R = _DC_ROOT+'/raw/reports_241_300/'
board = {p['consensus_rank']: p for p in json.load(open(_DC_ROOT+'/data/consensus_board_2027.json'))['prospects']}
espn = json.load(open(R + 'espn/stats.json'))
pfn = json.load(open(R + 'pfn/pfn_index.json'))
ndb = json.load(open(R + 'ndb/ndb_index.json'))
stm = json.load(open(R + 'stm/stm_index.json'))
tank = json.load(open(R + 'tank_fetch_log.json'))
yt = json.load(open(R + 'yt/yt_verified.json'))
ytpick = json.load(open(R + 'yt_pick_241_300.json'))

NDB_BAD = {259, 270, 276, 278, 284, 288, 292}
stm_txt = open(R + 'stm_clean.txt', encoding='utf-8').read()
import re
stm_blocks = {}
for part in re.split(r'^===== *', stm_txt, flags=re.M):
    m = re.match(r'(\d+)', part.strip())
    if m: stm_blocks[int(m.group(1))] = part
STM_OK = {k for k, v in stm_blocks.items() if 'not written his scouting report' not in v and 'no scouting section' not in v}

extra = {
 243: [("scouting", "June 2026 summer scouting report: Jalen Thompson (June 5, 2026)", "https://bucswire.usatoday.com/story/sports/nfl/buccaneers/2026/06/05/2027-nfl-draft-summer-report-jalen-thompson-edge-arizona-state/90410863007/"),
       ("stats", "PFN college stats page: Jalen Thompson", "https://www.profootballnetwork.com/players/jalen-thompson-26v4")],
 247: [("scouting", "NFL Draft Countdown prospect profile: Hayden Hansen", "https://www.draftcountdown.com/2027-nfl-draft/prospect-profile/hayden-hansen-te-oklahoma-2027/"),
       ("news", "Stormin in Norman: Hayden Hansen injury update, Oklahoma TE left in first half vs. Missouri (Nov 28, 2026)", "https://stormininnorman.com/hayden-hansen-injury-update-oklahoma-te-left-in-first-half-vs-missouri")],
 246: [("news", "The Daily Illini: Houser, Bailey, Scott opt out of Duke's Mayo Bowl (Dec 9, 2026)", "https://dailyillini.com/sports-stories/mens-sports/football/2026/12/09/houser-bailey-scott-out-mayo-bowl/")],
 257: [("scouting", "NFL Draft Countdown prospect profile: Miguel Mitchell", "https://www.draftcountdown.com/2027-nfl-draft/prospect-profile/miguel-mitchell-s-arkansas-2027-nfl-draft-prospect-profile-scouting-report/"),
       ("film", "ESPN video: Miguel Mitchell picks off Vanderbilt", "https://www.espn.com/video/clip?id=50207218")],
 258: [("scouting", "NFL Draft Countdown prospect profile: Nathaniel Staehling", "https://www.draftcountdown.com/2027-nfl-draft/prospect-profile/nathaniel-staehling-lb-michigan-2027-nfl-draft-prospect-profile-scouting-report/")],
 259: [("scouting", "NFL Draft Countdown prospect profile: Jalen Buckley", "https://www.draftcountdown.com/2027-nfl-draft/prospect-profile/jalen-buckley-rb-western-michigan-2027/")],
 262: [("scouting", "Mock NFL Draft player profile: Jabari Mack", "https://mocknfldraft.com/player/jabari-mack"),
       ("scouting", "Pigskin Nightly draft profile: Jabari Mack", "https://pigskinnightly.com/draft/prospects/jabari-mack-louisville")],
 263: [("scouting", "NFL Draft Buzz scouting profile: Tamarcus Cooley", "https://www.nfldraftbuzz.com/Player/Tamarcus-Cooley-DB-Maryland"),
       ("scouting", "ScoutSZN scouting profile: Tamarcus Cooley", "https://scoutszn.com/player/3745"),
       ("film", "ESPN video: Tamarcus Cooley picks off Texas A&M", "https://www.espn.com/video/clip?id=50039276")],
 264: [("scouting", "NFL Draft Countdown prospect profile: Conner Moore", "https://www.draftcountdown.com/2027-nfl-draft/prospect-profile/conner-moore-iol-michigan-state-2027-nfl-draft-prospect-profile-scouting-report/")],
 267: [("scouting", "Bleacher Report scouting report: Carson Hinzman (Dec 7, 2026)", "https://bleacherreport.com/articles/25525272-nfl-draft-2027-scouting-report-ohio-state-iol-carson-hinzman")],
 268: [("scouting", "First And Ten scouting profile: Ansel Din-Mbuh", "https://firstandten.net/player/ansel-din-mbuh-2027"),
       ("news", "Frogs O' War: TCU re-signs DL Ansel Din-Mbuh (Dec 19, 2026)", "https://www.frogsowar.com/big12-football/51924/football-tcu-re-signs-dl-ansel-din-mbuh")],
 269: [("scouting", "NFLMocks: New Mexico pass rusher Darren Agu has NFL scouts intrigued (Nov 8, 2026)", "https://nflmocks.com/new-mexico-darren-agu-2027-nfl-draft-scouts-intrigued-01m6vw3p1s4y")],
 270: [("scouting", "NFL Draft Countdown prospect profile: Eli Gillman", "https://www.draftcountdown.com/2027-nfl-draft/prospect-profile/eli-gillman-rb-montana-2027/")],
 272: [("news", "ESPN: Notre Dame rules out LB Drayk Bowen (ankle) vs. Miami (Nov 2, 2026)", "https://www.espn.com/college-football/story/_/id/50359851/no-4-notre-dame-rules-lb-drayk-bowen-vs-no-1-miami"),
       ("news", "On3: Notre Dame injury update ahead of Cotton Bowl (Dec 6, 2026)", "https://www.on3.com/teams/notre-dame-fighting-irish/news/notre-dame-fighting-irish-football-injury-update-december-6-2026/")],
 273: [("news", "RotoWire: Jaden Craig ruled out for Week 13 vs. Texas Tech (Nov 23, 2026)", "https://www.rotowire.com/cfootball/headlines/jaden-craig-injury-wont-play-in-week-13-241265"),
       ("film", "ESPN video: Jaden Craig throws 5-yard touchdown", "https://www.espn.com/video/clip?id=50482801")],
 276: [("film", "ESPN video: Elijah Green interception vs. Memphis (2025)", "https://www.espn.com/video/clip?id=46491268")],
 281: [("stats", "Miami roster bio: Matthew McCoy", "https://miamihurricanes.com/sports/football/roster/player/matthew-mccoy"),
       ("news", "Miami Herald: Matt McCoy moving outside to tackle", "https://www.miamiherald.com/sports/college/acc/university-of-miami/article317040319.html")],
 282: [("scouting", "NFL Draft Countdown prospect profile: Chas Nimrod", "https://www.draftcountdown.com/2027-nfl-draft/prospect-profile/chas-nimrod-wr-auburn-2027-nfl-draft-prospect-profile-scouting-report/")],
 283: [("news", "ESPN: Oregon's Evan Stewart arrested on DUI charge (Oct 20, 2026)", "https://www.espn.com/college-football/story/_/id/50217703/oregon-wr-evan-stewart-arrested-dui-charge")],
 284: [("news", "On3: Iowa DB Deshaun Lee injured in fourth quarter vs. Tennessee in CFP (Dec 19, 2026)", "https://www.on3.com/news/iowa-db-deshaun-lee-injured-in-fourth-quarter-vs-tennessee-in-college-football-playoff/")],
 287: [("news", "Arizona Sports: CJ Fite to return to Arizona State for final season (Dec 17, 2026)", "https://arizonasports.com/ncaa/arizona-state/asu-football/cj-fite-returns-2027")],
 288: [("scouting", "ScoutSZN scouting profile: Roger Carreon", "https://scoutszn.com/player/9968"),
       ("news", "Sports Illustrated: Where Boise State and Texas players stand in 2027 mock drafts", "https://www.si.com/college/boise-state/football/where-boise-state-and-texas-players-stand-in-the-latest-nfl-mock-drafts")],
 292: [("news", "ESPN: Tennessee loses top pass rusher Tyree Weathersby for season (Nov 9, 2026)", "https://www.espn.com/college-football/story/_/id/50434137/tennessee-loses-top-pass-rusher-tyree-weathersby-season")],
 293: [("news", "Clemson Wire: Corey Myrick set to return to Clemson, per reports (Dec 13, 2026)", "https://clemsonwire.usatoday.com/story/sports/college/clemson/football/2026/12/13/clemson-football-star-defensive-back-corey-myrick-set-to-return-per-report/93217439007/")],
 295: [("stats", "Wisconsin roster bio: Javan Robinson", "https://uwbadgers.com/sports/football/roster/javan-robinson/15444"),
       ("news", "Badgers Wire: Wisconsin CB accepts East-West Bowl invitation (Dec 19, 2026)", "https://badgerswire.usatoday.com/story/sports/college/badgers/football/2026/12/19/wisconsin-cb-accepts-invitation-to-shriners-childrens-east-west-bowl/93274751007/"),
       ("film", "ESPN video: Javan Robinson picks off Quinn Ewers (2025 Peach Bowl)", "https://www.espn.com/video/clip?id=43251140")],
 297: [("news", "The Daily Illini: Houser, Bailey, Scott opt out of Duke's Mayo Bowl (Dec 9, 2026)", "https://dailyillini.com/sports-stories/mens-sports/football/2026/12/09/houser-bailey-scott-out-mayo-bowl/")],
 299: [("news", "CBS Sports: LSU DB Dashawn Spears out for season with ACL injury (Sept 20, 2026)", "https://www.cbssports.com/college-football/news/lsu-dashawn-spears-acl-injury-treydez-green/"),
       ("film", "ESPN video: LSU's Dashawn Spears picks off DJ Lagway", "https://www.espn.com/video/clip?id=46248617")],
 266: [("news", "ESPN: Texas DL Hero Kanu undergoes season-ending surgery on arm (Nov 16, 2026)", "https://www.espn.com/college-football/story/_/id/50503942/texas-dl-hero-kanu-undergoes-season-ending-surgery-arm")],
 300: [("news", "ESPN: Stephen Daley, Kellan Wyatt get injunction to play for Hoosiers (Sept 24, 2026)", "https://www.espn.com/college-football/story/_/id/50013970/stephen-daley-kellan-wyatt-get-injunction-play-hoosiers")],
}
# fallback YouTube film/interview videos for players with no curated highlight
fallback_yt = {
 245: ("ngcZywxJXfM", "YouTube interview: Jay'Vion Cole, Built by the Journey (Hunter Pinke)"),
 264: ("2vGsz7blQNU", "YouTube: Michigan State OL Conner Moore didn't need a sales pitch to return (MLive)"),
 267: ("5EvvHOZwj4g", "YouTube: Ohio State Player Spotlight, Carson Hinzman (WBNS 10TV)"),
 277: ("hdySiHU1MHs", "YouTube: Jayden Montgomery, Iowa (Draft Professor)"),
 281: ("u5KDpcacpXs", "YouTube interview: CaneSport Reel Talk with Miami OL Matthew McCoy (CaneSport)"),
 289: ("8utKTZt-nT4", "YouTube: Kentucky OL Tegra Tshabola, Media Day 2026 (KySports.TV)"),
 292: ("RQf277HGLvA", "YouTube: 30 Days 30 Vols, Tyree Weathersby (WVLT News)"),
 298: ("3C-6ceaqJtc", "YouTube: Mizzou center Dominick Giudice embracing his role as captain (KMOV St. Louis)"),
 251: ("Bq1xjNu4-ro", "YouTube: Elijah Pritchett Nebraska OT prospect video"),
 254: ("2tEpF43VKB8", "YouTube: Jaray Bledsoe, Mississippi State (Draft Professor)"),
 266: ("De404PUAGSk", "YouTube: Hero Kanu, Texas, 2025 highlights (Gothers)"),
 288: ("P8noglIqeo8", "YouTube: Boise State 2027 NFL Draft prospects Dylan Riley, Roger Carreon and Jayden Virgin-Morgan"),
 299: ("p959W7EjGa4", "YouTube: 255 Snaps and a Dream, Dashawn Spears scouting report (BallsTalkSports)"),
}

status_override = {
 268: "Returning to school (re-signed with TCU, Dec 19, 2026)",
 287: "Returning to school (announced Dec 17, 2026)",
 293: "Reportedly returning to school (Dec 13, 2026)",
}

reports = []
for k in range(241, 301):
    b = board[k]; c = C[k]
    links = []
    eid = espn[str(k)]['id']
    links.append({"type": "stats", "label": f"ESPN player page: {b['name']}", "url": f"https://www.espn.com/college-football/player/_/id/{eid}"})
    if tank.get(str(k), [None, None])[1] == '200':
        links.append({"type": "stats", "label": "Tankathon player page and stats", "url": f"https://www.tankathon.com/nfl/players/{tank[str(k)][0]}"})
    p = pfn.get(str(k), {})
    if p.get('code') == '200' and p.get('slug'):
        links.append({"type": "scouting", "label": f"PFN draft profile: {b['name']}", "url": f"https://www.profootballnetwork.com/players/{p['slug']}/draft"})
    n = ndb.get(str(k))
    if n and k not in NDB_BAD and k != 263:
        links.append({"type": "scouting", "label": f"NFL Draft Buzz scouting profile: {b['name']}", "url": n[0]})
    if k in STM_OK and stm.get(str(k)):
        links.append({"type": "scouting", "label": f"StickToTheModel scouting report: {b['name']}", "url": stm[str(k)]})
    for v in ytpick.get(str(k), []):
        info = yt[v]
        kind = "film" if any(w in info['title'].lower() for w in ('film', 'scouting', 'every', 'watchlist')) else "highlights"
        links.append({"type": kind, "label": f"YouTube: {info['title']} ({info['author']})", "url": f"https://www.youtube.com/watch?v={v}"})
    if k in fallback_yt:
        v, lab = fallback_yt[k]
        links.append({"type": "film", "label": lab, "url": f"https://www.youtube.com/watch?v={v}"})
    for t, lab, u in extra.get(k, []):
        links.append({"type": t, "label": lab, "url": u})
    if not any(l['type'] in ('film', 'highlights') for l in links):
        q = quote_plus(f"{b['name']} {b['school']} football highlights")
        links.append({"type": "highlights", "label": f"YouTube search: {b['name']} {b['school']} highlights", "url": "https://www.youtube.com/results?search_query=" + q})
    # dedupe
    seen = set(); dd = []
    for l in links:
        if l['url'] in seen: continue
        seen.add(l['url']); dd.append(l)
    links = dd
    status_note = c['status']
    rep = {
        "consensus_rank": k,
        "position_rank": b['position_rank'],
        "name": b['name'],
        "position": b['position'],
        "school": b['school'],
        "class_year": b['class_year'],
        "draft_status": b['draft_status'],
        "draft_status_note": status_note,
        "height": b['height'],
        "weight": b['weight'],
        "projected_range": b['projected_range'],
        "avg_big_board": b['avg_big_board'],
        "big_boards_counted": b['big_boards_counted'],
        "avg_mock": b['avg_mock'],
        "mocks_counted": b['mocks_counted'],
        "scouting_report": {
            "broadcast_hook": c['hook'],
            "production": c['production'],
            "strengths": c['strengths'],
            "weaknesses": c['weaknesses'],
            "scheme_fit": c['fit'],
            "stock_note": status_note,
            "note": status_note,
            "scouting_depth": c['depth'],
        },
        "media_links": links,
        "sources": [l['url'] for l in links],
    }
    reports.append(rep)

out = {
 "title": "2027 NFL Draft scouting reports, consensus ranks 241-300",
 "last_updated": "2026-12-19",
 "timezone": "America/Chicago",
 "count": len(reports),
 "method": "Stats from ESPN player data (public ESPN athlete API) and the consensus board, cross-checked against Tankathon where pages exist. Traits synthesized from published public scouting (PFN scouting reports and trait grades, NFL Draft Buzz, StickToTheModel, Draft Countdown, Bleacher Report, First And Ten, NFLMocks, ScoutSZN, a June 2026 summer scouting report) and written fresh. Where published trait scouting is thin (notably ranks 262, 281, 288, 295), the report says so and leans on verified production and grades. Declaration and return status checked against the PFN declarations tracker (updated Dec 18, 2026), the MockPro tracker and December news reports. League-neutral throughout. Links checked live on Dec 19, 2026.",
 "reports": reports,
}
s = json.dumps(out, indent=1, ensure_ascii=False)
s = s.replace('\u2014', ', ').replace('\u2013', '-')
open(_DC_ROOT+'/data/scouting_reports_241_300.json', 'w', encoding='utf-8').write(s + '\n')
print('written', len(reports))
from collections import Counter
print(Counter(len(r['media_links']) for r in reports))
print('STM_OK', sorted(STM_OK))
