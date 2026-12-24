import sys, json; sys.path.insert(0,'scripts/grading')
from calib_lib import *
from grading_engine import *
C=load_board('data/consensus_board_2027.json')
rows, tc, info = calibrate(C)
order=sorted(rows,key=lambda r:(r['expected_draft_slot'], r['consensus_rank']))
for i,r in enumerate(order,1): r['slot_order']=i
G=Grader(rows, json.load(open('data/draft_picks_2027.json')), json.load(open('data/team_needs_2027.json')))
exec(open('scripts/grading/show_fn.py').read())

for so in range(225,258):
    r=order[so-1]
    print(so, r['name'], r['position'], round(r['expected_draft_slot'],1))
