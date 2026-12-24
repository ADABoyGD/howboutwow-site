import sys, json; sys.path.insert(0,'scripts/grading')
from calib_lib import *
C=load_board('data/consensus_board_2027.json')
rows, tc, info = calibrate(C)
order=sorted(rows,key=lambda r:(r['expected_draft_slot'], r['consensus_rank']))
for i,r in enumerate(order,1):
    r['slot_order']=i
json.dump([{k:r[k] for k in ('slot_order','consensus_rank','name','position','expected_draft_slot','slot_sd')} for r in order], open('scripts/grading/order.json','w'))
for r in order[:100]:
    print(r['slot_order'], r['name'][:22], r['position'], round(r['expected_draft_slot'],1), 'cr',r['consensus_rank'])
