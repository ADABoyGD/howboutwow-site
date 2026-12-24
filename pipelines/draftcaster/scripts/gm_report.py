import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
import json
d=json.load(open(_DC_ROOT+'/data/gm_tendencies_2027.json'))
T={t['abbr']:t for t in d['teams']}
def P(ab,k): return T[ab]['simulator_parameters'][k]
def W(ab): return T[ab]['window_stats']
def yrs(ab):
    y=W(ab)['years']; return f"{y[0]}-{y[-1]}"
def base(ab): return ' (team baseline)' if 'baseline' in T[ab]['stats_window'] else ''
def row(ab):
    w=W(ab); t=T[ab]
    return f"| {t['team']} | {t['gm']} | {yrs(ab)}{base(ab)} | {w['draft_day_trades']} | {w['draft_day_trades_per_draft']} | {w['draft_day_trade_ups']} | {w['draft_day_trade_downs'] + w['draft_day_deferred_to_future']} | {w['r1_trade_ups']} | {w['r1_trade_downs']} | {P(ab,'trade_aggressiveness')} | {P(ab,'trade_up_vs_down_bias'):+d} |"
H="| Team | GM | Window | Draft-day trades | Per draft | Up | Down (incl. deferred) | R1 up | R1 down | Aggressiveness | Up/down bias |\n|---|---|---|---|---|---|---|---|---|---|---|"
agg=sorted(T,key=lambda a:(-W(a)['draft_day_trades_per_draft']))
uprate=sorted(T,key=lambda a:(-(W(a)['draft_day_trade_ups']/W(a)['drafts_in_window']),-P(a,'trade_up_vs_down_bias')))
dns=sorted(T,key=lambda a:(P(a,'trade_up_vs_down_bias'),-W(a)['draft_day_trade_downs']))
def tshare(a):
    w=W(a); g=w['r1_r3_by_group']; return (g['OL']+g['DL_EDGE'])/w['r1_r3_picks']
def sshare(a):
    w=W(a); g=w['r1_r3_by_group']; return (g['WR']+g['RB']+g['TE'])/w['r1_r3_picks']
tr=sorted(T,key=lambda a:-tshare(a))
L=[]
A=L.append
A('# 2027 NFL Draft: GM Personality and Tendency Database (32 Teams)')
A('')
A('As of Saturday, December 19, 2026. Built for CPU drafting and trading behavior in the mock draft simulator.')
A('')
A('## How it was built')
A('')
A('- Draft and trade data: Wikipedia 2020-2026 NFL draft pages. Every pick and every trade tagged (D) for draft day was parsed, and pre-draft trades (PD) were counted separately. Pro-Football-Reference refused automated requests (HTTP 403), so Wikipedia logs were the primary source.')
A('- GM verification: Deepfield NFL coach and GM tracker (as of Dec 19, 2026, 6:38 PM ET), cross-checked with the NFL.com 2026 hiring tracker, ESPN, Colts Wire, Bleacher Report, and Patriots sources.')
A('- Athleticism: RAS.football team pages for 2020-2026 (Kent Lee Platte RAS), joined to picks by year and overall pick.')
A('- Schools: current conference from the Wikipedia FBS programs list. Power 4 = SEC, Big Ten, Big 12, ACC, plus Notre Dame.')
A('- QB urgency: the four team-need sources in the Profiler team needs tracker (read only).')
A('- Window: drafts run by the current GM with the current team. If the GM has run fewer than 2 drafts, the team 5-year baseline (2022-2026) is used and labeled.')
A('')
A('## GM changes and special situations')
A('')
A('- Indianapolis: GM Chris Ballard was fired Oct 19, 2026. Assistant GM Ed Dodds is overseeing personnel for the rest of the season, but the club has not formally named an interim GM and plans a permanent GM search. Uses the Colts 2022-2026 baseline.')
A('- Minnesota: GM Kwesi Adofo-Mensah was fired Jan 30, 2026, interim GM Rob Brzezinski ran the 2026 draft, and Nolan Teasley was hired June 1, 2026. Teasley has not run a Vikings draft, so the 2022-2026 baseline is used.')
A('- Miami: Jon-Eric Sullivan (hired Jan 9, 2026) has run 1 draft. Atlanta: Ian Cunningham (hired Jan 29, 2026) has run 1 draft. Both use the 2022-2026 baseline.')
A('- New 2025 GMs with 2 drafts each: Jacksonville (James Gladstone), Las Vegas (John Spytek), NY Jets (Darren Mougey), Tennessee (Mike Borgonzi).')
A('- New England: Eliot Wolf is EVP of player personnel and the de facto GM. He led the 2024 draft before his formal title (May 11, 2024).')
A('- Dallas: Jerry Jones is owner, president, and GM with final say. VP of player personnel Will McClay runs the draft board.')
A('- Cincinnati: Duke Tobin is Director of Player Personnel; the Bengals do not use a GM title.')
A('- Pittsburgh: Omar Khan was hired May 25, 2022, after the 2022 draft, so his first draft was 2023.')
A('')
A('## Most active draft-day traders')
A('')
A(H)
for a in agg[:8]: A(row(a))
A('')
A('## Biggest trade-up GMs (by draft-day trade-ups per draft)')
A('')
A(H)
for a in uprate[:6]: A(row(a))
A('')
A('Top 3 by trade-up rate: '+', '.join(f"{T[a]['gm']} ({T[a]['abbr']}, {round(W(a)['draft_day_trade_ups']/W(a)['drafts_in_window'],2)} up per draft, {W(a)['draft_day_trade_ups']} up vs {W(a)['draft_day_trade_downs']} down)" for a in uprate[:3])+'. Houston has the most trade-ups by volume (19). Mickey Loomis (NO) has the strongest trade-up bias (+40: 8 up, 0 down) on lower volume.')
A('')
A('## Biggest trade-down GMs (by up/down bias)')
A('')
A(H)
for a in dns[:6]: A(row(a))
A('')
A('Top 3 trade-down GMs: '+', '.join(f"{T[a]['gm']} ({T[a]['abbr']}, bias {P(a,'trade_up_vs_down_bias'):+d})" for a in dns[:3])+'. Indianapolis is a team baseline with the GM seat open, so among sitting GMs the top trade-down names are Ossenfort, Beane, and Poles.')
A('')
A('Note: Howie Roseman (PHI) is the busiest trader in the league (33 draft-day trades in 7 drafts) and leads the league in Round 1 trade-ups (5 up, 0 down), but overall he trades down more than up because of Days 2 and 3 moves. Kansas City is the other Round 1 trade-up team (3 up, 1 down).')
A('')
A('## Trench builders vs. skill and back-seven builders')
A('')
A('Trench share = OL + DL/EDGE share of Rounds 1-3 picks in the window. League R1-R3 trench share 2020-2026: 39.6%. Small windows (7 to 10 R1-R3 picks) swing more.')
A('')
A('| Team | GM | R1-R3 picks | OL | DL/EDGE | Trench share | Trench priority | WR+RB+TE share |\n|---|---|---|---|---|---|---|---|')
for a in tr[:5]+['...']+tr[-5:]:
    if a=='...': A('| ... | | | | | | | |'); continue
    w=W(a); g=w['r1_r3_by_group']
    A(f"| {T[a]['team']} | {T[a]['gm']}{' (baseline)' if base(a) else ''} | {w['r1_r3_picks']} | {g['OL']} | {g['DL_EDGE']} | {round(tshare(a)*100)}% | {P(a,'trench_priority')} | {round(sshare(a)*100)}% |")
A('')
for ab,title in (('DAL','Cowboys'),('PIT','Steelers')):
    t=T[ab]; w=W(ab); p=t['simulator_parameters']
    A(f'## {title} profile')
    A('')
    A(f"**{t['gm']}**, {t['gm_title']}, hired {t['hired']}. Drafts run with team through 2026: {t['drafts_run_with_team_through_2026']} (stats window {yrs(ab)}). {t['decision_maker_note']}")
    A('')
    for s in t['verified_tendencies']: A('- '+s.replace('1 trade-ups','1 trade-up'))
    A('- Round 1 picks: '+'; '.join(w['r1_positions'])+'.')
    if ab=='DAL':
        A('- Trade notes: traded back in Round 1 on draft day in 2021 (No. 10 to 12), 2024 (No. 24 to 29), and 2026 (No. 20 to 23), and traded up one spot in 2026 (No. 12 to 11 for Caleb Downs). Also acquired LB Dee Winters from San Francisco for a 2026 fifth-round pick.')
    else:
        A('- Trade notes: no Round 1 draft-day trades under Khan. Day 2 and 3 moves: down in 2023 (R3) and 2025 (R5), and in 2026 up twice (R2 and R3) plus down once (R5). All 4 Round 1 picks under Khan were trench players (3 OL, 1 DT).')
    A('')
    A(f"Sliders: aggressiveness {p['trade_aggressiveness']}, up/down bias {p['trade_up_vs_down_bias']:+d}, BPA proxy {p['bpa_vs_need_bias']}, trench priority {p['trench_priority']}, QB urgency {p['qb_urgency_2027']}, athletic threshold {p['athletic_threshold_weight']}. Archetype: {p['archetype_label']}.")
    A('')
A('## All 32 teams: simulator sliders')
A('')
A('| Team | GM | Drafts run thru 2026 | Agg | Up/down | BPA proxy | Trench | QB urgency | Athletic | Archetype |\n|---|---|---|---|---|---|---|---|---|---|')
for a in sorted(T,key=lambda a:T[a]['team']):
    t=T[a]
    A(f"| {t['team']} | {t['gm']} | {t['drafts_run_with_team_through_2026']} | {P(a,'trade_aggressiveness')} | {P(a,'trade_up_vs_down_bias'):+d} | {P(a,'bpa_vs_need_bias')} | {P(a,'trench_priority')} | {P(a,'qb_urgency_2027')} | {P(a,'athletic_threshold_weight')} | {P(a,'archetype_label')} |")
A('')
A('## Slider formulas')
A('')
for k,v in d['metadata']['parameter_formulas'].items(): A(f'- **{k}**: {v}')
A('')
A('## Files')
A('')
A('- data/gm_tendencies_2027.json: metadata, sources, formulas, and all 32 profiles with raw counts and draft-day trade logs.')
A('- data/gm_tendencies_2027.csv: flat table of all 32 teams.')
A('- raw/gm/: source snapshots and parsed picks, trades, and RAS data. scripts/gm_*.py: rebuild scripts.')
A('')
open(_DC_ROOT+'/reports/gm_tendencies_summary_2027.md','w').write('\n'.join(L)+'\n')
print('ok')
