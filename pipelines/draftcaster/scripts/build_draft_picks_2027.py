#!/usr/bin/env python3
import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
"""Build data/draft_picks_2027.json and .csv (2027 NFL Draft 7-round pick inventory)."""
import json, csv, re
from collections import defaultdict, Counter
from bs4 import BeautifulSoup

P = _DC_ROOT+'/raw/picks'
OUT = _DC_ROOT+'/data'

TEAMS = {
 'ARI': 'Arizona Cardinals', 'ATL': 'Atlanta Falcons', 'BAL': 'Baltimore Ravens', 'BUF': 'Buffalo Bills',
 'CAR': 'Carolina Panthers', 'CHI': 'Chicago Bears', 'CIN': 'Cincinnati Bengals', 'CLE': 'Cleveland Browns',
 'DAL': 'Dallas Cowboys', 'DEN': 'Denver Broncos', 'DET': 'Detroit Lions', 'GB': 'Green Bay Packers',
 'HOU': 'Houston Texans', 'IND': 'Indianapolis Colts', 'JAX': 'Jacksonville Jaguars', 'KC': 'Kansas City Chiefs',
 'LAC': 'Los Angeles Chargers', 'LAR': 'Los Angeles Rams', 'LV': 'Las Vegas Raiders', 'MIA': 'Miami Dolphins',
 'MIN': 'Minnesota Vikings', 'NE': 'New England Patriots', 'NO': 'New Orleans Saints', 'NYG': 'New York Giants',
 'NYJ': 'New York Jets', 'PHI': 'Philadelphia Eagles', 'PIT': 'Pittsburgh Steelers', 'SEA': 'Seattle Seahawks',
 'SF': 'San Francisco 49ers', 'TB': 'Tampa Bay Buccaneers', 'TEN': 'Tennessee Titans', 'WAS': 'Washington Commanders',
}
SLUG = {'49ers':'SF','bears':'CHI','bengals':'CIN','bills':'BUF','broncos':'DEN','browns':'CLE','buccaneers':'TB',
 'cardinals':'ARI','chargers':'LAC','chiefs':'KC','colts':'IND','commanders':'WAS','cowboys':'DAL','dolphins':'MIA',
 'eagles':'PHI','falcons':'ATL','giants':'NYG','jaguars':'JAX','jets':'NYJ','lions':'DET','packers':'GB',
 'panthers':'CAR','patriots':'NE','raiders':'LV','rams':'LAR','ravens':'BAL','saints':'NO','seahawks':'SEA',
 'steelers':'PIT','texans':'HOU','titans':'TEN','vikings':'MIN'}
ROUND_START = {1:1, 2:33, 3:65, 4:101, 5:138, 6:181, 7:222}

def team(abbr):
    return {'abbr': abbr, 'name': TEAMS[abbr]}

# ---- Tankathon full order (live, fetched Dec 19, 2026) ----
rows = json.load(open(f'{P}/tank_full_parsed.json'))
picks = []
for r in rows:
    rd = ['1st','2nd','3rd','4th','5th','6th','7th'].index(r['round_title'].split()[0]) + 1
    owner = SLUG[r['owner']]
    orig = SLUG[r['orig']] if r['orig'] else owner
    picks.append(dict(round=rd, projected_overall=r['overall'], pick_in_round=r['overall'] - ROUND_START[rd] + 1,
                      owner=owner, orig=orig, comp=bool(r['comp'])))
assert len(picks) == 257

corrections = []
# Correction: Tankathon lists the Patriots' original 7th (No. 239) with Houston. Every other checked
# source shows Houston sent that pick to Dallas in the Aug 30, 2026 Nate Thomas trade.
for p in picks:
    if p['projected_overall'] == 239:
        assert p['owner'] == 'HOU' and p['orig'] == 'NE' and p['round'] == 7
        p['owner'] = 'DAL'
        corrections.append({
            'projected_overall': 239, 'round': 7, 'original_owner': 'NE',
            'tankathon_current_owner': 'HOU', 'corrected_current_owner': 'DAL',
            'reason': "Tankathon's full order, power rankings, and Texans and Cowboys team pages still list New England's 2027 seventh with Houston. Houston sent a 2027 seventh to Dallas for OT Nate Thomas on Aug 30, 2026 (DallasCowboys.com, Wikipedia 2027 NFL draft trade 63). Drafttek, The Big Board, Deepfield Sports, Blogging The Boys, the Landry Hat, and Spotrac all list a 2027 seventh with Dallas, and Drafttek, The Big Board, Deepfield, and Spotrac identify it as New England's pick (via Houston). Houston's Deepfield page lists no 2027 seventh.",
            'sources': ['https://www.dallascowboys.com/news/cowboys-agree-to-terms-on-trade-sending-ot-nate-thomas-to-texans',
                        'https://en.wikipedia.org/wiki/2027_NFL_draft',
                        'https://www.drafttek.com/2027-NFL-Draft-Team-Pages/Cowboys-Draft-Page.asp',
                        'https://deepfieldsports.com/team/dal/draft',
                        'https://www.thebigboard.gg/mock-draft/2027/dallas-cowboys']})

# ---- OTC projected compensatory picks ----
L = open(f'{P}/otc_comp_2027.txt').read().split('\n')
i0 = L.index('Compensated Departure') + 1
iend = L.index('Over 32-pick limit; not awarded')
otc = []
k = i0
while k + 2 < iend + 1 and k < iend:
    otc.append(dict(team=L[k], rd=int(L[k+1]), player=L[k+2])); k += 3
otc_by_round = defaultdict(list)
for o in otc: otc_by_round[o['rd']].append(o)
not_awarded = L[iend+1:L.index('Cancellation Charts')]

# ---- trade notes (verified from Wikipedia 2027 NFL draft trades list, Pro Sports Transactions, Drafttek) ----
NOTES = {
 7:  "Indianapolis traded its 2027 first and 2026 first and WR Adonai Mitchell to the NY Jets for CB Sauce Gardner (Nov 2025).",
 12: "Dallas traded a 2027 first (the earlier of Dallas' own pick or the Green Bay pick Dallas acquired) plus a 2026 second and DT Mazi Smith to the NY Jets for DT Quinnen Williams (Nov 2025). As of Dec 19, 2026 that is Dallas' own pick.",
 16: "Green Bay traded its 2027 first, a 2026 first and DT Kenny Clark to Dallas for DE Micah Parsons (Aug 2025). Dallas keeps the later of its own first and this Green Bay first.",
 17: "LA Rams traded their 2027 first, a 2028 second, a 2029 pick and OLB Jared Verse to Cleveland for DE Myles Garrett (June 2026).",
 26: "Jacksonville traded its 2027 first and a 2029 second to Philadelphia for DT Jordan Davis (Nov 2026).",
 30: "Chicago traded its 2027 first, 2027 fourth and a 2028 first to Tennessee for DT Jeffery Simmons and a 2028 fifth (Oct 2026).",
 46: "Houston traded its 2027 second and a 2027 seventh to Arizona for WR Marvin Harrison Jr. and a 2027 sixth (Oct 2026).",
 57: "Jacksonville traded its 2027 second and a 2028 fifth to Atlanta for S Jessie Bates III (Nov 2026).",
 63: "Buffalo traded its 2027 second to Tennessee for S Amani Hooker and a 2027 fifth (Nov 2026).",
 70: "Philadelphia traded its 2027 third and a 2026 third to Minnesota for OLB Jonathan Greenard and a 2026 seventh (Apr 2026).",
 78: "Dallas traded its 2027 third and a 2027 sixth to Pittsburgh for OT Broderick Jones and a 2027 fourth (Aug 2026).",
 82: "LA Rams traded their 2027 third and 2026 first, fifth and sixth to Kansas City for CB Trent McDuffie (Mar 2026).",
 87: "Seattle traded its 2027 third and a 2028 fifth to Indianapolis for G Quenton Nelson (Oct 2026).",
 92: "Minnesota traded its 2027 third to Las Vegas for QB Kirk Cousins (Nov 2026).",
 109: "Baltimore traded its 2027 fourth and a 2028 seventh to Arizona for QB Jacoby Brissett and a 2027 fifth (Nov 2026).",
 113: "Dallas traded its 2027 fourth to Green Bay for DE Rashan Gary (Mar 2026).",
 120: "NY Giants traded their 2027 fourth and 2026 fourth and fifth to Cleveland for a 2026 third (2026 draft trade).",
 121: "Pittsburgh traded its 2027 fourth to Dallas with OT Broderick Jones for a 2027 third and a 2027 sixth (Aug 2026).",
 123: "Seattle traded its 2027 fourth to Cleveland for a 2026 fifth (2026 draft trade).",
 124: "Kansas City traded its 2027 fourth and fifth to Indianapolis for WR Josh Downs and a 2027 seventh (Nov 2026).",
 127: "Minnesota traded its 2027 fourth and a 2026 fifth to Carolina for WR Adam Thielen, a 2027 fifth and a conditional 2026 pick (Aug 2025).",
 130: "Chicago traded its 2027 fourth to Tennessee with its 2027 first and a 2028 first for DT Jeffery Simmons and a 2028 fifth (Oct 2026).",
 132: "San Francisco traded its 2027 fourth to Indianapolis for DT DeForest Buckner (Oct 2026).",
 140: "Tennessee traded its 2027 fifth to Buffalo for S Amani Hooker and a 2027 second (Nov 2026).",
 142: "Atlanta traded its 2027 fifth and CB Clark Phillips III to Chicago for DT Gervon Dexter (Aug 2026).",
 145: "Baltimore traded its 2027 fifth and a 2028 second to Philadelphia for C Cam Jurgens and a 2027 seventh (Oct 2026).",
 147: "Arizona traded its 2027 fifth to Baltimore with QB Jacoby Brissett for a 2027 fourth and a 2028 seventh (Nov 2026).",
 148: "Houston traded its 2027 fifth and a 2025 fifth to Cleveland for 2025 Day 3 picks (Apr 2025 draft trade).",
 149: "Dallas traded its 2027 fifth and a 2026 third to Pittsburgh for WR George Pickens and a 2027 sixth (May 2025).",
 154: "New England traded its 2027 fifth and a 2028 first to Philadelphia for WR A.J. Brown (June 2026).",
 156: "Carolina traded its 2027 fifth to Minnesota with WR Adam Thielen for a 2027 fourth and a 2026 fifth (Aug 2025).",
 157: "NY Giants traded their 2027 fifth to Minnesota for QB J.J. McCarthy (Sep 2026).",
 159: "Pittsburgh traded its 2027 fifth and S Minkah Fitzpatrick to Miami for CB Jalen Ramsey, TE Jonnu Smith and a 2027 seventh (Jul 2025).",
 161: "Kansas City traded its 2027 fifth to Indianapolis with its 2027 fourth for WR Josh Downs and a 2027 seventh (Nov 2026).",
 167: "Chicago traded its 2027 fifth to New England for C Garrett Bradbury (Mar 2026).",
 182: "LA Chargers traded their 2027 sixth to New Orleans for OT Trevor Penning (Nov 2025).",
 184: "Atlanta traded its 2027 sixth to Kansas City for OT Wanya Morris and a 2027 seventh (June 2026).",
 185: "New Orleans traded its 2027 sixth to New England for WR Ja'Lynn Polk and a 2028 seventh (Sep 2025).",
 186: "Philadelphia traded a 2027 sixth (the more favorable of the Eagles and Packers sixths) and WR John Metchie III to the NY Jets for CB Michael Carter II and a 2027 seventh (Oct 2025). Tankathon lists this slot as Philadelphia's original pick.",
 187: "Baltimore traded its 2027 sixth and a 2026 fifth to San Francisco for a 2026 fourth (2026 draft); San Francisco traded a 2027 sixth to Indianapolis for WR Keenan Allen (Nov 2026). Tankathon lists this slot as Baltimore's original pick, now held by Indianapolis.",
 188: "NY Jets traded their 2027 sixth and a 2026 sixth to Minnesota for DT Harrison Phillips and a 2027 seventh (Aug 2025).",
 189: "Arizona traded its 2027 sixth to Houston with WR Marvin Harrison Jr. for a 2027 second and seventh (Oct 2026).",
 190: "Indianapolis traded its 2027 sixth to Buffalo for C Sedrick Van Pran-Granger and a 2027 seventh (Aug 2026).",
 191: "Dallas traded a conditional 2027 sixth and a 2028 second to Pittsburgh for CB Joey Porter Jr. (Oct 2026).",
 194: "Houston traded its 2027 sixth to New England for LB Marte Mapu and a 2027 seventh (Apr 2026).",
 202: "Cleveland traded its 2027 sixth to Houston for T Cam Robinson and a 2027 seventh (Sep 2025).",
 203: "Seattle traded its 2027 sixth to the LA Chargers for CB Avery Smith (Aug 2026).",
 204: "The NY Jets traded QB Justin Fields to Kansas City (Mar 2026) in a deal involving 2027 sixth-round picks; Pro Sports Transactions lists the 2027 sixth in that deal as the 49ers pick. The Jets then traded a 2027 sixth (Chiefs pick) to Las Vegas for OL Jordan Meredith and a 2029 seventh (Aug 2026). Tankathon lists this slot as Kansas City's original pick, now held by Las Vegas.",
 205: "Jacksonville traded its 2027 sixth to the NY Giants for G Daniel Faalele (Aug 2026).",
 207: "Minnesota traded its 2027 sixth and a 2026 seventh to New England for a 2026 sixth (2026 draft); New England traded a 2027 sixth (Vikings pick) to Minnesota for G Walter Rouse and a 2027 seventh (Aug 2026). Tankathon lists this slot with New England.",
 212: "San Francisco traded its 2027 sixth to Kansas City for WR Skyy Moore and a 2027 seventh (Aug 2025).",
 222: "Miami traded its 2027 seventh to Pittsburgh with CB Jalen Ramsey and TE Jonnu Smith for S Minkah Fitzpatrick and a 2027 fifth (Jul 2025).",
 223: "LA Chargers traded a conditional 2027 seventh to Houston for T Austin Deculus (Aug 2025); Houston traded a 2027 seventh (Chargers pick if transferred, else Houston's) to Detroit for RB David Montgomery (Mar 2026). Tankathon lists this slot as the Chargers' original pick, now held by Detroit.",
 225: "New Orleans traded its 2027 seventh and a 2026 fourth to Denver for WR Devaughn Vele (Aug 2025).",
 227: "Philadelphia traded its 2027 seventh and a 2026 fifth to Minnesota for QB Sam Howell (Aug 2025); Minnesota traded a 2027 seventh (Eagles pick) to New England for G Walter Rouse (Aug 2026). Tankathon lists this slot as Philadelphia's original pick, now held by New England.",
 228: "Tankathon lists this slot as the NY Jets' original pick, now held by Carolina. Carolina acquired a 2027 seventh from Philadelphia for QB Andy Dalton (Mar 2026), and Philadelphia had acquired a 2027 seventh from the Jets with CB Michael Carter II (Oct 2025), which appears to be the path, but no checked source states the full chain explicitly.",
 233: "Las Vegas traded its 2027 seventh and a 2026 fourth to Buffalo for a 2026 fourth (Apr 2026).",
 234: "Houston traded its 2027 seventh to Cleveland with T Cam Robinson for a 2027 sixth (Sep 2025).",
 235: "Dallas traded its 2027 seventh and a 2026 first to Philadelphia for a 2026 first and two 2026 fourths (2026 draft trade).",
 238: "LA Rams traded their 2027 seventh and CB Tre'Davious White to Baltimore (Nov 2024); Baltimore traded a 2027 seventh (Rams pick) and OLB Odafe Oweh to the LA Chargers (Oct 2025).",
 239: "New England traded its 2027 seventh to Houston for LB Marte Mapu and a 2027 sixth (Apr 2026); Houston traded a 2027 seventh to Dallas for OT Nate Thomas (Aug 30, 2026). Tankathon still lists this slot with Houston.",
 241: "NY Giants traded a conditional 2027 seventh and TE Darren Waller to Miami for a 2026 sixth (Jul 2025).",
 245: "Kansas City traded its 2027 seventh to San Francisco with WR Skyy Moore for a 2027 sixth (Aug 2025).",
 252: "Buffalo traded its 2027 seventh to Indianapolis with C Sedrick Van Pran-Granger for a 2027 sixth (Aug 2026); Indianapolis sent a 2027 seventh (Bills pick) to Kansas City with WR Josh Downs for a 2027 fourth and fifth (Nov 2026).",
 253: "San Francisco traded its 2027 seventh to Houston for G Jarrett Patterson (Aug 2026); Houston traded a 2027 seventh (49ers pick) to Arizona with a 2027 second for WR Marvin Harrison Jr. (Oct 2026).",
}

# ---- assemble picks ----
out_picks = []
comp_mismatch = []
for p in picks:
    rd, ov = p['round'], p['projected_overall']
    is_comp = p['comp']
    rec = {
        'round': rd,
        'projected_overall': ov,
        'pick_in_round': p['pick_in_round'],
        'current_owner': team(p['owner']),
        'original_owner': team(p['orig']) if not is_comp else None,
        'is_traded': (p['owner'] != p['orig']) and not is_comp,
        'is_compensatory': is_comp,
        'compensatory_status': 'projected (OverTheCap projection via Tankathon; not yet awarded by the NFL)' if is_comp else '',
        'compensatory_type': '',
        'compensatory_departure': '',
        'trade_note': NOTES.get(ov, '') if (p['owner'] != p['orig'] and not is_comp) else '',
    }
    if is_comp:
        rec['original_owner'] = team(p['owner'])  # awarded to this team; not an owned original slot
    out_picks.append(rec)

# attach OTC departure info by round order
for rd in range(3, 8):
    tk = [r for r in out_picks if r['round'] == rd and r['is_compensatory']]
    ot = otc_by_round.get(rd, [])
    if [r['current_owner']['abbr'] for r in tk] != [o['team'] for o in ot]:
        comp_mismatch.append({'round': rd, 'tankathon': [r['current_owner']['abbr'] for r in tk], 'otc': [o['team'] for o in ot]})
    for r, o in zip(tk, ot):
        if r['current_owner']['abbr'] == o['team']:
            r['compensatory_departure'] = o['player']
    if rd == 3:
        for r in tk:
            if r['current_owner']['abbr'] == 'SEA' and r['compensatory_departure'] == 'Nolan Teasley':
                r['compensatory_type'] = 'Resolution JC-2A (minority coach/executive hire: assistant GM Nolan Teasley hired as Vikings GM)'
        for r in tk:
            if not r['compensatory_type']:
                r['compensatory_type'] = 'Standard compensatory (free agency formula)' if r['compensatory_departure'] else 'Projected compensatory; team matches OTC but departure not matched'
    else:
        for r in tk:
            r['compensatory_type'] = 'Standard compensatory (free agency formula)' if r['compensatory_departure'] else 'Projected compensatory'
# SEA JC-2A: OTC lists SEA round 3 once (Teasley). Mark the SEA third-round comps explicitly.
sea3 = [r for r in out_picks if r['round'] == 3 and r['is_compensatory'] and r['current_owner']['abbr'] == 'SEA']
if len(sea3) == 2:
    for r in sea3:
        r['compensatory_departure'] = 'Nolan Teasley (Resolution JC-2A), per OTC; Tankathon lists two Seattle third-round compensatory picks while OTC lists one'
        r['compensatory_type'] = 'Projected compensatory; Seattle Resolution JC-2A third-rounder per OTC and Field Gulls, second Seattle slot not matched to an OTC award'

# ---- value charts ----
jj = {}
s = BeautifulSoup(open(f'{P}/dt_tradechart.html', encoding='utf-8', errors='replace').read(), 'lxml')
tb = s.find_all('table')[0]
for tr in tb.find_all('tr'):
    cells = [c.get_text('', strip=True).replace(' ', '') for c in tr.find_all(['td', 'th'])]
    for c_i in range(0, len(cells) - 1, 2):
        m = re.match(r'^(\d+)[A-Z]*$', cells[c_i])
        if m and re.match(r'^\d+(\.\d+)?$', cells[c_i+1] or ''):
            jj[int(m.group(1))] = float(cells[c_i+1])
rh = {}
s = BeautifulSoup(open(f'{P}/rh_c89b2d.html', encoding='utf-8', errors='replace').read(), 'lxml')
tb = s.find_all('table')[1]
for tr in tb.find_all('tr'):
    cells = [c.get_text('', strip=True).replace(' ', '') for c in tr.find_all(['td', 'th'])]
    for c_i in range(0, len(cells) - 1, 2):
        m = re.match(r'^(\d+)', cells[c_i])
        if m and re.match(r'^\d+(\.\d+)?$', cells[c_i+1] or ''):
            rh[int(m.group(1))] = float(cells[c_i+1])
if 257 not in jj and 256 in jj:
    jj[257] = jj[256]  # Drafttek's JJ table ends at 256; late 7th-round picks are all valued at 1
missing_jj = [p['projected_overall'] for p in out_picks if p['projected_overall'] not in jj]
missing_rh = [p['projected_overall'] for p in out_picks if p['projected_overall'] not in rh]
print('chart sizes', len(jj), len(rh), 'missing', missing_jj, missing_rh)
print('JJ 1,2,16,32,33,100,257:', [jj.get(x) for x in (1,2,16,32,33,100,257)])
print('RH 1,2,16,32,33,100,257:', [rh.get(x) for x in (1,2,16,32,33,100,257)])

for r in out_picks:
    r['jimmy_johnson_value'] = jj.get(r['projected_overall'])
    r['rich_hill_value'] = rh.get(r['projected_overall'])

# ---- by_team ----
by_team = {}
for abbr, name in TEAMS.items():
    held = [r for r in out_picks if r['current_owner']['abbr'] == abbr]
    orig = [r for r in out_picks if not r['is_compensatory'] and r['original_owner']['abbr'] == abbr]
    rounds = {str(k): [] for k in range(1, 8)}
    for r in held:
        tag = f"{r['projected_overall']}"
        if r['is_compensatory']: tag += ' (comp, projected)'
        elif r['is_traded']: tag += f" (from {r['original_owner']['abbr']})"
        rounds[str(r['round'])].append(tag)
    lost = [f"R{r['round']} #{r['projected_overall']} to {r['current_owner']['abbr']}" for r in orig if r['current_owner']['abbr'] != abbr]
    gained = [f"R{r['round']} #{r['projected_overall']} from {r['original_owner']['abbr']}" for r in held if r['is_traded']]
    d12_held = [r for r in held if r['round'] <= 3]
    own_d12 = [r for r in orig if r['round'] <= 3]
    notes = []
    extra_d12 = [r for r in d12_held if r['is_traded'] or r['is_compensatory']]
    if extra_d12:
        notes.append('Extra Day 1-2 picks: ' + ', '.join(f"R{r['round']} #{r['projected_overall']}" + (' comp' if r['is_compensatory'] else f" from {r['original_owner']['abbr']}") for r in extra_d12))
    missing = [r for r in own_d12 if r['current_owner']['abbr'] != abbr]
    if missing:
        notes.append('Own Day 1-2 picks traded away: ' + ', '.join(f"R{r['round']} #{r['projected_overall']} to {r['current_owner']['abbr']}" for r in missing))
    if not any(r['round'] == 1 for r in held):
        notes.append('No Round 1 pick')
    by_team[abbr] = {
        'team': name, 'abbr': abbr,
        'total_picks': len(held),
        'compensatory_picks_projected': sum(1 for r in held if r['is_compensatory']),
        'picks_acquired_by_trade': len(gained),
        'own_picks_traded_away': len(lost),
        'picks_by_round': {k: len(v) for k, v in rounds.items()},
        'picks_by_round_detail': rounds,
        'acquired': gained,
        'traded_away': lost,
        'day_1_2_notes': notes,
        'rich_hill_total': round(sum(r['rich_hill_value'] for r in held), 1),
        'jimmy_johnson_total': round(sum(r['jimmy_johnson_value'] for r in held), 1),
    }
ranked = sorted(by_team.values(), key=lambda x: -x['rich_hill_total'])
for i, t in enumerate(ranked, 1): t['capital_rank_rich_hill'] = i
ranked_jj = sorted(by_team.values(), key=lambda x: -x['jimmy_johnson_total'])
for i, t in enumerate(ranked_jj, 1): t['capital_rank_jimmy_johnson'] = i

meta = {
 'title': '2027 NFL Draft 7-round pick inventory (projected order and ownership)',
 'last_updated': '2026-12-19',
 'as_of': 'Saturday, Dec 19, 2026 (CT)',
 'status': 'Projected. The 2026 regular season is still in progress, so slots move with results. Compensatory picks are OverTheCap projections and are not official until the NFL awards them.',
 'total_picks': len(out_picks),
 'standard_picks': sum(1 for r in out_picks if not r['is_compensatory']),
 'projected_compensatory_picks': sum(1 for r in out_picks if r['is_compensatory']),
 'traded_picks': sum(1 for r in out_picks if r['is_traded']),
 'sources': [
  {'outlet': 'Tankathon', 'url': 'https://www.tankathon.com/nfl/full-draft', 'fetched': '2026-12-19', 'used_for': 'Full 7-round projected order, current and original owner of every pick, compensatory markers (Tankathon cites OverTheCap for comps)'},
  {'outlet': 'Tankathon', 'url': 'https://www.tankathon.com/nfl/power-rankings', 'fetched': '2026-12-19', 'used_for': 'Cross-check of each team\'s current pick list'},
  {'outlet': 'Tankathon team pages', 'url': 'https://www.tankathon.com/nfl/cowboys', 'fetched': '2026-12-19', 'used_for': 'Cross-check of per-team pick lists, round and pick in round'},
  {'outlet': 'Wikipedia, 2027 NFL draft', 'url': 'https://en.wikipedia.org/wiki/2027_NFL_draft', 'fetched': '2026-12-19', 'used_for': 'Trade descriptions for traded picks, Resolution JC-2A explanation'},
  {'outlet': 'Pro Sports Transactions', 'url': 'https://www.prosportstransactions.com/football/Search/Search.php', 'fetched': '2026-12-19', 'used_for': 'Trade dates, conditions, and pick chains (search results plus Future Draft Pick Status team pages)'},
  {'outlet': 'OverTheCap compensatory picks', 'url': 'https://overthecap.com/compensatory-picks', 'fetched': '2026-12-19', 'used_for': 'Projected 2027 compensatory picks by team and round, with compensated departure'},
  {'outlet': 'Drafttek', 'url': 'https://www.drafttek.com/NFL-Trade-Value-Chart.asp', 'fetched': '2026-12-19', 'used_for': 'Jimmy Johnson chart values by pick number (page notes values use the classic Jimmy Johnson chart; order on that page dated Dec 15), traded pick details cross-check, Cowboys team page'},
  {'outlet': 'Drafttek Rich Hill model', 'url': 'https://www.drafttek.com/2022-NFL-Draft-Team-Pages/NFL-Trade-Value-Chart-Rich-Hill.asp', 'fetched': '2026-12-19', 'used_for': 'Rich Hill chart values by pick number'},
  {'outlet': 'Deepfield Sports', 'url': 'https://deepfieldsports.com/team/dal/draft', 'fetched': '2026-12-19', 'used_for': 'Cross-check of non-compensatory pick ownership for all 32 teams'},
  {'outlet': 'DallasCowboys.com', 'url': 'https://www.dallascowboys.com/news/cowboys-agree-to-terms-on-trade-sending-ot-nate-thomas-to-texans', 'date': '2026-08-30', 'used_for': 'Cowboys acquired a 2027 seventh from Houston for OT Nate Thomas'},
 ],
 'corrections_to_tankathon': corrections,
 'compensatory_cross_check': {
   'otc_projected_awarded_count': len(otc),
   'otc_note': 'OTC lists 33 projected compensatory picks above its "Over 32-pick limit" line, including Seattle round 3 for Nolan Teasley, a Resolution JC-2A pick that is awarded separately from the 32 standard compensatory picks.',
   'otc_not_awarded_over_limit': [' '.join(not_awarded[i:i+3]) for i in range(0, len(not_awarded), 3)],
   'tankathon_vs_otc_round_mismatches': comp_mismatch,
 },
 'pending_conditionals': [
   'Jaguars traded a conditional pick to the Saints for DT Davon Godchaux (Nov 9, 2026): a 2027 sixth if Jacksonville acquires one before the draft, otherwise a 2028 sixth (Cardinals pick). Not reflected as a 2027 ownership change.',
   "Dallas' 2027 sixth sent to Pittsburgh for CB Joey Porter Jr. was reported as conditional; Tankathon, Drafttek, and Deepfield all list it with Pittsburgh.",
 ],
 'value_charts': {
   'jimmy_johnson': 'Classic Jimmy Johnson chart values by overall pick number, from Drafttek. The Drafttek table ends at pick 256, so pick 257 is assigned the pick 256 value (1).',
   'rich_hill': 'Rich Hill chart values by overall pick number, from Drafttek Rich Hill model.',
   'note': 'Totals use projected overall slots as of Dec 19, 2026 and include projected compensatory picks.',
 },
 'field_notes': {
   'pick_in_round': 'Position within the round as numbered by Tankathon, counting compensatory picks at the end of rounds 3-7.',
   'original_owner': 'Team the pick originally belonged to. For compensatory picks this is the team awarded the pick.',
   'is_traded': 'True when the current owner differs from the original owner.',
 },
}
result = dict(meta)
result['picks'] = out_picks
result['by_team'] = by_team
txt = json.dumps(result, indent=2, ensure_ascii=False)
assert '\u2014' not in txt and '\u2013' not in txt
open(f'{OUT}/draft_picks_2027.json', 'w').write(txt)

with open(f'{OUT}/draft_picks_2027.csv', 'w', newline='') as f:
    w = csv.writer(f)
    w.writerow(['round','projected_overall','pick_in_round','current_owner_abbr','current_owner','original_owner_abbr','original_owner','is_traded','is_compensatory','compensatory_status','compensatory_type','compensatory_departure','trade_note','jimmy_johnson_value','rich_hill_value'])
    for r in out_picks:
        w.writerow([r['round'], r['projected_overall'], r['pick_in_round'], r['current_owner']['abbr'], r['current_owner']['name'],
                    r['original_owner']['abbr'], r['original_owner']['name'], r['is_traded'], r['is_compensatory'], r['compensatory_status'],
                    r['compensatory_type'], r['compensatory_departure'], r['trade_note'], r['jimmy_johnson_value'], r['rich_hill_value']])

print('total', len(out_picks), 'comps', meta['projected_compensatory_picks'], 'traded', meta['traded_picks'])
print('comp mismatch', json.dumps(comp_mismatch))
print('otc awarded', len(otc))
noNote = [r['projected_overall'] for r in out_picks if r['is_traded'] and not r['trade_note']]
print('traded without note', noNote)
for t in ranked:
    print(t['capital_rank_rich_hill'], t['abbr'], t['total_picks'], 'RH', t['rich_hill_total'], 'JJ', t['jimmy_johnson_total'], t['capital_rank_jimmy_johnson'])
