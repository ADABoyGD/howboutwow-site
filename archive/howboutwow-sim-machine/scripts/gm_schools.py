import json,re,collections
w=json.load(open('fbs_programs.json'))['parse']['wikitext']
rows=w.split('\n|-')
prog={}
for r in rows[1:]:
    cells=[c.strip() for c in r.split('\n|') if c.strip() and not c.strip().startswith('}')]
    if len(cells)<6: continue
    def nm(c):
        c=re.sub(r'\{\{[^}]*\}\}','',c)
        m=re.findall(r'\[\[([^\]|]+)(?:\|([^\]]+))?\]\]',c)
        if m: return m[0][0], (m[0][1] or m[0][0])
        return c,c
    full,short=nm(cells[0]); _,conf=nm(cells[5])
    prog[short]=dict(full=full,conf=conf)
json.dump(prog,open('fbs_programs.json.parsed','w'),indent=0)
print(len(prog), collections.Counter(v['conf'] for v in prog.values()))
