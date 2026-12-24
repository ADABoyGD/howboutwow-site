"""Expected-slot, variance, and availability calibration for the 2027 Profiler consensus board."""
import json, math, statistics as st
from collections import defaultdict

N_MOCKS = 19
TOTAL_PICKS = 257
UDFA_SLOT = 258
Z90 = math.log(9.0)  # logistic 10th to 90th percentile distance in scale units
SQRT3_OVER_PI = math.sqrt(3.0) / math.pi

TIERS = [(1, 10, 'Top 10'), (11, 32, 'Rest of Round 1'), (33, 64, 'Round 2'), (65, 100, 'Round 3'),
         (101, 170, 'Rounds 4-5'), (171, 220, 'Round 6'), (221, 260, 'Round 7'), (261, 300, 'Late Day 3 / Priority FA')]

def tier_of(rank):
    for a, b, name in TIERS:
        if a <= rank <= b:
            return name
    return TIERS[-1][2]

def iso_fit(pairs):
    blocks = []
    for x, y in sorted(pairs):
        blocks.append([float(y), 1.0, [x]])
        while len(blocks) > 1 and blocks[-2][0] > blocks[-1][0]:
            b2 = blocks.pop(); b1 = blocks.pop(); w = b1[1] + b2[1]
            blocks.append([(b1[0] * b1[1] + b2[0] * b2[1]) / w, w, b1[2] + b2[2]])
    pts = []
    for val, w, xs in blocks:
        for x in xs:
            pts.append((x, val))
    return sorted(pts)

def iso_predict(pts, x):
    if x <= pts[0][0]:
        return pts[0][1]
    if x >= pts[-1][0]:
        return pts[-1][1]
    for i in range(len(pts) - 1):
        x0, y0 = pts[i]; x1, y1 = pts[i + 1]
        if x0 <= x <= x1:
            return y0 if x1 == x0 else y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return pts[-1][1]

def logistic_survival(k, mu, scale):
    """P(still available when pick k is on the clock) = P(draft slot >= k), logistic slot distribution."""
    z = (k - 0.5 - mu) / scale
    if z > 700: return 0.0
    if z < -700: return 1.0
    return 1.0 / (1.0 + math.exp(z))

def load_board(path):
    C = json.load(open(path))
    return C

def build_source_maps(C):
    P = C['prospects']
    m = defaultdict(list)
    for p in P:
        for s, r in p['big_board_ranks'].items():
            m[s].append((r, p['consensus_rank']))
    return {s: iso_fit(v) for s, v in m.items()}, {s: len(v) for s, v in m.items()}

def local_median(ref, x, key, k=15):
    """Median of key among the k reference players closest in log(consensus rank)."""
    near = sorted(ref, key=lambda p: abs(math.log(p['consensus_rank'] + 3) - math.log(x + 3)))[:k]
    return st.median([p[key] for p in near])

def calibrate(C):
    P = C['prospects']
    fits, counts = build_source_maps(C)
    rows = []
    for p in P:
        ranks = p['big_board_ranks']
        n = len(ranks)
        raw_vals = list(ranks.values())
        eq = {s: iso_predict(fits[s], r) for s, r in ranks.items()}
        eq_vals = list(eq.values())
        row = {
            'consensus_rank': p['consensus_rank'], 'name': p['name'], 'position': p['position'],
            'position_rank': p['position_rank'], 'school': p['school'],
            'avg_big_board': p['avg_big_board'], 'big_boards_counted': n,
            'avg_mock': p['avg_mock'], 'mocks_counted': p['mocks_counted'],
            'adjusted_avg_mock': p['adjusted_avg_mock'] if p['mocks_counted'] else None,
            'projected_range': p['projected_range'],
            'board_ranks_raw': ranks,
            'board_ranks_consensus_equiv': {s: round(v, 1) for s, v in eq.items()},
            'board_rank_min': min(raw_vals), 'board_rank_max': max(raw_vals),
            'raw_sd': st.stdev(raw_vals) if n >= 2 else None,
            'eq_sd': st.stdev(eq_vals) if n >= 2 else None,
            'consensus_equiv_mean': st.mean(eq_vals),
            'tier': tier_of(p['consensus_rank']),
        }
        mk = list(p['mock_picks'].values())
        row['mock_sd'] = st.stdev(mk) if len(mk) >= 2 else None
        rows.append(row)

    # Fallback tier curves, from players with 3 or more boards in the same tier (median)
    tier_curve = {}
    for a, b, name in TIERS:
        ref = [r for r in rows if a <= r['consensus_rank'] <= b and r['big_boards_counted'] >= 3]
        tier_curve[name] = {
            'rank_range': [a, b], 'reference_players_3plus_boards': len(ref),
            'median_raw_board_sd': round(st.median([r['raw_sd'] for r in ref]), 2),
            'median_consensus_equiv_sd': round(st.median([r['eq_sd'] for r in ref]), 2),
        }

    ref3 = [r for r in rows if r['big_boards_counted'] >= 3]
    for r in rows:
        n = r['big_boards_counted']
        tc = tier_curve[r['tier']]
        if n >= 2:
            r['board_std_dev'] = r['raw_sd']
            r['board_std_dev_basis'] = 'sample_sd_verified_board_ranks'
            r['consensus_equiv_sd'] = r['eq_sd']
            r['consensus_equiv_sd_basis'] = 'sample_sd_consensus_equiv_board_ranks'
        else:
            r['board_std_dev'] = tc['median_raw_board_sd']
            r['board_std_dev_basis'] = 'estimated_tier_sd'
            r['consensus_equiv_sd'] = tc['median_consensus_equiv_sd']
            r['consensus_equiv_sd_basis'] = 'estimated_tier_sd'
        # reliability weight by board count (shrink small samples toward the local tier spread)
        rel = n / (n + 2.0)
        loc_eq = local_median(ref3, r['consensus_rank'], 'eq_sd')
        r['local_tier_median_consensus_equiv_sd'] = loc_eq
        r['board_spread_sd_shrunk'] = rel * r['consensus_equiv_sd'] + (1 - rel) * loc_eq
        # spread index for agreement badges: shrunk raw SD relative to local tier median raw SD
        loc_raw = local_median(ref3, r['consensus_rank'], 'raw_sd')
        rel_raw = n / (n + 2.0)
        shr_raw = rel_raw * r['board_std_dev'] + (1 - rel_raw) * loc_raw
        r['local_tier_median_raw_sd'] = loc_raw
        r['spread_index'] = shr_raw / loc_raw if loc_raw > 0 else 1.0

    # Expected draft slot
    for r in rows:
        anchor = float(r['consensus_rank'])
        k = r['mocks_counted']
        # Thin Round 1 mock samples (0 to 2 of 19) must not pull expected slot.
        # adjusted_avg_mock still counts misses as pick 33, but a 1- or 2-mock
        # sample is too small to move grading, CPU value, or availability.
        if k >= 3:
            w = k / N_MOCKS
            mock_anchor = r['adjusted_avg_mock']
            exp = (1 - w) * anchor + w * mock_anchor
        else:
            w = 0.0
            mock_anchor = None
            exp = anchor
        r['board_anchor'] = anchor
        r['mock_anchor'] = mock_anchor
        r['mock_weight'] = w
        r['expected_draft_slot'] = exp

    # conversion ratio: actual draft-slot SD vs board spread SD (Round 1 mocks, mock_sd < board spread)
    ratios = []
    for r in rows:
        if r['mocks_counted'] >= 10 and r['avg_mock'] is not None and r['avg_mock'] <= 20 and r['board_spread_sd_shrunk'] > 0:
            ratios.append(r['mock_sd'] / r['board_spread_sd_shrunk'])
    conv = st.median(ratios)

    for r in rows:
        r['slot_sd_from_boards'] = conv * r['board_spread_sd_shrunk']
        k = r['mocks_counted']
        if k >= 5 and r['mock_sd'] is not None:
            wm = k / N_MOCKS
            sd = wm * r['mock_sd'] + (1 - wm) * r['slot_sd_from_boards']
            basis = 'blend_mock_sd_and_board_spread'
        else:
            sd = r['slot_sd_from_boards']
            basis = 'board_spread_converted'
        # anchor disagreement between board anchor and mock anchor adds variance
        if k >= 3 and r['mock_weight'] < 1:
            w = r['mock_weight']
            gap = r['board_anchor'] - r['mock_anchor']
            sd = math.sqrt(sd ** 2 + w * (1 - w) * gap ** 2)
            basis += '_plus_anchor_gap'
        r['slot_sd'] = max(sd, 1.5)
        r['slot_sd_basis'] = basis
        mu = r['expected_draft_slot']
        scale = r['slot_sd'] * SQRT3_OVER_PI
        r['curve_mu'] = mu
        r['curve_scale'] = scale
        r['realistic_range_low'] = max(1, int(round(mu - Z90 * scale)))
        r['realistic_range_high'] = int(round(mu + Z90 * scale))
        r['prob_drafted_top257'] = 1.0 - logistic_survival(TOTAL_PICKS + 1, mu, scale)
        # agreement tag
        if r['big_boards_counted'] <= 2:
            tag = 'Thin Late Data'
        elif r['spread_index'] <= 0.70:
            tag = 'Lock / Tight Consensus'
        elif r['spread_index'] <= 1.25:
            tag = 'Moderate Spread'
        else:
            tag = 'Polarizing / Wide Spread'
        r['consensus_agreement_tag'] = tag
    return rows, tier_curve, {'conversion_ratio': conv, 'conversion_sample': len(ratios), 'conversion_ratios': ratios,
                              'source_map_counts': counts}
