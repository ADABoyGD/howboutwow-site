import sys, json; sys.path.insert(0,'scripts/grading')
from calib_lib import *
from grading_engine import *
C=load_board('data/consensus_board_2027.json')
rows, tc, info = calibrate(C)
order=sorted(rows,key=lambda r:(r['expected_draft_slot'], r['consensus_rank']))
for i,r in enumerate(order,1): r['slot_order']=i
byname={r['name']:r for r in rows}
G=Grader(rows, json.load(open('data/draft_picks_2027.json')), json.load(open('data/team_needs_2027.json')))
print('pv', G.pv)
print('round weights', {k:round(v,4) for k,v in G.round_pick_weight.items()})

def window(team_picks, pick, taken_by_team, pos=None, n=8):
    taken=set(taken_by_team)
    # players whose slot_order >= pick are roughly available; plus players team passed on
    av=[r for r in order if r['slot_order']>=pick and r['name'] not in taken]
    if pos: av=[r for r in av if r['position']==pos]
    return [(r['slot_order'], r['name'], r['position'], round(r['expected_draft_slot'],1)) for r in av[:n]]

for pk in [16,43,121,239]:
    print('DAL', pk, window(None, pk, []))
for pk in [22,53,78,86,149,191,201,222,243]:
    print('PIT', pk, window(None, pk, []), 'QB:', window(None, pk, [], 'QB', 3))
print('---- position windows')
for pk,pos in [(16,'CB'),(16,'EDGE'),(43,'CB'),(43,'EDGE'),(43,'LB'),(121,'CB'),(121,'LB'),(239,'CB'),(239,'LB'),(53,'CB'),(53,'S'),(78,'CB'),(78,'S'),(86,'S'),(149,'CB'),(149,'S'),(191,'CB'),(222,'S'),(243,'CB')]:
    print(pk,pos, window(None, pk, [], pos, 4))
