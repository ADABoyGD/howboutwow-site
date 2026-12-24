import json,re,collections
ABBR={'Arizona':'ARI','Atlanta':'ATL','Baltimore':'BAL','Buffalo':'BUF','Carolina':'CAR','Chicago':'CHI','Cincinnati':'CIN','Cleveland':'CLE','Dallas':'DAL','Denver':'DEN','Detroit':'DET','Green Bay':'GB','Houston':'HOU','Indianapolis':'IND','Jacksonville':'JAX','Kansas City':'KC','Las Vegas':'LV','Oakland':'LV','LA Chargers':'LAC','Los Angeles Chargers':'LAC','LA Rams':'LAR','Los Angeles Rams':'LAR','Miami':'MIA','Minnesota':'MIN','New England':'NE','New Orleans':'NO','NY Giants':'NYG','NY Jets':'NYJ','Philadelphia':'PHI','Pittsburgh':'PIT','San Francisco':'SF','Seattle':'SEA','Tampa Bay':'TB','Tennessee':'TEN','Washington':'WAS'}
def norm(n):
    return ABBR.get(n.replace('The ','').strip(), n)
ROUNDW='first|second|third|fourth|fifth|sixth|seventh'
ORDER={w:i+1 for i,w in enumerate(ROUNDW.split('|'))}
SEL=re.compile(r"((?:\d{4})\s+)?((?:"+ROUNDW+r")(?:(?:\s*,\s*|\s*-?\s*and\s+|\s*-\s*)(?:"+ROUNDW+r"))*)[- ]round")
def assets(side,year):
    cur=[];fut=[]
    for m in SEL.finditer(side):
        yr=m.group(1); rounds=re.findall(ROUNDW,m.group(2))
        isfut = yr is not None and int(yr.strip())!=year
        (fut if isfut else cur).extend(rounds)
    players=re.findall(r"\b(QB|RB|WR|TE|OT|OG|T|G|C|OL|DE|DT|DL|LB|OLB|ILB|CB|S|FS|SS|K|P|EDGE|FB|LS)\s+[A-Z]",side)
    nums=[]
    for pm in re.finditer(r"\(([^()]*)\)",side):
        grp=pm.group(1)
        if re.fullmatch(r"\s*\d+(?:st|nd|rd|th)?(?:\s*(?:,\s*and|,|and)\s*\d+(?:st|nd|rd|th)?)*(?:\s+overall)?\.?\s*",grp):
            nums+=[int(n) for n in re.findall(r"(\d+)(?:st|nd|rd|th)",grp)]
    return cur,fut,players,sorted(nums)
def classify(x):
    t=x['text']; y=x['year']
    m=re.search(r"\btraded\b(.*?)\bto\b(.*?)\b(?:in exchange for|for)\b(.*)",t)
    if m: gave,recv,got=m.groups()
    else:
        m=re.search(r"\btraded\b(.*?)\b(?:in exchange for|for)\b(.*)",t)
        if not m: return None
        gave,got=m.groups()
    A=norm(x['frm']); B=norm(x['to'])
    a_cur,a_fut,a_pl,a_ov=assets(gave,y)
    b_cur,b_fut,b_pl,b_ov=assets(got,y)
    r=dict(year=y,pick=x['pick'],when=x['when'],A=A,B=B,text=t,A_gave_cur_rounds=a_cur,B_gave_cur_rounds=b_cur,A_gave_future_rounds=a_fut,B_gave_future_rounds=b_fut,A_gave_players=len(a_pl),B_gave_players=len(b_pl),A_cur_overall=a_ov,B_cur_overall=b_ov)
    if a_pl or b_pl:
        r['type']='pick_for_player'; r['up']=r['down']=None
        # who acquired the player
        r['player_buyer']=A if b_pl else B
    elif not (a_cur or a_ov) or not (b_cur or b_ov):
        r['type']='current_for_future_only'; r['up']=r['down']=None
        # team giving current picks and getting only future picks moved out / deferred
        r['deferred_team']=A if a_cur else B
    else:
        oa=min(a_ov) if a_ov else min(ORDER[q] for q in a_cur)*1000
        ob=min(b_ov) if b_ov else min(ORDER[q] for q in b_cur)*1000
        r['best_overall_A_gave']=oa; r['best_overall_B_gave']=ob
        if oa<ob: r['down']=A; r['up']=B
        elif ob<oa: r['down']=B; r['up']=A
        else: r['down']=r['up']=None
        r['type']='move'
        r['traded_pick_round']= 1 if oa<=32 else 2 if oa<=64 else 3 if oa<=100 else 4
        r['involves_R1']= oa<=32
    return r
if __name__=='__main__':
    u=json.load(open('trade_units.json'))
    out=[];bad=[]
    for x in u:
        c=classify(x)
        (out if c else bad).append(c or x)
    json.dump(out,open('trades_classified.json','w'),indent=1)
    print('classified',len(out),'bad',len(bad),bad)
    print(collections.Counter((c['when'],c['type']) for c in out))
