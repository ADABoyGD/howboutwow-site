#!/usr/bin/env python3
import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
"""Expand data/team_needs_2027.json with weighted_needs (top 5-6 per team) and write CSV.
Preserves existing fields (top_3_needs, by_position, source_needs, offseason_moves_log)."""
import json, csv

N = _DC_ROOT+'/raw/needs'
OUT = _DC_ROOT+'/data/team_needs_2027.json'
CSV = _DC_ROOT+'/data/team_needs_2027.csv'

d = json.load(open(_DC_ROOT+'/backup_team_needs_pre_weighted/team_needs_2027.json'))
POS = d['position_codes']

MAP = {'QB':'QB','RB':'RB','WR':'WR','WRS':'WR','TE':'TE','OT':'OT','OG':'IOL','OC':'IOL','IOL':'IOL',
       'EDGE':'EDGE','OLB':'EDGE','Edge':'EDGE','DT':'DT','DL':'DT','NT':'DT','DL3T':'DT','DL5T':'DT',
       'ILB':'LB','LB':'LB','CB':'CB','CBN':'CB','SFTY':'S','S':'S',
       'Quarterback':'QB','Running Back':'RB','Wide Receiver':'WR','Tight End':'TE','Offensive Tackle':'OT',
       'Interior Offensive Line':'IOL','Defensive Tackle':'DT','Linebacker':'LB','Cornerback':'CB','Safety':'S'}

def mp(x):
    x = x.strip()
    if x not in MAP: raise ValueError(x)
    return MAP[x]

# NFL.com Reuter top 5 (re-parsed from saved page text, includes all 32 teams)
nfl = json.load(open(_DC_ROOT+'/raw/picks/nflcom_top5_blurbs.json'))
pfm = {x['team']: x['needs'] for x in json.load(open(f'{N}/pfm_needs.json'))}
mddb = json.load(open(f'{N}/mddb_needs.json'))
dt = json.load(open(f'{N}/drafttek_needs.json'))
DT_KEY = {'ARI':'Cardinals','ATL':'Falcons','BAL':'Ravens','BUF':'Bills','CAR':'Panthers','CHI':'Bears','CIN':'Bengals',
 'CLE':'Browns','DAL':'Cowboys','DEN':'Broncos','DET':'Lions','GB':'Packers','HOU':'Texans','IND':'Colts','JAX':'Jaguars',
 'KC':'Chiefs','LV':'Raiders','LAC':'Chargers','LAR':'Rams','MIA':'Dolphins','MIN':'Vikings','NE':'Patriots','NO':'Saints',
 'NYG':'Giants','NYJ':'Jets','PHI':'Eagles','PIT':'Steelers','SF':'Niners','SEA':'Seahawks','TB':'Buccaneers','TEN':'Titans','WAS':'Washington'}

DT_TIER_PTS = {'High starter need': 3, 'Medium starter need': 2, 'High mid-round fill': 1, 'Depth fill': 0.5, 'Late-round fill': 0.25, 'Minimal need': 0}
MAXES = {'nflcom': 5, 'pfm': 3, 'mddb': 4, 'drafttek': 3}
W_SRC = {'nflcom': 0.30, 'pfm': 0.20, 'mddb': 0.20, 'drafttek': 0.30}

def ordinal(n): return f"{n}{'st' if n==1 else 'nd' if n==2 else 'rd' if n==3 else 'th'}"

summary = []
for t in d['teams']:
    name, abbr = t['team'], t['abbr']
    nfl5 = [mp(x) for x in nfl[name]['needs']]
    assert len(nfl5) == 5, (name, nfl5)
    pfm3 = [(mp(x['pos']), x['priority']) for x in pfm[name]]
    md = [mp(x) for x in mddb[name]]
    tiers = dt[DT_KEY[abbr]]['tiers']
    # store full source lists (keep existing source_needs keys unchanged)
    t['source_needs_full'] = {
        'nflcom_reuter_top5': nfl5,
        'pfm_top3': [{'position': p, 'priority': pr} for p, pr in pfm3],
        'mddb_must_address': md,
        'drafttek_tiers': tiers,
    }
    pts = {p: {'nflcom': 0, 'pfm': 0, 'mddb': 0, 'drafttek': 0} for p in POS}
    detail = {p: [] for p in POS}
    roles = {p: [] for p in POS}
    for i, p in enumerate(nfl5, 1):
        pts[p]['nflcom'] = max(pts[p]['nflcom'], 6 - i)
        detail[p].append(f"NFL.com #{i}")
    for i, (p, pr) in enumerate(pfm3, 1):
        pts[p]['pfm'] = max(pts[p]['pfm'], 4 - i)
        detail[p].append(f"PFM #{i} ({pr})")
    for i, p in enumerate(md, 1):
        pts[p]['mddb'] = max(pts[p]['mddb'], 5 - i)
        detail[p].append(f"MDDB #{i}")
    for tier, lst in tiers.items():
        for raw in lst:
            p = mp(raw)
            v = DT_TIER_PTS[tier]
            if v > pts[p]['drafttek']:
                pts[p]['drafttek'] = v
            if v > 0:
                roles[p].append(raw)
                detail[p].append(f"Drafttek {raw}: {tier}")
    rows = []
    for p in POS:
        norm = sum(W_SRC[s] * pts[p][s] / MAXES[s] for s in W_SRC)
        listed = sum(1 for s in W_SRC if pts[p][s] > 0)
        if listed == 0: continue
        rows.append((p, norm, listed))
    rows.sort(key=lambda x: (-x[1], -x[2], POS.index(x[0])))
    rows = rows[:6]
    if len(rows) == 6 and rows[5][1] < 0.08:
        rows = rows[:5]
    # keep every consensus top 3 need inside the weighted list (replace the lowest non-top-3 entry if needed)
    cons = [x['position'] for x in t['top_3_needs']]
    allrows = []
    for p in POS:
        norm = sum(W_SRC[s] * pts[p][s] / MAXES[s] for s in W_SRC)
        listed = sum(1 for s in W_SRC if pts[p][s] > 0)
        if listed == 0 and p not in cons: continue
        allrows.append((p, norm, listed))
    allrows.sort(key=lambda x: (-x[1], -x[2], POS.index(x[0])))
    chosen = [x[0] for x in rows]
    for c in cons:
        if c not in chosen:
            for k in range(len(rows) - 1, -1, -1):
                if rows[k][0] not in cons:
                    rows[k] = [x for x in allrows if x[0] == c][0]
                    break
            chosen = [x[0] for x in rows]
    rows.sort(key=lambda x: (-x[1], -x[2], POS.index(x[0])))
    top = rows[0][1]
    wn = []
    for i, (p, norm, listed) in enumerate(rows, 1):
        w = round(100 * norm / top)
        tier = 'Critical' if w >= 80 else 'High' if w >= 60 else 'Moderate' if w >= 40 else 'Depth'
        labels = sorted(set(roles[p]), key=roles[p].index)
        role = ''
        specific = [x for x in labels if x not in ('WR','CB','OT','EDGE','RB','TE','QB','OG','S')]
        if labels:
            role = 'Drafttek role labels: ' + ', '.join(labels)
        wn.append({'rank': i, 'position': p, 'weight': w, 'raw_score': round(norm, 4), 'tier': tier,
                   'sources_listing': listed, 'role_note': role, 'source_detail': '; '.join(detail[p])})
    t['weighted_needs'] = wn
    summary.append((abbr, [(x['position'], x['weight'], x['tier']) for x in wn], [x['position'] for x in t['top_3_needs']]))

d['weighted_needs_method'] = [
 "weighted_needs lists each team's top 5 to 6 needs, ranked by a 0-100 weight for simulator AI. Existing top_3_needs, by_position, source_needs, and offseason_moves_log are unchanged.",
 "Sources: NFL.com Chad Reuter top five needs (Dec 15, 2026; full top five re-parsed for all 32 teams), Pro Football Mania top three with priority labels (Dec 11, 2026), NFL Mock Draft Database must-address list (Dec 19, 2026, up to four positions), Drafttek tiered team needs (Dec 19, 2026).",
 "Points per source: NFL.com 5 for #1 down to 1 for #5; PFM 3 for #1 down to 1 for #3; MDDB 4 for #1 down to 1 for #4; Drafttek 3 for High starter need, 2 for Medium starter need, 1 for High mid-round fill, 0.5 for Depth fill, 0.25 for Late-round fill. When Drafttek splits a position into roles (for example CB and CBN), the highest tier counts.",
 "Each source is normalized to its maximum, then combined: NFL.com 30%, Drafttek 30%, PFM 20%, MDDB 20%. The team's top position is scaled to 100 and the others are scaled in proportion.",
 "Tier by weight: Critical 80-100, High 60-79, Moderate 40-59, Depth below 40. A sixth need is dropped if its combined score is under 0.08.",
 "Every position in the existing consensus top_3_needs is kept inside weighted_needs, replacing the lowest non-top-3 entry if the deeper scoring left it out (this happened only for LA Rams QB).",
 "role_note lists Drafttek role labels when Drafttek lists the position (for example CBN nickel corner, NT nose tackle, OC center, OG guard, WRS slot receiver, DL3T or DL5T defensive line technique). NFL.com context blurbs are stored in source_needs_full only where the page provided them.",
 "source_needs_full stores each source's full list used for weighted_needs.",
]
d['offseason_moves_log_schema'] = {
 'description': 'One entry per free agency or offseason move that changes a team need. Each team has its own offseason_moves_log list (currently empty, pre-free agency).',
 'fields': {
   'date': 'YYYY-MM-DD of the move',
   'move_type': 'signing | re-signing | trade_in | trade_out | release | cut | retirement | franchise_tag | transition_tag | draft_pick | injury',
   'player': 'Player name',
   'position': 'Standard code: QB, RB, WR, TE, OT, IOL, EDGE, DT, LB, CB, S',
   'from_team': 'Previous team abbr, if applicable',
   'to_team': 'New team abbr, if applicable',
   'impact_on_need_weight': {'position': 'Position code affected', 'weight_change': 'Signed integer change to that position weight (negative lowers the need)', 'note': 'Short explanation'},
   'source_url': 'Public source for the move',
 },
 'example': {'date': '2027-03-15', 'move_type': 'signing', 'player': 'Example Player', 'position': 'CB', 'from_team': 'XXX', 'to_team': 'DAL',
             'impact_on_need_weight': {'position': 'CB', 'weight_change': -20, 'note': 'Signed starting-caliber CB in free agency'}, 'source_url': ''},
}
d['weighted_needs_last_updated'] = '2026-12-19'

txt = json.dumps(d, indent=2, ensure_ascii=False)
assert '\u2014' not in txt and '\u2013' not in txt
open(OUT, 'w').write(txt)

with open(CSV, 'w', newline='') as f:
    w = csv.writer(f)
    w.writerow(['team','abbr','current_pick','need_rank','position','weight','tier','sources_listing','role_note','source_detail','in_consensus_top_3'])
    for t in d['teams']:
        top3 = [x['position'] for x in t['top_3_needs']]
        for x in t['weighted_needs']:
            w.writerow([t['team'], t['abbr'], '' if t['current_pick'] is None else t['current_pick'], x['rank'], x['position'], x['weight'], x['tier'], x['sources_listing'], x['role_note'], x['source_detail'], x['position'] in top3])

for s in summary:
    print(s[0], s[1], '| top3:', s[2])
