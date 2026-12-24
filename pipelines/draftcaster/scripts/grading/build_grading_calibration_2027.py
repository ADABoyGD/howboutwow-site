#!/usr/bin/env python3
import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '../..'))
"""Build data/grading_calibration_2027.json and data/expected_slot_calibration_2027.csv (Dec 19, 2026)."""
import csv, json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from calib_lib import (calibrate, load_board, logistic_survival, N_MOCKS, TOTAL_PICKS, Z90, SQRT3_OVER_PI, TIERS)
from grading_engine import *

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
if not os.path.isdir(os.path.join(ROOT, 'data')):
    ROOT = _DC_ROOT
D = os.path.join(ROOT, 'data')
C = load_board(os.path.join(D, 'consensus_board_2027.json'))
PICKS = json.load(open(os.path.join(D, 'draft_picks_2027.json')))
NEEDS = json.load(open(os.path.join(D, 'team_needs_2027.json')))
rows, tier_curve, info = calibrate(C)
assert len(rows) == 300
PV = positional_value_table()
G = Grader(rows, PICKS, NEEDS, PV)
SAMPLE_PICKS = [16, 22, 32, 50, 100]

def r2(x, n=2):
    return None if x is None else round(x, n)

def avail(r, k):
    return logistic_survival(k, r['curve_mu'], r['curve_scale'])

def range_label(r):
    hi = r['realistic_range_high']
    if r['realistic_range_low'] > TOTAL_PICKS:
        return 'Likely undrafted'
    if hi > TOTAL_PICKS:
        return f"Picks {r['realistic_range_low']} to {TOTAL_PICKS}, or undrafted"
    return f"Picks {r['realistic_range_low']} to {hi}"

prospects = []
for r in sorted(rows, key=lambda x: x['consensus_rank']):
    prospects.append({
        'consensus_rank': r['consensus_rank'],
        'name': r['name'],
        'position': r['position'],
        'position_rank': r['position_rank'],
        'school': r['school'],
        'projected_range': r['projected_range'],
        'avg_big_board': r['avg_big_board'],
        'big_boards_counted': r['big_boards_counted'],
        'avg_mock': r['avg_mock'],
        'mocks_counted': r['mocks_counted'],
        'adjusted_avg_mock': r2(r['adjusted_avg_mock']),
        'expected_draft_slot': r2(r['expected_draft_slot'], 1),
        'expected_slot_inputs': {
            'board_anchor_consensus_rank': r['board_anchor'],
            'mock_anchor_adjusted_avg_mock': r2(r['mock_anchor']),
            'mock_weight': r2(r['mock_weight'], 3),
            'board_weight': r2(1 - r['mock_weight'], 3),
        },
        'board_std_dev': r2(r['board_std_dev']),
        'board_std_dev_basis': r['board_std_dev_basis'],
        'board_rank_min': r['board_rank_min'],
        'board_rank_max': r['board_rank_max'],
        'board_ranks_raw': r['board_ranks_raw'],
        'consensus_equiv_sd': r2(r['consensus_equiv_sd']),
        'consensus_equiv_sd_basis': r['consensus_equiv_sd_basis'],
        'board_spread_sd_shrunk': r2(r['board_spread_sd_shrunk']),
        'mock_sd': r2(r['mock_sd']),
        'slot_sd': r2(r['slot_sd']),
        'slot_sd_basis': r['slot_sd_basis'],
        'realistic_range_low': r['realistic_range_low'],
        'realistic_range_high': r['realistic_range_high'],
        'realistic_range_label': range_label(r),
        'availability_curve_params': {
            'model': 'logistic',
            'mu': r2(r['curve_mu'], 2),
            'scale': r2(r['curve_scale'], 3),
            'continuity_correction': 0.5,
            'formula': 'P(available at pick k) = 1 / (1 + exp((k - 0.5 - mu) / scale))',
        },
        'prob_drafted_in_257_picks': r2(r['prob_drafted_top257'], 3),
        'sample_availability': {f'pick_{k}': r2(avail(r, k), 3) for k in SAMPLE_PICKS},
        'spread_index': r2(r['spread_index']),
        'consensus_agreement_tag': r['consensus_agreement_tag'],
        'rank_tier': r['tier'],
    })

# ---------- positional value notes ----------
NOTES = {
 'QB': "Quarterback is the most expensive position in football: 2026 top APY $63M (Patrick Mahomes) and a projected 2027 franchise tag of $50.3M. A starting QB on a rookie deal costs a fraction of that, which is why QBs jump the board on draft day. In our 19 Round 1 mocks, 64 of 190 top 10 picks were quarterbacks.",
 'EDGE': "Edge rushers are the second-highest paid position (Will Anderson Jr., $50M APY in 2026). A premium pass rusher on a cheap rookie deal is one of the biggest surplus plays in the draft, so elite edges rarely leave the top half of Round 1.",
 'WR': "Top receivers now earn $42.15M APY (Jaxon Smith-Njigba, 2026), and the projected 2027 WR franchise tag is $30.9M, second only to QB. Rookie-deal receivers who produce early deliver huge surplus, which keeps WR talent flowing in Round 1.",
 'DT': "Interior defensive linemen who can rush the passer have surged: Jalen Carter reset the market at $38M APY in 2026, and the 2027 projected DT tag is $29.5M. Front offices pay for interior disruption, but pure run-stuffing tackles are valued lower.",
 'OT': "Blindside protection drives tackle value. The top left tackle deal is $30.1M APY (Laremy Tunsil, 2026), and the OL franchise tag is projected at $30.1M for 2027. Tackles were 78 of the 599 Round 1 mock appearances in our data, a Round 1 staple.",
 'IOL': "Guards and centers are paid well at the top (Tyler Linderbaum $27M, Peter Skoronski $25M APY) and share the OL franchise tag, but the drop-off to replacement level is smaller than at tackle, so interior linemen usually come off the board after the premium spots.",
 'CB': "Cornerback pay jumped in 2026 (Christian Gonzalez, $33.75M APY), and teams need two or three cover corners, so demand stays high through Day 2. The projected 2027 CB tag is $23.1M.",
 'S': "Safety is valued in the middle of the market (Derwin James, $25.2M APY; projected 2027 tag $22.1M). Good safeties can be found on Day 2, so teams rarely spend top 10 capital there.",
 'LB': "Off-ball linebacker pay tops out around $21M APY (Fred Warner). The OverTheCap LB franchise tag ($29.9M projected for 2027) lumps in 3-4 outside linebackers who rush the passer, so it overstates off-ball value; we use the top APY instead. Linebackers are often Day 2 picks.",
 'RB': "Running back is the classic low-surplus position: top APY $22.5M (Jahmyr Gibbs, 2026) and the lowest projected non-specialist tag ($15.0M for 2027), with short careers and deep free agent supply. Elite backs still go in Round 1 when the value matches, and our grading does not punish them for that.",
 'TE': "Tight end has the lowest top-of-market APY among non-specialists ($19.1M, George Kittle) and a projected 2027 tag of $17.35M. Elite tight ends can justify Round 1 picks, but most value comes on Day 2.",
}
PV_ORDER = sorted(POSITIONS, key=lambda p: -PV[p]['positional_value_weight'])
pv_table = []
for i, pos in enumerate(PV_ORDER, 1):
    e = dict(PV[pos]); e['position'] = pos; e['positional_value_rank'] = i
    e['on_screen_note'] = NOTES[pos]
    if pos in ('OT', 'IOL'):
        e['tag_note'] = 'OverTheCap lists one OL franchise tag covering tackles, guards, and centers.'
    if pos == 'EDGE':
        e['tag_note'] = 'OverTheCap DE tag used for EDGE.'
    if pos == 'LB':
        e['tag_note'] = 'LB tag excluded from the composite because it includes 3-4 outside linebackers; weight uses top off-ball APY ratio only.'
    pv_table.append(e)

# ---------- round weights ----------
counts = {}
for p in PICKS['picks']:
    counts[p['round']] = counts.get(p['round'], 0) + 1
rh_round = {}
for p in PICKS['picks']:
    rh_round[p['round']] = rh_round.get(p['round'], 0) + p['rich_hill_value']
rh_tot = sum(rh_round.values())
round_weights = []
for rd in range(1, 8):
    round_weights.append({
        'round': rd, 'picks_in_round': counts[rd],
        'round_share_of_class_weight_pct': ROUND_SHARE[rd],
        'per_pick_weight': round(ROUND_SHARE[rd] / counts[rd], 4),
        'per_pick_weight_share_pct': round(ROUND_SHARE[rd] / counts[rd], 3),
        'rich_hill_round_share_pct_for_reference': round(100 * rh_round[rd] / rh_tot, 2),
    })

# ---------- test scenarios ----------
def P(o, n, **k):
    d = {'overall': o, 'player': n}; d.update(k); return d

SCENARIOS = [
 ('DAL_A', 'DAL', 'Cowboys balanced needs class', [P(16, 'Kelley Jones'), P(43, 'Will Heldt'), P(121, 'Ben Roberts'), P(239, 'Trell Harris')],
  'Takes CB, EDGE, LB (three of the top needs) and a late WR.'),
 ('DAL_B', 'DAL', 'Cowboys best-player-available class ignoring needs', [P(16, 'Zereoue Williams'), P(43, 'Ryan Coleman-Williams'), P(121, 'Drew Azzopardi'), P(239, 'Trell Harris')],
  'Follows expected-slot order: two offensive tackles, a position outside the Cowboys weighted needs.'),
 ('DAL_C', 'DAL', 'Cowboys ordinary class (C+ baseline)', [P(16, 'Kelley Jones'), P(43, 'Ryan Coleman-Williams'), P(121, 'Drew Azzopardi'), P(239, 'Trell Harris')],
  'Good CB at 16 and WR at 43, then a non-need OT at 121 and a WR at 239.'),
 ('DAL_D', 'DAL', 'Anti-gaming: Cowboys ordinary class with late non-need BPA steals', [P(16, 'Kelley Jones'), P(43, 'Ryan Coleman-Williams'), P(121, 'Luke Reynolds'), P(239, 'Kewan Lacy')],
  'Same first two picks, then fallen Round 2 talents at TE (121) and RB (239), neither a Cowboys need.'),
 ('DAL_E', 'DAL', 'Cowboys ordinary class with late fallen BPA at a need and a non-need', [P(16, 'Kelley Jones'), P(43, 'Ryan Coleman-Williams'), P(121, 'Clev Lubin'), P(239, 'Carter Smith')],
  'Fallen EDGE (need) at 121 and fallen OT (non-need) at 239.'),
 ('DAL_F', 'DAL', 'Cowboys steal class: LB1 slides to 16', [P(16, 'Chris Cole'), P(43, 'Will Heldt'), P(121, 'Ben Roberts'), P(239, 'Trell Harris')],
  'Chris Cole, expected slot about 13, still there at 16.'),
 ('DAL_G', 'DAL', 'Cowboys trade up from 16 to 10 for a CB', [P(10, 'Ellis Robinson IV', trade={'label': 'Trade up: DAL sends No. 16 and No. 43, receives No. 10', 'received_rich_hill': [G.rh[10]], 'sent_rich_hill': [G.rh[16], G.rh[43]]}), P(121, 'Ben Roberts'), P(239, 'Trell Harris')],
  'Overpay test: No. 16 (305) plus No. 43 (138) for No. 10 (369) on the Rich Hill chart.'),
 ('DAL_H', 'DAL', 'Cowboys trade down from 16 to 22 and add a Round 2 pick', [P(22, 'Kelley Jones'), P(43, 'Will Heldt'), P(53, 'Jaylen McClain'), P(121, 'Ben Roberts'), P(239, 'Trell Harris')],
  'Trade surplus booked once at class level: received No. 22 (253) and No. 53 (106) for No. 16 (305).'),
 ('PIT_A', 'PIT', 'Steelers balanced needs class', [P(22, 'Trinidad Chambliss'), P(53, 'Jaylen McClain'), P(78, 'DJ McKinney'), P(86, 'Bray Hubbard'), P(149, 'Conner Weigman'), P(191, 'Collin Dixon'), P(201, 'Adon Shuler'), P(222, 'Drew Bobo'), P(243, "Jay'Vion Cole")],
  'QB at 22, then S, CB, S, a second QB at 149, WR, S, IOL, CB.'),
 ('PIT_B', 'PIT', 'Steelers steal: QB1 slides to 22', [P(22, 'CJ Carr'), P(53, 'Jaylen McClain'), P(78, 'DJ McKinney'), P(86, 'Bray Hubbard'), P(149, 'Luke Talich'), P(191, 'Collin Dixon'), P(201, 'Adon Shuler'), P(222, 'Drew Bobo'), P(243, "Jay'Vion Cole")],
  'CJ Carr, expected slot about 6, falls to 22 where QB is the No. 1 need.'),
 ('PIT_C', 'PIT', 'Steelers reach: RB at 22 with QB need open', [P(22, 'Jadan Baugh'), P(53, 'Jaylen McClain'), P(78, 'DJ McKinney'), P(86, 'Bray Hubbard'), P(149, 'Luke Talich'), P(191, 'Collin Dixon'), P(201, 'Adon Shuler'), P(222, 'Drew Bobo'), P(243, "Jay'Vion Cole")],
  'Best RB in the class at 22, but RB is not a Steelers need and QB is.'),
 ('PIT_D', 'PIT', 'Steelers baseline class', [P(22, 'Trinidad Chambliss'), P(53, 'Jaylen McClain'), P(78, 'DJ McKinney'), P(86, 'Bray Hubbard'), P(149, 'Luke Talich'), P(191, 'Collin Dixon'), P(201, 'Adon Shuler'), P(222, 'Drew Bobo'), P(243, "Jay'Vion Cole")],
  'Same as PIT_A but with a third safety at 149 instead of a second QB.'),
 ('PIT_E', 'PIT', 'Anti-gaming: Steelers baseline with four late fallen BPA picks at non-need positions', [P(22, 'Trinidad Chambliss'), P(53, 'Jaylen McClain'), P(78, 'DJ McKinney'), P(86, 'Bray Hubbard'), P(149, 'Luke Talich'), P(191, 'Kewan Lacy'), P(201, 'Luke Reynolds'), P(222, "Trey'Dez Green"), P(243, 'Carter Smith')],
  'Replaces picks 191, 201, 222, 243 with Round 1-2 talents who fell (RB, TE, TE, OT), none a Steelers need.'),
 ('PIT_F', 'PIT', 'Steelers double-dip test: two QBs in Round 1-2 range', [P(22, 'Trinidad Chambliss'), P(53, 'Jayden Maiava'), P(78, 'DJ McKinney'), P(86, 'Bray Hubbard'), P(149, 'Luke Talich'), P(191, 'Collin Dixon'), P(201, 'Adon Shuler'), P(222, 'Drew Bobo'), P(243, "Jay'Vion Cole")],
  'Second QB at 53.'),
]
results = []
for sid, team, label, picks, desc in SCENARIOS:
    if sid == 'DAL_H':
        res = G.grade_class(team, picks)
        surplus = (G.rh[22] + G.rh[53]) - G.rh[16]
        capital = sum(G.rh[o] for o in (16, 43, 121, 239))
        adj = max(-CLASS_TRADE_CAP, min(CLASS_TRADE_CAP, CLASS_TRADE_CAP * math.tanh(surplus / capital)))
        res['trade_account'] = {'net_rich_hill_surplus': round(surplus, 1), 'adjustment': round(adj, 2),
                                'note': 'Class-level trade account for the trade down from 16 to 22 plus 53; capital = Rich Hill value of original DAL picks 16, 43, 121, 239.'}
        res['class_score'] = round(max(0, min(100, res['weighted_pick_average'] + res['needs_coverage']['adjustment'] + adj)), 2)
        res['class_grade'] = letter(res['class_score'])
    else:
        res = G.grade_class(team, picks)
    res['scenario_id'] = sid; res['label'] = label; res['description'] = desc
    results.append(res)
byid = {r['scenario_id']: r for r in results}

# unit checks
checks = []
def check(name, cond, detail):
    checks.append({'check': name, 'passed': bool(cond), 'detail': detail})

order_letter = ['F', 'D-', 'D', 'D+', 'C-', 'C', 'C+', 'B-', 'B', 'B+', 'A-', 'A', 'A+']
check('All 300 prospects calibrated', len(prospects) == 300 and all(p['expected_draft_slot'] is not None and p['slot_sd'] and p['availability_curve_params']['scale'] for p in prospects), f'{len(prospects)} prospects')
mono = all(p['sample_availability']['pick_16'] >= p['sample_availability']['pick_22'] >= p['sample_availability']['pick_32'] >= p['sample_availability']['pick_50'] >= p['sample_availability']['pick_100'] for p in prospects)
check('Availability odds decrease as picks pass', mono, 'pick_16 >= pick_22 >= pick_32 >= pick_50 >= pick_100 for every prospect')
check('Needs-based class beats BPA class ignoring needs (DAL)', byid['DAL_A']['class_score'] > byid['DAL_B']['class_score'], f"DAL_A {byid['DAL_A']['class_score']} vs DAL_B {byid['DAL_B']['class_score']}")
d_delta = byid['DAL_D']['class_score'] - byid['DAL_C']['class_score']
check('Late non-need BPA steals cannot lift Cowboys class by more than 1.5 points', d_delta <= 1.5, f"DAL_C {byid['DAL_C']['class_score']} {byid['DAL_C']['class_grade']} -> DAL_D {byid['DAL_D']['class_score']} {byid['DAL_D']['class_grade']} (delta {d_delta:+.2f})")
e_delta = byid['PIT_E']['class_score'] - byid['PIT_D']['class_score']
check('Four late non-need BPA steals cannot lift Steelers class by more than 1.5 points', e_delta <= 1.5, f"PIT_D {byid['PIT_D']['class_score']} {byid['PIT_D']['class_grade']} -> PIT_E {byid['PIT_E']['class_score']} {byid['PIT_E']['class_grade']} (delta {e_delta:+.2f})")
check('Anti-gaming classes stay below A- (90)', byid['DAL_D']['class_score'] < 90 and byid['PIT_E']['class_score'] < 90 and byid['DAL_E']['class_score'] < 90, f"DAL_D {byid['DAL_D']['class_score']}, DAL_E {byid['DAL_E']['class_score']}, PIT_E {byid['PIT_E']['class_score']}")
check('Slide steal at a need grades above baseline (PIT QB1 at 22)', byid['PIT_B']['class_score'] > byid['PIT_D']['class_score'], f"PIT_B {byid['PIT_B']['class_score']} vs PIT_D {byid['PIT_D']['class_score']}")
check('Reaching for RB at 22 with QB need open lowers Steelers class', byid['PIT_C']['class_score'] < byid['PIT_D']['class_score'], f"PIT_C {byid['PIT_C']['class_score']} vs PIT_D {byid['PIT_D']['class_score']}")
second_qb = [g for g in byid['PIT_F']['picks'] if g['overall'] == 53][0]
check('Second QB triggers roster-construction penalty', second_qb['duplicate_position_penalty'] >= 12, f"PIT_F pick 53 {second_qb['player']}: penalty {second_qb['duplicate_position_penalty']}, score {second_qb['pick_score']}")
trade_pick = byid['DAL_G']['picks'][0]
check('Trade-up overpay lowers trade component below 80', trade_pick['components']['trade_surplus_impact'] < 80, f"DAL_G pick 10 trade component {trade_pick['components']['trade_surplus_impact']}, net RH {trade_pick['component_details']['trade_surplus_impact']['net_rich_hill_surplus']}")
check('Trade down surplus raises class trade account within +/-3 cap', 0 < byid['DAL_H']['trade_account']['adjustment'] <= 3, f"DAL_H trade adj {byid['DAL_H']['trade_account']['adjustment']}, net RH {byid['DAL_H']['trade_account']['net_rich_hill_surplus']}")
nf = [g for g in byid['DAL_B']['picks'] if g['position'] == 'OT']
check('Need-floor flags non-need picks', all(any('Need-floor' in f for f in g['flags']) for g in nf), f"{len(nf)} OT picks flagged in DAL_B")
rb_range = G.positional_component(G.players['Jadan Baugh'], 24, 0)
rb_early = G.positional_component(G.players['Jadan Baugh'], 3, 0)
check('Elite RB in proper range is not heavily penalized on positional value', rb_range[0] >= 77 and rb_early[0] < rb_range[0], f"Jadan Baugh positional value at 24: {rb_range[0]:.1f}; at 3: {rb_early[0]:.1f}")
late_share = sum(rw['round_share_of_class_weight_pct'] for rw in round_weights if rw['round'] == 7)
check('Round 1 share 28-35% and Round 7 share 2-4%', 28 <= ROUND_SHARE[1] <= 35 and 2 <= late_share <= 4, f"R1 {ROUND_SHARE[1]}%, R7 {late_share}%")

# theoretical max lift from late picks
def max_lift(team, picks_rounds):
    w = [G.round_pick_weight[r] for r in picks_rounds]
    return w

verification = {
    'scenarios': results,
    'checks': checks,
    'checks_passed': sum(c['passed'] for c in checks),
    'checks_total': len(checks),
    'anti_gaming_summary': {
        'DAL_C_to_DAL_D_delta': round(d_delta, 2),
        'PIT_D_to_PIT_E_delta': round(e_delta, 2),
    },
}

metadata = {
    'title': 'Draftcaster. The Ultimate NFL Draft Simulator.: 2027 NFL Draft Grading and Expected-Slot Calibration Database',
    'as_of': 'Saturday, Dec 19, 2026 (CT)',
    'last_updated': '2026-12-19',
    'purpose': 'Expected draft slot, board variance, availability odds, positional value, and an explainable anti-gaming grading ledger for the next-gen mock draft simulator.',
    'product_principle': 'Surface real front-office intelligence on screen while the player simulates: live availability odds at the next pick, consensus vs spread, positional value rationale, and transparent per-pick grading breakdowns.',
    'prospects': 300,
    'inputs': [
        'data/consensus_board_2027.json: 300 prospects, per-source ranks from 23 big boards and per-mock picks from 19 Round 1 mock drafts.',
        'data/team_needs_2027.json: 32 teams with 6 weighted needs each (0-100).',
        'data/draft_picks_2027.json: 257 projected picks with round numbers and Rich Hill chart values.',
    ],
    'not_modified': ['consensus_board_2027.*', 'team_needs_2027.*', 'draft_picks_2027.*', 'gm_tendencies_2027.*', 'trade_pricing_2027.*'],
}

sources = {
    'board_and_mock_inputs': 'Draftcaster consensus_board_2027.json (built Dec 19, 2026 from 23 big boards and 19 Round 1 mocks; source list in data/sources_2027.json).',
    'positional_value': [
        {'outlet': 'OverTheCap', 'title': 'Franchise, Transition and RFA Tenders (2026 official and 2027 projected)', 'url': 'https://overthecap.com/franchise-transition-and-rfa-tenders', 'accessed': '2026-12-19',
         'values_used': {'2026_franchise_tag_m': {'QB': 43.895, 'WR': 27.298, 'DT': 27.127, 'LB': 26.865, 'OL': 25.773, 'DE': 24.434, 'CB': 21.161, 'S': 20.149, 'TE': 15.045, 'RB': 14.293},
                         '2027_projected_franchise_tag_m': {'QB': 50.308, 'WR': 30.914, 'OL': 30.076, 'LB': 29.902, 'DT': 29.521, 'DE': 27.958, 'CB': 23.132, 'S': 22.122, 'TE': 17.350, 'RB': 15.025}}},
        {'outlet': 'CBS Sports', 'author': 'Zachary Pereles', 'date': '2026-09-09', 'title': 'Highest-paid players at every NFL position heading into 2026', 'url': 'https://www.cbssports.com/nfl/news/highest-paid-players-at-every-nfl-position-2026/', 'accessed': '2026-12-19',
         'values_used_top_apy_m': {'QB': '63 (Patrick Mahomes)', 'EDGE': '50 (Will Anderson Jr.)', 'WR': '42.15 (Jaxon Smith-Njigba)', 'DT': '38 (Jalen Carter, IDL)', 'CB': '33.75 (Christian Gonzalez, player line; the summary table shows 31.1)', 'OT': '30.1 (Laremy Tunsil, LT)', 'C': '27 (Tyler Linderbaum)', 'S': '25.2 (Derwin James)', 'G': '25 (Peter Skoronski)', 'RB': '22.5 (Jahmyr Gibbs, player line; the summary table shows 22.25)', 'LB': '21 (Fred Warner)', 'TE': '19.1 (George Kittle)'},
         'iol_note': 'IOL top APY uses the average of the top center ($27M) and top guard ($25M): $26M.'},
        {'outlet': 'PFF', 'author': 'Timo Riske', 'date': '2022-03-28', 'title': 'The surplus value of each position in the NFL draft', 'url': 'https://www.pff.com/news/draft-surplus-value-of-each-position-in-the-nfl-draft', 'accessed': '2026-12-19',
         'use': 'Concept source for rookie contract surplus value by position (performance value in cap dollars minus rookie cost). Its 2022 contract tier chart ranks elite-tier APY QB $41.8M, ED $25.4M, DI $22.6M, WR $22.2M, T $22.2M, CB $18.9M, LB $17.6M, G $17.4M, S $16.7M, HB $14.2M, TE $13.8M, C $13.3M. Used as directional context only; weights use the 2026 and 2027 market values.'},
        {'outlet': 'Spotrac', 'title': 'NFL Draft Contracts 2026', 'url': 'https://www.spotrac.com/nfl/draft/contracts/_/year/2026', 'accessed': '2026-12-19',
         'use': 'Rookie cost context: slotted rookie deals by pick, e.g. No. 1 overall $57.27M over 4 years ($14.32M AAV), No. 16 $22.34M ($5.59M AAV), No. 32 $16.78M ($4.20M AAV), No. 101 $5.68M ($1.42M AAV), No. 222 $4.55M ($1.14M AAV). Rookie cost depends on slot, not position, so surplus differences come from market value.'},
    ],
}

methodology = {
    'expected_draft_slot': [
        'Board anchor = Draftcaster consensus_rank (1-300). Raw avg_big_board is not used directly as a slot because board depths run from 25 to 600, so late averages mix scales.',
        'Mock anchor = adjusted_avg_mock from the 19 Round 1 mocks, where each mock that did not take the player in Round 1 counts as pick 33.',
        'Mock weight = mocks_counted / 19 when mocks_counted is 3 or more. expected_draft_slot = (1 - mock weight) x board anchor + mock weight x mock anchor. Players mocked in 0 to 2 of 19 Round 1 mocks keep the board anchor, so a thin R1 mock avg cannot move expected slot.',
        'QB positional lift comes straight from the verified mocks: Drew Mestemaker is consensus No. 6 with an R1 mock avg slot of 1.9, and his expected slot is 1.9 because he was mocked in all 19 mocks. CJ Carr (No. 12, R1 mock avg 6.2) and Austin Simmons (No. 18, R1 mock avg 9.0) move up the same way.',
        'Expected slots above 257 mean the prospect is more likely to go undrafted than drafted.',
    ],
    'board_std_dev': [
        'board_std_dev = sample standard deviation (n-1) of the verified raw big board ranks where the prospect appears, when listed on 2 or more boards.',
        'Single-board prospects (15 players) use the median raw board SD of prospects with 3 or more boards in the same rank tier, tagged estimated_tier_sd.',
        'consensus_equiv_sd puts every board rank on the consensus scale first: each source board rank is mapped to the consensus rank of the players that source placed there, using an isotonic (monotonic) fit per source. This removes the scale distortion from 600-deep boards ranking players past 300.',
    ],
    'slot_sd_and_curve': [
        f"Board spread is wider than actual draft-slot spread. The conversion ratio ({info['conversion_ratio']:.3f}) is the median of mock SD divided by shrunk consensus-equivalent board SD for {info['conversion_sample']} prospects mocked in at least 10 of 19 mocks with R1 mock avg slot 20 or earlier.",
        'Small samples are shrunk toward the local tier median: shrunk = n/(n+2) x own SD + 2/(n+2) x local median SD (15 nearest prospects by consensus rank with 3 or more boards).',
        'slot_sd from boards = conversion ratio x shrunk consensus-equivalent SD.',
        'When a prospect is mocked in 5 or more mocks, slot_sd blends in the mock SD with weight mocks_counted/19.',
        'When board and mock anchors disagree, the blend variance mock_weight x (1 - mock_weight) x (board anchor - mock anchor)^2 is added.',
        'slot_sd floor is 1.5 picks.',
        'Logistic curve: scale = slot_sd x sqrt(3) / pi, so the logistic SD equals slot_sd. P(available at pick k) = 1 / (1 + exp((k - 0.5 - mu) / scale)), with mu = expected_draft_slot.',
        f"realistic_range_low and realistic_range_high are the 10th and 90th percentiles: mu +/- {Z90:.3f} x scale, low clamped at 1. A high above 257 means the window includes undrafted.",
    ],
    'consensus_agreement_tag': [
        'Thin Late Data: listed on 2 or fewer boards (87 prospects, all ranked 175 or later).',
        'spread_index = shrunk raw board SD / local tier median raw board SD.',
        'Lock / Tight Consensus: spread_index 0.70 or lower. Moderate Spread: 0.70 to 1.25. Polarizing / Wide Spread: above 1.25.',
        'Normalizing by the local tier median keeps top 10 prospects, whose raw SD is naturally small, comparable with Day 2 prospects.',
    ],
    'tier_fallback_curves': tier_curve,
    'conversion_ratio': round(info['conversion_ratio'], 4),
}

ledger_spec = {
    'pick_score_formula': 'pick_score = 0.40 x value_vs_expected_slot + 0.30 x need_fit_score + 0.20 x positional_value_score + 0.10 x trade_surplus_impact - duplicate_position_penalty, then apply caps.',
    'component_weights': COMPONENT_WEIGHTS,
    'neutral_baseline': 80,
    'components': {
        'value_vs_expected_slot': {
            'formula': 'value = 80 + 12 x tanh((overall - expected_draft_slot) / scale); scale = max(5, 0.20 x overall, 0.60 x board_std_dev)',
            'meaning': 'Above 80 means the player slid past his expected slot (steal). Below 80 means he was taken earlier than expected (reach). The scale widens later in the draft and for prospects with wide board spreads, so a 10-pick slide matters more in Round 1 than in Round 6.',
            'bounds': [68, 92],
        },
        'need_fit_score': {
            'formula': 'need = 40 + 0.60 x effective_need_weight; effective_need_weight = listed_need_weight x decay(i) + 8 x relief(i), where i = same-position picks already made by the team',
            'listed_need_weight': 'From team_needs_2027.json weighted_needs (0-100). Positions outside the team top 6 weighted needs use 8.',
            'decay': {'0_prior': 1.0, '1_prior': 0.80, '2_prior': 0.60, '3_or_more_prior': 0.45},
            'relief': {'0_prior': 0.0, '1_prior': 0.5, '2_prior': 0.75, '3_or_more_prior': 0.9},
            'meaning': 'Drafting a top need scores near 100. Each repeat at the same position fills less of the need, so double-dips earn less need credit.',
        },
        'positional_value_score': {
            'formula': 'pv = 80 + day_factor x 0.35 x (positional_value_weight - 50); if the adjustment is negative and the pick is in proper range, multiply it by 0.25',
            'day_factor': {'Round 1': 1.0, 'Round 2': 0.75, 'Round 3': 0.55, 'Rounds 4-7': 0.30},
            'proper_range': 'overall >= typical slot for the k-th player at that position by expected slot, minus 10% of that slot, minus 3 picks.',
            'meaning': 'Premium positions earn a bonus on Day 1-2. RB, TE, LB, and S lose only a little when taken in their normal range, and the penalty fades on Day 3.',
        },
        'trade_surplus_impact': {
            'formula': 'trade = 80 + 20 x tanh(net_rich_hill_surplus / max(Rich Hill value of the pick, 20)); net_rich_hill_surplus = Rich Hill value received - Rich Hill value sent',
            'no_trade': 80,
            'chart': 'Rich Hill values by projected overall pick from data/draft_picks_2027.json. Future picks should be converted with the trade pricing database (trade_pricing_2027) once it is saved, including future-pick discounts.',
        },
    },
    'class_score_formula': 'class_score = sum(pick_score x round_pick_weight) / sum(round_pick_weight over team picks) + needs_coverage_adjustment + class_trade_account',
    'needs_coverage_adjustment': {
        'formula': 'adj = 4 x (2 x filled / 3 - 1) - 4 x ((filled - filled_on_day_1_2) / 3) x 0.5, where filled = number of the team top 3 weighted needs drafted at least once',
        'range': [-4, 4],
    },
    'class_trade_account': {
        'formula': 'adj = 3 x tanh(total net Rich Hill surplus across all trades / Rich Hill value of team picks)',
        'range': [-3, 3],
        'note': 'Use per-pick trade components or the class trade account, not both, for the same trade. In the trade-down test the surplus is booked at class level only.',
    },
    'grade_scale': [{'min_score': c, 'grade': g} for c, g in GRADE_SCALE],
}

anti_gaming = [
    {'rule': 'Round-weight decay', 'detail': 'Class grade weights picks by round share: Round 1 32%, Round 2 22%, Round 3 16%, Round 4 12%, Round 5 8%, Round 6 6%, Round 7 4%. A single Round 7 pick carries about 0.11% of class weight vs 1.0% for a Round 1 pick.',
     'on_screen': 'Round weight shown next to each pick so players see why late picks barely move the class grade.'},
    {'rule': 'Need-floor penalty', 'detail': 'If the position need weight is below 40 (Depth tier or unlisted), the pick is flagged. Its maximum is 83, or 80 if taken in Rounds 1-3 while the team No. 1 need is still open.',
     'on_screen': 'Need-floor: {position} is not a priority need for {team} (need weight {w}); pick grade capped at {cap}.'},
    {'rule': 'Duplicate-position diminishing returns', 'detail': 'Need credit decays with each repeat at a position. Extra roster penalty: 2nd QB -12; 2nd RB or TE -3, 3rd -6; other positions 3rd -3, 4th -6, then -4 more per extra.',
     'on_screen': 'Roster construction: {n} {position} drafted by {team}, penalty -{x}.'},
    {'rule': 'Reach guard', 'detail': 'If a pick is made more than max(10, 0.5 x expected slot) picks before the expected slot, the pick score is capped at 80.',
     'on_screen': 'Reach guard: taken at #{overall}, well before expected slot {expected}.'},
    {'rule': 'Bounded class adjustments', 'detail': 'Needs coverage adjustment is limited to +/-4 and the class trade account to +/-3, so neither can be farmed.'},
]

templates = {
    'availability': '{name} ({position}, {school}): {pct}% chance still on the board at your next pick, No. {next_pick}. Expected slot {expected_draft_slot}, likely window {realistic_range_label}.',
    'consensus_vs_spread': 'Consensus No. {consensus_rank}. Boards range from No. {board_rank_min} to No. {board_rank_max} across {big_boards_counted} boards (spread {board_std_dev}). Badge: {consensus_agreement_tag}.',
    'qb_lift': '{name} is No. {consensus_rank} on the consensus board but has R1 mock avg {avg_mock} across the Round 1 mocks where he was picked. Draft day QB demand pulls his expected slot to {expected_draft_slot}.',
    'positional_value': '{position} positional value weight {positional_value_weight} of 100 (rank {positional_value_rank} of 11). {on_screen_note}',
    'pick_ledger': 'Pick No. {overall}: {player}. Value {value_vs_expected_slot} (40%), Need fit {need_fit_score} (30%), Positional value {positional_value_score} (20%), Trade {trade_surplus_impact} (10%). Pick score {pick_score}, grade {pick_grade}.',
    'value_explain_steal': '{player} was expected around pick {expected_draft_slot} and was still there at No. {overall}: value credit.',
    'value_explain_reach': '{player} was expected around pick {expected_draft_slot} but was taken at No. {overall}: reach.',
    'need_fit': '{team} need weight at {position}: {listed_need_weight}. Same position drafted earlier: {same_position_drafted_before}.',
    'class_grade': '{team} class grade {class_grade} ({class_score}). Weighted picks {weighted_pick_average}, needs coverage {needs_adjustment}, trades {trade_adjustment}. Top 3 needs: {top_3_needs}.',
}

out = {
    'metadata': metadata,
    'sources': sources,
    'methodology': methodology,
    'positional_value_table': {
        'method': [
            'Market ratio 1: top-of-market APY at the position (CBS Sports, Sept 9, 2026) divided by the QB top APY ($63M).',
            'Market ratio 2: projected 2027 franchise tag (OverTheCap) divided by the QB projected tag ($50.308M).',
            'Composite = average of the two ratios; positional_value_weight = composite x 100, rounded.',
            'Exception: LB uses the top APY ratio only, because the LB franchise tag includes 3-4 outside linebackers.',
            'OT and IOL share the OL tag; their top APY separates them (OT $30.1M, IOL $26M).',
        ],
        'positions': pv_table,
    },
    'round_weights': round_weights,
    'anti_gaming_rules': anti_gaming,
    'grading_ledger_spec': ledger_spec,
    'on_screen_templates': templates,
    'verification': verification,
    'prospects': prospects,
}

def clean(o):
    if isinstance(o, float):
        return round(o, 4)
    if isinstance(o, dict):
        return {k: clean(v) for k, v in o.items()}
    if isinstance(o, list):
        return [clean(v) for v in o]
    return o

with open(os.path.join(D, 'grading_calibration_2027.json'), 'w') as f:
    json.dump(clean(out), f, indent=1, ensure_ascii=False)

cols = ['consensus_rank', 'name', 'position', 'position_rank', 'school', 'avg_big_board', 'big_boards_counted', 'r1_mock_avg', 'mocks_counted', 'r1_mocks_total',
        'expected_draft_slot', 'board_std_dev', 'board_std_dev_basis', 'consensus_equiv_sd', 'slot_sd', 'realistic_range_low', 'realistic_range_high',
        'realistic_range_label', 'curve_mu', 'curve_scale', 'consensus_agreement_tag', 'spread_index',
        'avail_pick_16_pct', 'avail_pick_22_pct', 'avail_pick_32_pct', 'avail_pick_50_pct', 'avail_pick_100_pct', 'prob_drafted_in_257_pct']
with open(os.path.join(D, 'expected_slot_calibration_2027.csv'), 'w', newline='') as f:
    w = csv.writer(f)
    w.writerow(cols)
    for p in prospects:
        w.writerow([p['consensus_rank'], p['name'], p['position'], p['position_rank'], p['school'], p['avg_big_board'], p['big_boards_counted'],
                    'N/A' if p['avg_mock'] is None else p['avg_mock'], p['mocks_counted'], 19, p['expected_draft_slot'], p['board_std_dev'],
                    p['board_std_dev_basis'], p['consensus_equiv_sd'], p['slot_sd'], p['realistic_range_low'], p['realistic_range_high'],
                    p['realistic_range_label'], p['availability_curve_params']['mu'], p['availability_curve_params']['scale'],
                    p['consensus_agreement_tag'], p['spread_index']] +
                   [round(100 * p['sample_availability'][f'pick_{k}'], 1) for k in SAMPLE_PICKS] + [round(100 * p['prob_drafted_in_257_picks'], 1)])
print('written; checks', verification['checks_passed'], '/', verification['checks_total'])
for c in checks:
    print('PASS' if c['passed'] else 'FAIL', c['check'], '|', c['detail'])
