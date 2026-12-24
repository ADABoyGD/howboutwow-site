import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
import json,re
ROUNDW={'first':1,'second':2,'third':3,'fourth':4,'fifth':5,'sixth':6,'seventh':7}
RW='first|second|third|fourth|fifth|sixth|seventh'
NUMW={'a':1,'one':1,'two':2,'three':3,'four':4,'five':5}

def split_sides(text):
    t=text.strip().rstrip('.')
    m=re.search(r"\btraded\b(.*?)\b(?:in exchange for|for)\b(.*)$",t)
    if not m: return None
    gave,got=m.groups()
    # remove 'to <team>' at end of gave
    gave=re.sub(r"\s+to\s+(the )?(Arizona|Atlanta|Baltimore|Buffalo|Carolina|Chicago|Cincinnati|Cleveland|Dallas|Denver|Detroit|Green Bay|Houston|Indianapolis|Jacksonville|Kansas City|Las Vegas|Oakland|LA Chargers|LA Rams|Los Angeles Chargers|Los Angeles Rams|Miami|Minnesota|New England|New Orleans|NY Giants|NY Jets|Philadelphia|Pittsburgh|San Francisco|Seattle|Tampa Bay|Tennessee|Washington)\s*$","",gave.strip())
    return gave.strip(), got.strip()

def parse_side(side, year):
    """Return list of assets: dicts with kind cur/fut/player."""
    assets=[]
    s=re.sub(r"-\s+round","-round",side)
    s=re.sub(r"\b("+RW+r")-(?=\s*(?:,|and))", r"\1", s)
    # players: position abbrev followed by capitalized name, possibly with periods
    # We'll find player mentions first
    players=[]
    for pm in re.finditer(r"\b(QB|RB|WR|TE|OT|OG|T|G|C|OL|DE|DT|DL|LB|OLB|ILB|CB|S|FS|SS|K|P|EDGE|FB|LS)\s+([A-Z][\w'.\-]*(?:\s+[A-Z][\w'.\-]*)*)", s):
        players.append(pm.group(0))
    for p in players:
        assets.append({'kind':'player','desc':p})
        s=s.replace(p,' ',1)
    # parenthetical overall numbers: associate with preceding selection phrase
    # Tokenize by scanning selection phrases
    # phrase: [count] [year] round[-, and round]... [- ]round selection(s) [(nums overall)]
    phrase_re=re.compile(r"(?:(?P<count>a|one|two|three|four|five)\s+)?(?:(?P<yr>20\d\d)\s+)?(?P<rounds>(?:"+RW+r")(?:(?:\s*,\s*|\s*-?\s*and\s+|\s*,?\s*or\s+)(?:(?:a|one|two|three)\s+)?(?:"+RW+r"))*)[- ]round\s+(?:draft\s+)?selections?(?P<nums>\s*\([^)]*\))?")
    for m in phrase_re.finditer(s):
        rounds=[ROUNDW[w] for w in re.findall(RW,m.group('rounds'))]
        cnt=NUMW.get(m.group('count') or 'a',1)
        if len(rounds)==1 and cnt>1:
            rounds=rounds*cnt
        else:
            rr=m.group('rounds')
            parts=re.split(r"\s*,\s*|\s+and\s+", rr)
            exp=[]
            for p in parts:
                p=p.strip()
                mm=re.match(r"(?:(a|one|two|three)\s+)?("+RW+r")", p)
                if mm:
                    exp += [ROUNDW[mm.group(2)]]*NUMW.get(mm.group(1) or 'a',1)
            if exp: rounds=exp
        m_end=m.end()
        yr=int(m.group('yr')) if m.group('yr') else year
        nums=[]
        if m.group('nums'):
            nums=[int(n) for n in re.findall(r"(\d+)(?:st|nd|rd|th)",m.group('nums'))]
        if yr==year:
            assets.append({'kind':'cur','rounds':rounds,'overall':nums,'raw':m.group(0)})
        else:
            assets.append({'kind':'fut','year':yr,'rounds':rounds,'raw':m.group(0)})
    nums_all=[]
    for pm in re.finditer(r"\(([^()]*)\)",s):
        grp=pm.group(1)
        if re.fullmatch(r"\s*\d+(?:st|nd|rd|th)?(?:\s*(?:,\s*and|,|and)\s*\d+(?:st|nd|rd|th)?)*(?:\s+overall)?\.?\s*",grp):
            nums_all+=[int(n) for n in re.findall(r"\d+",grp)]
    cur_rounds=[r for z in assets if z['kind']=='cur' for r in z['rounds']]
    if len(nums_all)==len(cur_rounds):
        k=0
        for z in assets:
            if z['kind']=='cur':
                z['overall']=sorted(nums_all[k:k+len(z['rounds'])]); k+=len(z['rounds'])
    else:
        for z in assets:
            if z['kind']=='cur': z['overall_unassigned']=nums_all
    return assets

if __name__=='__main__':
    d=json.load(open(_DC_ROOT+'/raw/gm/trades_classified.json'))
    D=[x for x in d if x['when']=='D']
    out=[]
    for i,x in enumerate(D):
        sp=split_sides(x['text'])
        if not sp:
            print('NOSPLIT',i,x['text']); continue
        a=parse_side(sp[0],x['year']); b=parse_side(sp[1],x['year'])
        rec=dict(idx=i,year=x['year'],pick=x['pick'],A=x['A'],B=x['B'],text=x['text'],A_assets=a,B_assets=b,type=x['type'])
        out.append(rec)
        # sanity: current picks should have overall numbers equal to count
        for side in (a,b):
            for z in side:
                if z['kind']=='cur' and len(z['overall'])!=len(z['rounds']):
                    print('NUMMISMATCH',i,x['year'],z,'|',x['text'])
        if not a or not b:
            print('EMPTYSIDE',i,x['text'],a,b)
    json.dump(out,open(_DC_ROOT+'/raw/trades/draft_day_trades_2020_2026_parsed.json','w'),indent=1)
    print('parsed',len(out))
