# per-second speaker (lip activity) vs on-screen layout for a short's pieces
import json,sys,numpy as np
from spk import who
meta=json.load(open(sys.argv[1])); rows=[]; bad=[]
for off,d,p0,p1,lay in meta['segs']:
    t=p0
    while t<p1-0.05:
        e=min(p1,t+1.0); w,n,g=who(t,e)
        vis={'nb':'NB only','gd':'GD only','snb':'NB top+GD','sgd':'GD top+NB'}[lay]
        ok = not ((w=='N' and lay=='gd') or (w=='G' and lay=='nb'))
        rows.append((round(off+t-p0,1),round(t,1),w,round(float(n),2) if n==n else None,round(float(g),2) if g==g else None,vis,ok))
        if not ok: bad.append(rows[-1])
        t=e
print('short_t src_t speaker(lips) nb_act gd_act on_screen ok')
for r in rows: print(*r)
print('VIOLATIONS',bad)
