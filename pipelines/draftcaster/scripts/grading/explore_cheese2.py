import sys, json; sys.path.insert(0,'scripts/grading')
from calib_lib import *
from grading_engine import *
C=load_board('data/consensus_board_2027.json')
rows, tc, info = calibrate(C)
order=sorted(rows,key=lambda r:(r['expected_draft_slot'], r['consensus_rank']))
for i,r in enumerate(order,1): r['slot_order']=i
G=Grader(rows, json.load(open('data/draft_picks_2027.json')), json.load(open('data/team_needs_2027.json')))
exec(open('scripts/grading/show_fn.py').read())
P=lambda o,n,**k: dict(overall=o, player=n, **k)
show('DAL ordinary','DAL',[P(16,'Kelley Jones'),P(43,'Ryan Coleman-Williams'),P(121,'Drew Azzopardi'),P(239,'Trell Harris')])
show('DAL cheese fallen BPA late','DAL',[P(16,'Kelley Jones'),P(43,'Ryan Coleman-Williams'),P(121,'Clev Lubin'),P(239,'Carter Smith')])
show('DAL cheese nonneed capped late','DAL',[P(16,'Kelley Jones'),P(43,'Ryan Coleman-Williams'),P(121,'Luke Reynolds'),P(239,'Kewan Lacy')])
show('DAL strong','DAL',[P(16,'Boubacar Traore'),P(43,'Zabien Brown'),P(121,'Ben Roberts'),P(239,'Trell Harris')])
