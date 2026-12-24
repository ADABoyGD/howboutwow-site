import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
import json,csv,sys,statistics,collections
sys.path.insert(0,_DC_ROOT+'/raw/gm')
from gm_registry import GM
S=json.load(open('gm_stats.json')); T=S['teams']; LEAGUE_RAS=S['league_avg_ras']
needs={t['abbr']:t for t in json.load(open(_DC_ROOT+'/data/team_needs_2027.json'))['teams']}
NEEDSRC=['nflcom_reuter','pfm','mddb_must_address','drafttek_high_starter_need']
def clamp(x,a,b): return max(a,min(b,x))
def r0(x): return int(round(x))

rows={}
for ab,g in GM.items():
    w=T[ab]['window']; n=w['drafts_in_window']
    rows[ab]=dict(g=g,w=w,n=n)

# league baseline R1-3 trench share across all 2020-2026 picks
picks=json.load(open('picks_enriched.json'))
early=[p for p in picks if p['round']<=3]
LEAGUE_TRENCH=sum(1 for p in early if p['group'] in ('OL','DL_EDGE'))/len(early)

for ab,R in rows.items():
    w=R['w']; n=R['n']
    tpd=w['draft_day_trades_per_draft']
    R['trade_aggressiveness']=r0(clamp(tpd/4.5*100,0,100))
    up=w['draft_day_trade_ups']; dn=w['draft_day_trade_downs']
    moves=up+dn+w['draft_day_deferred_to_future']
    downs=dn+w['draft_day_deferred_to_future']
    bias=50*(up-downs)/moves if moves else 0
    bias*= moves/(moves+2)
    R['trade_up_vs_down_bias']=r0(clamp(bias,-50,50))
    R['bpa_vs_need_bias']=r0(clamp(50+R['trade_up_vs_down_bias'],0,100))
    g=w['r1_r3_share_by_group']
    trench=(g['OL'] or 0)+(g['DL_EDGE'] or 0)
    R['trench_share']=round(trench,3)
    R['trench_priority']=r0(clamp(50+(trench-LEAGUE_TRENCH)*200,0,100))
    R['skill_share']=round((g['WR'] or 0)+(g['RB'] or 0)+(g['TE'] or 0),3)
    # QB urgency
    src=needs[ab]['source_needs']
    rankpts={'listed':[]}
    ranks=[]
    for k in NEEDSRC:
        lst=src.get(k,[])
        ranks.append(lst.index('QB')+1 if 'QB' in lst else None)
    listed=sum(1 for r in ranks if r is not None)
    firsts=sum(1 for r in ranks if r==1)
    R['qb_sources_listing']=listed; R['qb_sources_rank1']=firsts; R['qb_source_ranks']=dict(zip(NEEDSRC,ranks))
    R['qb_urgency_2027']=r0(clamp(5+20*listed+3.75*firsts,0,100))
    R['qb_consensus_top3_rank']=next((x['rank'] for x in needs[ab]['top_3_needs'] if x['position']=='QB'),None)
    # athletic
    if w['avg_ras'] is None: R['athletic_threshold_weight']=None
    else: R['athletic_threshold_weight']=r0(clamp(50+(w['avg_ras']-LEAGUE_RAS)*25,0,100))
    R['power4_share']=w['power4_share_all_picks']
json.dump({ab:{k:v for k,v in R.items() if k not in ('g','w')} for ab,R in rows.items()},open('params_tmp.json','w'),indent=1)
print('league trench share R1-3',round(LEAGUE_TRENCH,3),'league RAS',LEAGUE_RAS)
for ab,R in sorted(rows.items(), key=lambda x:-x[1]['trade_aggressiveness']):
    print(ab, GM[ab]['gm'][:20].ljust(20),'agg',R['trade_aggressiveness'],'bias',R['trade_up_vs_down_bias'],'bpa',R['bpa_vs_need_bias'],'trench',R['trench_priority'],R['trench_share'],'qb',R['qb_urgency_2027'],R['qb_sources_listing'],R['qb_sources_rank1'],'ath',R['athletic_threshold_weight'],R['w']['avg_ras'],'P4',R['power4_share'])

GROUPS=['QB','WR','OL','DL_EDGE','DB','LB','RB','TE']
GLABEL={'QB':'QB','WR':'WR','OL':'OL','DL_EDGE':'DL/EDGE','DB':'CB/S','LB':'LB','RB':'RB','TE':'TE'}
def archetype(ab,R):
    w=R['w']; agg=R['trade_aggressiveness']; bias=R['trade_up_vs_down_bias']; tr=R['trench_priority']; ath=R['athletic_threshold_weight']; qb=R['qb_urgency_2027']
    r1u=w['r1_trade_ups']; r1d=w['r1_trade_downs']
    tags=[]
    if agg>=60: act='Aggressive Trader'
    elif agg>=35: act='Active Trader'
    elif agg>=20: act='Selective Trader'
    else: act='Stay-Put Drafter'
    if bias>=15: d='Trade-Up Hunter'
    elif bias<=-15: d='Trade-Down Accumulator'
    elif r1u>=3 and r1u>r1d: d='Round 1 Trade-Up Specialist'
    else: d='Balanced Mover'
    if tr>=65: b='Trench Builder'
    elif tr<=35: b='Skill and Back-Seven Builder'
    else: b='Balanced Board'
    if ath is not None and ath>=65: tags.append('RAS Lean')
    if qb>=70: tags.append('QB Urgent for 2027')
    if r1u>=3 and r1u>r1d and d!='Round 1 Trade-Up Specialist': tags.append(f'Round 1 Trade-Up Lean ({r1u} up, {r1d} down)')
    label=f"{act} / {d} / {b}"
    if tags: label+=' / '+' / '.join(tags)
    return label

def tendencies(ab,R):
    w=R['w']; out=[]
    n=R['n']
    yrs=f"{w['years'][0]}-{w['years'][-1]}" if n>1 else str(w['years'][0])
    base='team baseline ' if 'baseline' in T[ab]['window_label'] else ''
    out.append(f"Draft-day trades ({base}{yrs}): {w['draft_day_trades']} total, {w['draft_day_trade_ups']} trade-ups, {w['draft_day_trade_downs']} trade-downs, {w['draft_day_trades_per_draft']} per draft.")
    out.append(f"Round 1 draft-day moves: trade-ups {w['r1_trade_ups']}, trade-downs {w['r1_trade_downs']}.")
    g=w['r1_r3_by_group']
    top=sorted(GROUPS,key=lambda k:-g[k])[:3]
    out.append(f"Rounds 1-3 capital ({w['r1_r3_picks']} picks): "+', '.join(f"{GLABEL[k]} {g[k]}" for k in top)+f". Trench (OL + DL/EDGE) share {round(R['trench_share']*100)}% vs league {round(LEAGUE_TRENCH*100)}%.")
    r1=w['r1_by_group']
    early_skill=[f"{GLABEL[k]} {r1[k]}" for k in ('RB','TE','LB') if r1.get(k)]
    out.append("Round 1 RB/TE/LB picks: "+(', '.join(early_skill) if early_skill else 'none')+".")
    out.append(f"School profile: {round((w['power4_share_all_picks'] or 0)*100)}% of all picks from Power 4 schools (league about 84%).")
    if w['avg_ras'] is not None:
        out.append(f"Average RAS of drafted players with a score: {w['avg_ras']} across {w['ras_players_counted']} players (league {LEAGUE_RAS}).")
    q=R['qb_sources_listing']
    out.append(f"QB urgency entering 2027: QB listed as a need by {q} of 4 team-need sources"+(f", ranked No. 1 by {R['qb_sources_rank1']}" if R['qb_sources_rank1'] else '')+".")
    return out

FORMULAS={
 'trade_aggressiveness':"0-100. draft_day_trades_per_draft / 4.5 * 100, clamped to 0-100. 4.5 is just above the league maximum observed (Houston, 4.5 per draft in its window). Counts every trade made during the draft (pick moves, pick-for-player deals, current-for-future deals) as logged on Wikipedia draft pages with the (D) tag.",
 'trade_up_vs_down_bias':"-50 to +50. 50 * (ups - downs_adj) / moves * moves/(moves+2). ups = draft-day trades where the team acquired the earlier current-year pick. downs_adj = draft-day trade-downs + draft-day deals where the team sent current picks for only future picks (deferred). moves = ups + downs_adj. The moves/(moves+2) factor shrinks small samples toward 0. Negative = trade-down lean, positive = trade-up lean.",
 'bpa_vs_need_bias':"0-100 proxy. 50 + trade_up_vs_down_bias, clamped. Rationale: trading down to add picks is the classic value/BPA behavior, while trading up targets a specific player. This is a proxy derived from trade direction, not a direct measure of board philosophy.",
 'trench_priority':"0-100. 50 + (team R1-R3 share of OL + DL/EDGE picks - league R1-R3 trench share) * 200, clamped. League R1-R3 trench share 2020-2026 = "+str(round(LEAGUE_TRENCH,3))+". OL = OT/T/G/C, DL/EDGE = DE/DT/OLB.",
 'qb_urgency_2027':"0-100. 5 + 20 * (number of team-need sources listing QB, 0-4) + 3.75 * (number of those sources ranking QB No. 1), clamped. Sources: NFL.com (Reuter), Pro Football Mania, NFL Mock Draft Database must-address, Drafttek high starter needs, as stored in data/team_needs_2027.json (read only) on 2026-12-19.",
 'athletic_threshold_weight':"0-100. 50 + (team average RAS of drafted players with a RAS - league average RAS) * 25, clamped. RAS from RAS.football team pages by draft year, joined to picks by year and overall pick. League average RAS 2020-2026 = "+str(LEAGUE_RAS)+".",
 'archetype_label':"Rule-based from the sliders. Activity: trade_aggressiveness >=60 Aggressive Trader, >=35 Active Trader, >=20 Selective Trader, else Stay-Put Drafter. Direction: bias >=15 Trade-Up Hunter, <=-15 Trade-Down Accumulator, else Round 1 Trade-Up Specialist if R1 trade-ups >=3 and more than R1 trade-downs, else Balanced Mover. Build: trench_priority >=65 Trench Builder, <=35 Skill and Back-Seven Builder, else Balanced Board. Tags: RAS Lean if athletic_threshold_weight >=65; QB Urgent for 2027 if qb_urgency_2027 >=70; Round 1 Trade-Up Lean if Round 1 draft-day trade-ups >=3 and more than Round 1 trade-downs."
}

def clean_stats(w):
    return {k:v for k,v in w.items()}

teams_out=[]
for ab,R in rows.items():
    g=R['g']; w=R['w']
    params=collections.OrderedDict(
        trade_aggressiveness=R['trade_aggressiveness'],
        trade_up_vs_down_bias=R['trade_up_vs_down_bias'],
        bpa_vs_need_bias=R['bpa_vs_need_bias'],
        trench_priority=R['trench_priority'],
        qb_urgency_2027=R['qb_urgency_2027'],
        athletic_threshold_weight=R['athletic_threshold_weight'],
        archetype_label=archetype(ab,R))
    teams_out.append(collections.OrderedDict(
        team=g['team'], abbr=ab,
        gm=g['gm'], gm_title=g['title'], gm_status=g['status'], hired=g['hired'],
        drafts_run_with_team_through_2026=g['drafts_run_total'], first_draft_with_team=g['first_draft'], drafts_in_stats_window=g['drafts'],
        decision_maker_note=g['decision_note'],
        stats_window=T[ab]['window_label'],
        simulator_parameters=params,
        verified_tendencies=tendencies(ab,R),
        qb_need_inputs=dict(sources_listing_qb=R['qb_sources_listing'], sources_ranking_qb_first=R['qb_sources_rank1'], qb_rank_by_source=R['qb_source_ranks'], consensus_top3_qb_rank=R['qb_consensus_top3_rank']),
        window_stats=clean_stats(w),
        team_2020_2026_stats={k:v for k,v in T[ab]['team_2020_2026'].items() if k!='trade_log_draft_day'},
    ))

meta=collections.OrderedDict(
    title='2027 NFL Draft: 32-Team GM Personality and Tendency Database',
    last_updated='2026-12-19',
    as_of='Saturday, December 19, 2026 (America/Chicago)',
    purpose='Power realistic CPU drafting and trading behavior in a next-gen NFL mock draft simulator.',
    draft_years_covered='2020-2026 NFL Drafts; per-GM metrics use drafts run by the current GM with the current team, or a 2022-2026 team baseline when the GM has run fewer than 2 drafts',
    sources=[
        dict(name='Wikipedia: 2020-2026 NFL draft pages (wikitext via API)', url='https://en.wikipedia.org/wiki/2026_NFL_draft', used_for='Every pick 2020-2026 (team, round, player, position, college) and every trade note tagged (D) draft-day or (PD) pre-draft', snapshot='raw/gm/draft_20XX.wiki'),
        dict(name='Deepfield NFL coach and GM tracker (as of Dec 19, 2026, 6:38 PM ET)', url='https://deepfieldsports.com/coaches', used_for='Current GM, title, and hire date for all 32 teams; Colts interim situation', snapshot='raw/gm/deepfield_coaches.txt'),
        dict(name='NFL.com 2026 coaching and GM tracker', url='https://www.nfl.com/news/nfl-coaching-gm-tracker-latest-news-interviews-developments-2026-hiring-cycle', used_for='2026 GM hires and firings (Miami Sullivan, Atlanta Cunningham, Minnesota Teasley)'),
        dict(name='ESPN: Vikings confident in interim GM Brzezinski leading draft (Apr 17, 2026)', url='https://www.espn.com/nfl/story/_/id/48507157/nfl-minnesota-vikings-2026-draft-interim-gm-brzezinski-kevin-oconnell', used_for='Minnesota 2026 draft run by interim GM Rob Brzezinski'),
        dict(name='Colts Wire: Who is Ed Dodds? (Oct 19, 2026)', url='https://coltswire.usatoday.com/story/sports/nfl/colts/2026/10/19/who-is-ed-dodds-colts-personnel-chris-ballard/92332008007/', used_for='Colts GM vacancy after Ballard firing'),
        dict(name='Bleacher Report: Matt Ryan on Ian Cunningham running Falcons draft (Feb 5, 2026)', url='https://bleacherreport.com/articles/25390308-matt-ryan-reveals-who-will-control-falcons-moves-nfl-draft-free-agency-after-cunningham-hire', used_for='Atlanta decision-maker'),
        dict(name='Patriots.com: Eliot Wolf named EVP of player personnel (May 11, 2024)', url='https://www.patriots.com/news/eliot-wolf-named-executive-vice-president-of-player-personnel', used_for='New England decision-maker'),
        dict(name='NBC Sports Boston: Eliot Wolf final say (Feb 26, 2025)', url='https://www.nbcsportsboston.com/nfl/new-england-patriots/eliot-wolf-mike-vrabel-roster-decisions/690817/', used_for='New England decision-maker'),
        dict(name='RAS.football team pages by draft year (Kent Lee Platte RAS)', url='https://www.ras.football/team?year=2026', used_for='Per-player RAS for 2020-2026 draftees, joined by year and overall pick', snapshot='raw/gm/ras_team_pages.json'),
        dict(name='Wikipedia: List of NCAA Division I FBS football programs', url='https://en.wikipedia.org/wiki/List_of_NCAA_Division_I_FBS_football_programs', used_for='Current conference of each school to classify Power 4 vs Group of 5 vs FCS or lower', snapshot='raw/gm/fbs_programs.json'),
        dict(name='Profiler team needs tracker (read only)', url=_DC_ROOT+'/data/team_needs_2027.json', used_for='QB need inputs for qb_urgency_2027'),
    ],
    definitions=collections.OrderedDict(
        draft_day_trade='A trade tagged (D) on the Wikipedia draft page, meaning it happened during the draft. Pre-draft trades (PD), including trades of future picks or players made weeks or months earlier, are counted separately as predraft_pick_trades.',
        trade_up='In a draft-day pick-for-pick trade, the team that received the earlier of the two best current-year picks exchanged.',
        trade_down='The team that gave away the earlier of the two best current-year picks exchanged.',
        r1_trade='A draft-day pick move where the earliest current-year pick involved was in Round 1 (overall pick 32 or earlier).',
        position_groups='QB; WR; OL (OT, T, G, C); DL/EDGE (DE, DT, OLB); CB/S (CB, S, FS); LB; RB (RB, FB); TE; ST (K, P, LS). Wikipedia lists most edge rushers as DE or OLB.',
        power_4='Schools in the SEC, Big Ten, Big 12, or ACC in the current Wikipedia FBS list, plus Notre Dame. Schools that have since moved conferences are classified by current conference.',
        baseline_rule='If the current GM has run fewer than 2 drafts with the team (Atlanta, Miami, Minnesota, Indianapolis), metrics use the team 5-year baseline 2022-2026 and are labeled that way.',
    ),
    parameter_formulas=FORMULAS,
    caveats=[
        'Small samples: GMs with 2 or 3 drafts (Jacksonville, Las Vegas, NY Jets, Tennessee, Carolina, LA Chargers, New England, Washington) have noisier trade counts.',
        'Trade counts come from Wikipedia trade logs; they were parsed programmatically and spot-checked against the source text for Dallas and Pittsburgh.',
        'Pro-Football-Reference returned HTTP 403 to automated requests, so Wikipedia draft logs were the primary draft and trade source.',
        'bpa_vs_need_bias is a proxy from trade direction.',
        'Indianapolis GM seat is open: GM fired Oct 19, 2026, assistant GM overseeing personnel, permanent GM search planned.',
    ],
)
doc=collections.OrderedDict(metadata=meta, teams=teams_out)
s=json.dumps(doc,indent=1,ensure_ascii=False)
open(_DC_ROOT+'/data/gm_tendencies_2027.json','w').write(s)

# CSV
cols=['team','abbr','gm','gm_title','gm_status','hired','drafts_run_with_team_through_2026','first_draft_with_team','stats_window','window_years','drafts_in_window','total_picks','picks_per_draft','draft_day_trades','draft_day_trades_per_draft','draft_day_trade_ups','draft_day_trade_downs','draft_day_deferred_to_future','draft_day_pick_for_player_trades','r1_trade_ups','r1_trade_downs','predraft_pick_trades','r1_r3_picks','r1_r3_QB','r1_r3_WR','r1_r3_OL','r1_r3_DL_EDGE','r1_r3_CB_S','r1_r3_LB','r1_r3_RB','r1_r3_TE','r1_picks','trench_share_r1_r3','power4_share_all_picks','avg_ras','ras_players_counted','qb_sources_listing','trade_aggressiveness','trade_up_vs_down_bias','bpa_vs_need_bias','trench_priority','qb_urgency_2027','athletic_threshold_weight','archetype_label','decision_maker_note']
with open(_DC_ROOT+'/data/gm_tendencies_2027.csv','w',newline='') as f:
    wr=csv.writer(f); wr.writerow(cols)
    for t in teams_out:
        w=t['window_stats']; p=t['simulator_parameters']; g=w['r1_r3_by_group']
        wr.writerow([t['team'],t['abbr'],t['gm'],t['gm_title'],t['gm_status'],t['hired'],t['drafts_run_with_team_through_2026'],t['first_draft_with_team'] if t['first_draft_with_team'] else 'none',t['stats_window'],f"{w['years'][0]}-{w['years'][-1]}",w['drafts_in_window'],w['total_picks'],w['picks_per_draft'],w['draft_day_trades'],w['draft_day_trades_per_draft'],w['draft_day_trade_ups'],w['draft_day_trade_downs'],w['draft_day_deferred_to_future'],w['draft_day_pick_for_player_trades'],w['r1_trade_ups'],w['r1_trade_downs'],w['predraft_pick_trades'],w['r1_r3_picks'],g['QB'],g['WR'],g['OL'],g['DL_EDGE'],g['DB'],g['LB'],g['RB'],g['TE'],w['r1_picks'],R_:=None or next(r['trench_share'] for a,r in rows.items() if a==t['abbr']),w['power4_share_all_picks'],w['avg_ras'],w['ras_players_counted'],t['qb_need_inputs']['sources_listing_qb'],p['trade_aggressiveness'],p['trade_up_vs_down_bias'],p['bpa_vs_need_bias'],p['trench_priority'],p['qb_urgency_2027'],p['athletic_threshold_weight'],p['archetype_label'],t['decision_maker_note']])
print('written', len(teams_out))
for t in teams_out: print(t['abbr'], t['simulator_parameters']['archetype_label'])
