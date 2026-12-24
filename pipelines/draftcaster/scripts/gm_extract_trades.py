import json,re,collections
t=json.load(open('trade_texts.json'))
TEAM=r"(?:Arizona|Atlanta|Baltimore|Buffalo|Carolina|Chicago|Cincinnati|Cleveland|Dallas|Denver|Detroit|Green Bay|Houston|Indianapolis|Jacksonville|Kansas City|(?:Las Vegas|Oakland)|LA Chargers|LA Rams|Los Angeles Chargers|Los Angeles Rams|Miami|Minnesota|New England|New Orleans|NY Giants|NY Jets|Philadelphia|Pittsburgh|San Francisco|Seattle|Tampa Bay|Tennessee|Washington)"
pat=re.compile(r"((?:The )?"+TEAM+r")\s*(?:→|->)\s*((?:The )?"+TEAM+r")\s*\((PD|D)\)\.?\s*(.*?)(?=(?:<br\s*/?>|$))")
units=[]
for y in t:
    for k,v in sorted(t[y].items(),key=lambda x:int(x[0])):
        b=(v['head']+' '+v['body']).replace('<br />','<br>').replace('<br/>','<br>')
        for m in pat.finditer(b):
            a,c,when,txt=m.groups()
            units.append(dict(year=int(y),pick=int(k),frm=a.replace('The ','').strip(),to=c.replace('The ','').strip(),when=when,text=txt.strip()))
# dedupe by text
seen=set();uniq=[]
for u in units:
    if u['text'].startswith('See ') or not u['text']:
        continue
    key=(u['year'],u['frm'],u['to'],u['when'],u['text'])
    if key in seen: continue
    seen.add(key); uniq.append(u)
json.dump(uniq,open('trade_units.json','w'),indent=1)
print(len(units),len(uniq),collections.Counter((u['year'],u['when']) for u in uniq))
# check coverage: picks with (D) headers but no unit
