import re,json,collections
YRS=range(2020,2027)
def g(l,k):
    m=re.search(r'\|\s*'+k+r'\s*=\s*([^|}]+)',l); return m.group(1).strip() if m else None
def clean(s):
    s=re.sub(r'<ref[^>]*/>','',s)
    s=re.sub(r'<ref.*?</ref>','',s,flags=re.S)
    s=re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]',r'\1',s)
    s=re.sub(r'\{\{[^}]*\}\}','',s)
    s=s.replace("'''",'')
    return re.sub(r'\s+',' ',s).strip()
picks=[];trades={}
for y in YRS:
    w=open(f'draft_{y}.wiki').read()
    for l in w.split('\n'):
        if '{{NFLDraft-row' not in l or 'undrafted=yes' in l: continue
        if False: print(y, repr(l[:300])); continue
        picks.append(dict(year=y,round=int(g(l,'round')),pick=int(re.search(r'picknum=[^0-9]*(\d+)',l).group(1)),team=g(l,'team'),player=(g(l,'first') or '')+' '+(g(l,'last') or ''),pos=g(l,'position'),college=g(l,'college'),note=l))
    # trade texts
    for m in re.finditer(r"'''No\.\s*(\d+)\s*:?(.*?)'''(.*?)\|group",w,re.S):
        pk=int(m.group(1)); head=clean(m.group(2)); body=clean(m.group(3))
        trades.setdefault(y,{})[pk]=dict(head=head,body=body)
json.dump(picks,open('picks_all.json','w'),indent=0)
json.dump(trades,open('trade_texts.json','w'),indent=1)
print(len(picks), {y:len(trades[y]) for y in trades})
