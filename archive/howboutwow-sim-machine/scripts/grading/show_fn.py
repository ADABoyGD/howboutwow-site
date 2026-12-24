def show(label, team, picks):
    res=G.grade_class(team, picks)
    print(f"== {label}: {team} class {res['class_score']} {res['class_grade']} | weighted picks {res['weighted_pick_average']} | needs adj {res['needs_coverage']['adjustment']} (filled {res['needs_coverage']['filled']}/3) | trade adj {res['trade_account']['adjustment']}")
    for g in res['picks']:
        c=g['components']
        print(f"   #{g['overall']} R{g['round']} {g['player']} ({g['position']}, cr {g['consensus_rank']}) V {c['value_vs_expected_slot']} N {c['need_fit_score']} P {c['positional_value_score']} T {c['trade_surplus_impact']} -> {g['pick_score']} {g['pick_grade']} w {g['round_pick_weight']} dup -{g['duplicate_position_penalty']} caps {[x['rule'] for x in g['caps_applied']]}")
        for f in g['flags']: print('       flag:', f)
    return res
