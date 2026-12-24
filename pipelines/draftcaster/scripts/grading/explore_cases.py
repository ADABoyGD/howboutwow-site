import sys, json; sys.path.insert(0,'scripts/grading')
from calib_lib import *
from grading_engine import *
C=load_board('data/consensus_board_2027.json')
rows, tc, info = calibrate(C)
G=Grader(rows, json.load(open('data/draft_picks_2027.json')), json.load(open('data/team_needs_2027.json')))

def show(label, team, picks):
    res=G.grade_class(team, picks)
    print(f"== {label}: {team} class {res['class_score']} {res['class_grade']} | weighted picks {res['weighted_pick_average']} | needs adj {res['needs_coverage']['adjustment']} (filled {res['needs_coverage']['filled']}/3) | trade adj {res['trade_account']['adjustment']}")
    for g in res['picks']:
        c=g['components']
        print(f"   #{g['overall']} R{g['round']} {g['player']} ({g['position']}, cr {g['consensus_rank']}) V {c['value_vs_expected_slot']} N {c['need_fit_score']} P {c['positional_value_score']} T {c['trade_surplus_impact']} -> {g['pick_score']} {g['pick_grade']} w {g['round_pick_weight']} dup -{g['duplicate_position_penalty']} caps {[x['rule'] for x in g['caps_applied']]}")
        for f in g['flags']: print('       flag:', f)
    return res

show('DAL balanced needs', 'DAL', [{'overall':16,'player':'Kelley Jones'},{'overall':43,'player':'Will Heldt'},{'overall':121,'player':'Ben Roberts'},{'overall':239,'player':'Trell Harris'}])
show('DAL BPA board order', 'DAL', [{'overall':16,'player':'Zereoue Williams'},{'overall':43,'player':'Ryan Coleman-Williams'},{'overall':121,'player':'Drew Azzopardi'},{'overall':239,'player':'Trell Harris'}])
show('PIT balanced needs', 'PIT', [{'overall':22,'player':'Trinidad Chambliss'},{'overall':53,'player':'Jaylen McClain'},{'overall':78,'player':'DJ McKinney'},{'overall':86,'player':'Bray Hubbard'},{'overall':149,'player':'Conner Weigman'},{'overall':191,'player':'Collin Dixon'},{'overall':201,'player':'Adon Shuler'},{'overall':222,'player':'Drew Bobo'},{'overall':243,"player":"Jay'Vion Cole"}])
