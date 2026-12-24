"""Explainable, anti-gaming draft grading ledger for the Profiler 2027 simulator.

Every pick gets four visible components (0-100 each):
  1. value_vs_expected_slot
  2. need_fit_score
  3. positional_value_score
  4. trade_surplus_impact
plus explicit anti-gaming caps and penalties. Class grade = round-decay weighted mean of pick scores
plus a bounded needs-coverage adjustment and a bounded class trade account.
"""
import json, math

POSITIONS = ['QB', 'OT', 'EDGE', 'WR', 'CB', 'DT', 'S', 'IOL', 'LB', 'TE', 'RB']

# Verified market benchmarks (see positional_value_table sources)
TOP_APY_2026 = {  # CBS Sports, Sept 9, 2026, highest APY at each position, $M
    'QB': 63.0, 'EDGE': 50.0, 'WR': 42.15, 'DT': 38.0, 'CB': 33.75, 'OT': 30.1,
    'IOL': 26.0, 'S': 25.2, 'RB': 22.5, 'LB': 21.0, 'TE': 19.1,
}
FRANCHISE_TAG_2027_PROJ = {  # OverTheCap projected 2027 franchise tenders, $M
    'QB': 50.308, 'WR': 30.914, 'OL': 30.076, 'LB': 29.902, 'DT': 29.521,
    'DE': 27.958, 'CB': 23.132, 'S': 22.122, 'TE': 17.350, 'RB': 15.025,
}
TAG_MAP = {'QB': 'QB', 'WR': 'WR', 'OT': 'OL', 'IOL': 'OL', 'LB': 'LB', 'DT': 'DT',
           'EDGE': 'DE', 'CB': 'CB', 'S': 'S', 'TE': 'TE', 'RB': 'RB'}

def positional_value_table():
    out = {}
    for pos in POSITIONS:
        apy_ratio = TOP_APY_2026[pos] / TOP_APY_2026['QB']
        tag_ratio = FRANCHISE_TAG_2027_PROJ[TAG_MAP[pos]] / FRANCHISE_TAG_2027_PROJ['QB']
        if pos == 'LB':
            # OTC lists one LB tag that covers off-ball LBs and 3-4 outside LBs (edge rushers),
            # so the LB tag overstates off-ball LB value ($29.9M tag vs $21M top off-ball APY).
            comp = apy_ratio
        else:
            comp = 0.5 * apy_ratio + 0.5 * tag_ratio
        out[pos] = {
            'top_apy_2026_m': TOP_APY_2026[pos],
            'top_apy_ratio_to_qb': round(apy_ratio, 3),
            'franchise_tag_2027_proj_m': FRANCHISE_TAG_2027_PROJ[TAG_MAP[pos]],
            'franchise_tag_position_used': TAG_MAP[pos],
            'tag_ratio_to_qb': round(tag_ratio, 3),
            'composite_ratio': round(comp, 3),
            'positional_value_weight': int(round(100 * comp)),
        }
    return out

# Round decay: share of class weight per round (sums to 100)
ROUND_SHARE = {1: 32.0, 2: 22.0, 3: 16.0, 4: 12.0, 5: 8.0, 6: 6.0, 7: 4.0}

COMPONENT_WEIGHTS = {'value_vs_expected_slot': 0.40, 'need_fit_score': 0.30,
                     'positional_value_score': 0.20, 'trade_surplus_impact': 0.10}

VALUE_SWING = 12.0           # max value bonus or penalty around the 80 neutral
NEED_UNLISTED = 8.0          # positions outside a team's 6 weighted needs
NEED_FLOOR = 40.0            # below 40 = Depth tier in team_needs_2027 weighted needs = non-need
NEED_DECAY = {0: 1.0, 1: 0.80, 2: 0.60}   # multiplier by number of same-position picks already made
NEED_DECAY_LATE = 0.45
NEED_RELIEF = {0: 0.0, 1: 0.5, 2: 0.75}
NEED_RELIEF_LATE = 0.9
DUP_PENALTY = {'QB': {1: 12.0}, 'RB': {1: 3.0, 2: 6.0}, 'TE': {1: 3.0, 2: 6.0}}
DUP_PENALTY_DEFAULT = {1: 0.0, 2: 3.0, 3: 6.0}
NON_NEED_CAP = 83.0
NON_NEED_CAP_TOP_NEED_OPEN_DAY12 = 80.0
REACH_CAP_BASE = 80.0
CLASS_TRADE_CAP = 3.0
NEEDS_ADJ_MAX = 4.0

GRADE_SCALE = [(97, 'A+'), (93, 'A'), (90, 'A-'), (87, 'B+'), (83, 'B'), (80, 'B-'), (77, 'C+'),
               (73, 'C'), (70, 'C-'), (67, 'D+'), (63, 'D'), (60, 'D-'), (0, 'F')]

def letter(score):
    for cut, g in GRADE_SCALE:
        if score >= cut:
            return g
    return 'F'

def clamp(x, lo, hi):
    return max(lo, min(hi, x))

class Grader:
    def __init__(self, calib_rows, picks_db, needs_db, pv_table=None):
        self.players = {r['name']: r for r in calib_rows}
        self.by_rank = {r['consensus_rank']: r for r in calib_rows}
        self.pick_round = {p['projected_overall']: p['round'] for p in picks_db['picks']}
        self.rh = {p['projected_overall']: p['rich_hill_value'] for p in picks_db['picks']}
        self.rh_2028_r1 = None
        counts = {}
        for p in picks_db['picks']:
            counts[p['round']] = counts.get(p['round'], 0) + 1
        self.round_pick_weight = {r: ROUND_SHARE[r] / counts[r] for r in ROUND_SHARE}
        self.needs = {t['abbr']: {w['position']: w['weight'] for w in t['weighted_needs']} for t in needs_db['teams']}
        self.needs_ranked = {t['abbr']: [w['position'] for w in sorted(t['weighted_needs'], key=lambda w: w['rank'])] for t in needs_db['teams']}
        pv = pv_table or positional_value_table()
        self.pv = {pos: pv[pos]['positional_value_weight'] for pos in pv}
        # consensus positional slot curve: median expected slot of the k-th best prospect at each position
        self.pos_curve = {}
        for pos in POSITIONS:
            lst = sorted([r for r in calib_rows if r['position'] == pos], key=lambda r: r['expected_draft_slot'])
            self.pos_curve[pos] = [r['expected_draft_slot'] for r in lst]

    # ---------- helpers ----------
    def rnd(self, overall):
        return self.pick_round.get(overall, 7)

    def need_weight(self, team, pos):
        return float(self.needs[team].get(pos, NEED_UNLISTED))

    def board_rank_at(self, player, overall):
        """Consensus rank within position among players still available (approx: expected slot >= overall)."""
        pos = player['position']
        pool = sorted([r for r in self.players.values() if r['position'] == pos and r['expected_draft_slot'] >= overall - 0.5],
                      key=lambda r: r['expected_draft_slot'])
        names = [r['name'] for r in pool]
        return names.index(player['name']) + 1 if player['name'] in names else len(names) + 1

    def typical_slot_for_kth(self, pos, k):
        c = self.pos_curve[pos]
        return c[min(k, len(c)) - 1]

    # ---------- components ----------
    def value_component(self, player, overall):
        E = player['expected_draft_slot']
        sd = player['slot_sd']
        bsd = player['board_std_dev']
        scale = max(5.0, 0.20 * overall, 0.60 * bsd)
        diff = overall - E
        z = diff / scale
        score = 80.0 + VALUE_SWING * math.tanh(z)
        return score, {'expected_draft_slot': round(E, 1), 'slot_sd': round(sd, 1), 'slot_minus_expected': round(diff, 1),
                       'value_scale_picks': round(scale, 1), 'z': round(z, 2)}

    def need_component(self, team, pos, prior_same):
        w = self.need_weight(team, pos)
        i = prior_same
        decay = NEED_DECAY.get(i, NEED_DECAY_LATE)
        relief = NEED_RELIEF.get(i, NEED_RELIEF_LATE)
        eff = w * decay + NEED_UNLISTED * relief
        score = 40.0 + 0.6 * eff
        return score, {'listed_need_weight': w, 'same_position_drafted_before': i, 'diminishing_multiplier': decay,
                       'effective_need_weight': round(eff, 1)}

    def positional_component(self, player, overall, prior_same):
        pos = player['position']
        rd = self.rnd(overall)
        day_factor = {1: 1.0, 2: 0.75, 3: 0.55}.get(rd, 0.30)
        pvw = self.pv[pos]
        k = prior_same + 1
        typical = self.typical_slot_for_kth(pos, k)
        in_range = overall >= typical - 0.10 * typical - 3
        raw_adj = day_factor * 0.35 * (pvw - 50.0)
        if raw_adj < 0 and in_range:
            adj = 0.25 * raw_adj
        else:
            adj = raw_adj
        score = clamp(80.0 + adj, 0, 100)
        return score, {'positional_value_weight': pvw, 'day_factor': day_factor, 'position_pick_index': k,
                       'typical_slot_for_this_position_pick': round(typical, 1), 'in_proper_range': in_range,
                       'adjustment': round(adj, 1)}

    def trade_component(self, overall, trade):
        if not trade:
            return 80.0, {'trade': None, 'net_rich_hill_surplus': 0.0, 'note': 'No trade on this pick'}
        sent = sum(trade.get('sent_rich_hill', []))
        got = sum(trade.get('received_rich_hill', []))
        surplus = got - sent
        pv_pick = max(self.rh.get(overall, 1.0), 20.0)
        score = clamp(80.0 + 20.0 * math.tanh(surplus / pv_pick), 0, 100)
        return score, {'trade': trade.get('label', 'trade'), 'received_rich_hill': got, 'sent_rich_hill': sent,
                       'net_rich_hill_surplus': round(surplus, 1), 'normalizer': pv_pick}

    # ---------- pick ----------
    def grade_pick(self, team, overall, player_name, drafted_before, taken_names=None, trade=None):
        player = self.players[player_name]
        pos = player['position']
        rd = self.rnd(overall)
        prior_same = sum(1 for d in drafted_before if d['position'] == pos)
        v, vd = self.value_component(player, overall)
        n, nd = self.need_component(team, pos, prior_same)
        p, pd = self.positional_component(player, overall, prior_same)
        t, td = self.trade_component(overall, trade)
        cw = COMPONENT_WEIGHTS
        base = (cw['value_vs_expected_slot'] * v + cw['need_fit_score'] * n + cw['positional_value_score'] * p
                + cw['trade_surplus_impact'] * t)
        flags = []
        score = base
        caps = []
        # duplicate-position diminishing returns (roster construction)
        dup = 0.0
        if prior_same >= 1:
            table = DUP_PENALTY.get(pos, DUP_PENALTY_DEFAULT)
            dup = table.get(prior_same, max(table.values()) + 4.0 * (prior_same - max(table)))
            if dup:
                flags.append(f"Roster construction: {self._ordinal(prior_same + 1)} {pos} drafted by {team}, penalty -{dup:g}")
        score -= dup
        # need-floor penalty
        w = self.need_weight(team, pos)
        non_need = w < NEED_FLOOR
        if non_need:
            top_need = self.needs_ranked[team][0]
            top_open = not any(d['position'] == top_need for d in drafted_before)
            cap = NON_NEED_CAP_TOP_NEED_OPEN_DAY12 if (rd <= 3 and top_open) else NON_NEED_CAP
            taken_names = taken_names or set()
            pool = [r for r in self.players.values() if r['name'] not in taken_names and r['name'] != player_name
                    and r['expected_draft_slot'] >= overall - 0.5]
            if pool:
                best = min(pool, key=lambda r: r['expected_draft_slot'])['name']
                bpa = f" (best available: {best}, expected slot {self.players[best]['expected_draft_slot']:.1f})"
            else:
                bpa = ''
            flags.append(f"Need-floor: {pos} is not a priority need for {team} (need weight {w:g}); pick grade capped at {cap:g}{bpa}")
            if score > cap:
                caps.append({'rule': 'need_floor', 'cap': cap})
                score = cap
        # reach guard
        E = player['expected_draft_slot']
        if overall < E - max(10.0, 0.5 * E):
            if score > REACH_CAP_BASE:
                caps.append({'rule': 'reach_guard', 'cap': REACH_CAP_BASE})
                score = REACH_CAP_BASE
            flags.append(f"Reach guard: taken at #{overall}, more than {max(10.0, 0.5 * E):.0f} picks before expected slot {E:.1f}; capped at {REACH_CAP_BASE:g}")
        score = clamp(score, 0, 100)
        return {
            'team': team, 'overall': overall, 'round': rd, 'player': player_name, 'position': pos,
            'consensus_rank': player['consensus_rank'],
            'components': {
                'value_vs_expected_slot': round(v, 1), 'need_fit_score': round(n, 1),
                'positional_value_score': round(p, 1), 'trade_surplus_impact': round(t, 1)},
            'component_details': {'value_vs_expected_slot': vd, 'need_fit_score': nd, 'positional_value_score': pd,
                                  'trade_surplus_impact': td},
            'base_weighted_score': round(base, 2),
            'duplicate_position_penalty': dup,
            'caps_applied': caps,
            'flags': flags,
            'pick_score': round(score, 2),
            'pick_grade': letter(score),
            'round_pick_weight': round(self.round_pick_weight[rd], 4),
        }

    @staticmethod
    def _ordinal(n):
        return {1: '1st', 2: '2nd', 3: '3rd'}.get(n, f'{n}th')

    # ---------- class ----------
    def grade_class(self, team, picks):
        """picks: list of dicts {overall, player, trade (optional)} in draft order."""
        drafted = []
        out = []
        names_taken = set()
        for pk in sorted(picks, key=lambda x: x['overall']):
            avail = [nm for nm in self.players if nm not in names_taken and nm != pk['player']]
            g = self.grade_pick(team, pk['overall'], pk['player'], drafted, set(names_taken) | set(pk.get('off_board', [])), pk.get('trade'))
            out.append(g)
            drafted.append({'position': g['position'], 'overall': pk['overall']})
            names_taken.add(pk['player'])
        wsum = sum(self.round_pick_weight[g['round']] for g in out)
        weighted = sum(g['pick_score'] * self.round_pick_weight[g['round']] for g in out) / wsum
        # needs coverage adjustment: top 3 needs, share of class weight spent on each
        top3 = self.needs_ranked[team][:3]
        cover = {}
        for pos in top3:
            hit = [g for g in out if g['position'] == pos]
            cover[pos] = {'drafted': len(hit), 'rounds': [g['round'] for g in hit]}
        filled = sum(1 for pos in top3 if cover[pos]['drafted'] > 0)
        early_filled = sum(1 for pos in top3 if any(r <= 3 for r in cover[pos]['rounds']))
        # centered: filling all 3 top needs on Day 1-2 = +4, filling none = -4
        needs_adj = NEEDS_ADJ_MAX * (2.0 * filled / 3.0 - 1.0) - NEEDS_ADJ_MAX * ((filled - early_filled) / 3.0) * 0.5
        needs_adj = clamp(needs_adj, -NEEDS_ADJ_MAX, NEEDS_ADJ_MAX)
        # class trade account: net Rich Hill surplus across all trades, normalized by team starting capital
        surplus = 0.0
        for pk in picks:
            tr = pk.get('trade')
            if tr:
                surplus += sum(tr.get('received_rich_hill', [])) - sum(tr.get('sent_rich_hill', []))
        capital = sum(self.rh.get(pk['overall'], 1.0) for pk in picks) or 1.0
        trade_adj = clamp(CLASS_TRADE_CAP * math.tanh(surplus / capital), -CLASS_TRADE_CAP, CLASS_TRADE_CAP)
        final = clamp(weighted + needs_adj + trade_adj, 0, 100)
        return {
            'team': team,
            'picks': out,
            'weighted_pick_average': round(weighted, 2),
            'needs_coverage': {'top_3_needs': top3, 'detail': cover, 'filled': filled, 'filled_day_1_2': early_filled,
                               'adjustment': round(needs_adj, 2)},
            'trade_account': {'net_rich_hill_surplus': round(surplus, 1), 'adjustment': round(trade_adj, 2)},
            'class_score': round(final, 2),
            'class_grade': letter(final),
        }
