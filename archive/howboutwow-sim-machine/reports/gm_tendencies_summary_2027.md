# 2027 NFL Draft: GM Personality and Tendency Database (32 Teams)

As of Saturday, December 19, 2026. Built for CPU drafting and trading behavior in Draftcaster. The Ultimate NFL Draft Simulator.

## How it was built

- Draft and trade data: Wikipedia 2020-2026 NFL draft pages. Every pick and every trade tagged (D) for draft day was parsed, and pre-draft trades (PD) were counted separately. Pro-Football-Reference refused automated requests (HTTP 403), so Wikipedia logs were the primary source.
- GM verification: Deepfield NFL coach and GM tracker (as of Dec 19, 2026, 6:38 PM ET), cross-checked with the NFL.com 2026 hiring tracker, ESPN, Colts Wire, Bleacher Report, and Patriots sources.
- Athleticism: RAS.football team pages for 2020-2026 (Kent Lee Platte RAS), joined to picks by year and overall pick.
- Schools: current conference from the Wikipedia FBS programs list. Power 4 = SEC, Big Ten, Big 12, ACC, plus Notre Dame.
- QB urgency: the four team-need sources in the Draftcaster team needs tracker (read only).
- Window: drafts run by the current GM with the current team. If the GM has run fewer than 2 drafts, the team 5-year baseline (2022-2026) is used and labeled.

## GM changes and special situations

- Indianapolis: GM Chris Ballard was fired Oct 19, 2026. Assistant GM Ed Dodds is overseeing personnel for the rest of the season, but the club has not formally named an interim GM and plans a permanent GM search. Uses the Colts 2022-2026 baseline.
- Minnesota: GM Kwesi Adofo-Mensah was fired Jan 30, 2026, interim GM Rob Brzezinski ran the 2026 draft, and Nolan Teasley was hired June 1, 2026. Teasley has not run a Vikings draft, so the 2022-2026 baseline is used.
- Miami: Jon-Eric Sullivan (hired Jan 9, 2026) has run 1 draft. Atlanta: Ian Cunningham (hired Jan 29, 2026) has run 1 draft. Both use the 2022-2026 baseline.
- New 2025 GMs with 2 drafts each: Jacksonville (James Gladstone), Las Vegas (John Spytek), NY Jets (Darren Mougey), Tennessee (Mike Borgonzi).
- New England: Eliot Wolf is EVP of player personnel and the de facto GM. He led the 2024 draft before his formal title (May 11, 2024).
- Dallas: Jerry Jones is owner, president, and GM with final say. VP of player personnel Will McClay runs the draft board.
- Cincinnati: Duke Tobin is Director of Player Personnel; the Bengals do not use a GM title.
- Pittsburgh: Omar Khan was hired May 25, 2022, after the 2022 draft, so his first draft was 2023.

## Most active draft-day traders

| Team | GM | Window | Draft-day trades | Per draft | Up | Down (incl. deferred) | R1 up | R1 down | Aggressiveness | Up/down bias |
|---|---|---|---|---|---|---|---|---|---|---|
| Philadelphia Eagles | Howie Roseman | 2020-2026 | 33 | 4.71 | 9 | 19 | 5 | 0 | 100 | -17 |
| Houston Texans | Nick Caserio | 2021-2026 | 27 | 4.5 | 19 | 8 | 2 | 2 | 100 | +19 |
| Las Vegas Raiders | John Spytek | 2025-2026 | 7 | 3.5 | 2 | 4 | 0 | 0 | 78 | -12 |
| Carolina Panthers | Dan Morgan | 2024-2026 | 10 | 3.33 | 6 | 4 | 1 | 0 | 74 | +8 |
| New England Patriots | Eliot Wolf | 2024-2026 | 10 | 3.33 | 3 | 7 | 1 | 0 | 74 | -17 |
| Buffalo Bills | Brandon Beane | 2020-2026 | 22 | 3.14 | 6 | 16 | 2 | 5 | 70 | -21 |
| Minnesota Vikings | Nolan Teasley | 2022-2026 (team baseline) | 15 | 3.0 | 6 | 7 | 2 | 1 | 67 | -3 |
| Detroit Lions | Brad Holmes | 2021-2026 | 17 | 2.83 | 11 | 4 | 2 | 1 | 63 | +21 |

## Biggest trade-up GMs (by draft-day trade-ups per draft)

| Team | GM | Window | Draft-day trades | Per draft | Up | Down (incl. deferred) | R1 up | R1 down | Aggressiveness | Up/down bias |
|---|---|---|---|---|---|---|---|---|---|---|
| Houston Texans | Nick Caserio | 2021-2026 | 27 | 4.5 | 19 | 8 | 2 | 2 | 100 | +19 |
| New York Jets | Darren Mougey | 2025-2026 | 5 | 2.5 | 5 | 0 | 1 | 0 | 56 | +36 |
| Jacksonville Jaguars | James Gladstone | 2025-2026 | 5 | 2.5 | 4 | 1 | 1 | 0 | 56 | +21 |
| Carolina Panthers | Dan Morgan | 2024-2026 | 10 | 3.33 | 6 | 4 | 1 | 0 | 74 | +8 |
| Detroit Lions | Brad Holmes | 2021-2026 | 17 | 2.83 | 11 | 4 | 2 | 1 | 63 | +21 |
| Kansas City Chiefs | Brett Veach | 2020-2026 | 16 | 2.29 | 12 | 3 | 3 | 1 | 51 | +26 |

Top 3 by trade-up rate: Nick Caserio (HOU, 3.17 up per draft, 19 up vs 7 down), Darren Mougey (NYJ, 2.5 up per draft, 5 up vs 0 down), James Gladstone (JAX, 2.0 up per draft, 4 up vs 1 down). Houston has the most trade-ups by volume (19). Mickey Loomis (NO) has the strongest trade-up bias (+40: 8 up, 0 down) on lower volume.

## Biggest trade-down GMs (by up/down bias)

| Team | GM | Window | Draft-day trades | Per draft | Up | Down (incl. deferred) | R1 up | R1 down | Aggressiveness | Up/down bias |
|---|---|---|---|---|---|---|---|---|---|---|
| Arizona Cardinals | Monti Ossenfort | 2023-2026 | 7 | 1.75 | 1 | 6 | 1 | 1 | 39 | -28 |
| Indianapolis Colts | Ed Dodds (interim personnel chief) | 2022-2026 (team baseline) | 10 | 2.0 | 2 | 8 | 0 | 0 | 44 | -25 |
| Buffalo Bills | Brandon Beane | 2020-2026 | 22 | 3.14 | 6 | 16 | 2 | 5 | 70 | -21 |
| Chicago Bears | Ryan Poles | 2022-2026 | 14 | 2.8 | 3 | 9 | 0 | 1 | 62 | -21 |
| Cleveland Browns | Andrew Berry | 2020-2026 | 14 | 2.0 | 4 | 10 | 0 | 2 | 44 | -19 |
| Philadelphia Eagles | Howie Roseman | 2020-2026 | 33 | 4.71 | 9 | 19 | 5 | 0 | 100 | -17 |

Top 3 trade-down GMs: Monti Ossenfort (ARI, bias -28), Ed Dodds (interim personnel chief) (IND, bias -25), Brandon Beane (BUF, bias -21). Indianapolis is a team baseline with the GM seat open, so among sitting GMs the top trade-down names are Ossenfort, Beane, and Poles.

Note: Howie Roseman (PHI) is the busiest trader in the league (33 draft-day trades in 7 drafts) and leads the league in Round 1 trade-ups (5 up, 0 down), but overall he trades down more than up because of Days 2 and 3 moves. Kansas City is the other Round 1 trade-up team (3 up, 1 down).

## Trench builders vs. skill and back-seven builders

Trench share = OL + DL/EDGE share of Rounds 1-3 picks in the window. League R1-R3 trench share 2020-2026: 39.6%. Small windows (7 to 10 R1-R3 picks) swing more.

| Team | GM | R1-R3 picks | OL | DL/EDGE | Trench share | Trench priority | WR+RB+TE share |
|---|---|---|---|---|---|---|---|
| Dallas Cowboys | Jerry Jones | 24 | 4 | 9 | 54% | 79 | 12% |
| Kansas City Chiefs | Brett Veach | 22 | 5 | 6 | 50% | 71 | 18% |
| Los Angeles Chargers | Joe Hortiz | 8 | 2 | 2 | 50% | 71 | 38% |
| New England Patriots | Eliot Wolf | 10 | 4 | 1 | 50% | 71 | 40% |
| Tampa Bay Buccaneers | Jason Licht | 22 | 5 | 6 | 50% | 71 | 23% |
| ... | | | | | | | |
| Green Bay Packers | Brian Gutekunst | 24 | 4 | 3 | 29% | 29 | 42% |
| Houston Texans | Nick Caserio | 21 | 5 | 1 | 29% | 28 | 29% |
| New York Jets | Darren Mougey | 7 | 1 | 1 | 29% | 28 | 43% |
| Indianapolis Colts | Ed Dodds (interim personnel chief) (baseline) | 15 | 2 | 2 | 27% | 24 | 33% |
| Denver Broncos | George Paton | 16 | 1 | 3 | 25% | 21 | 31% |

## Cowboys profile

**Jerry Jones**, Owner / President / General Manager, hired 1989-02-25. Drafts run with team through 2026: 38 (stats window 2020-2026). Jerry Jones holds final say as owner and GM; VP of player personnel Will McClay runs the draft board and scouting process and is a major influence on picks.

- Draft-day trades (2020-2026): 8 total, 3 trade-ups, 3 trade-downs, 1.14 per draft.
- Round 1 draft-day moves: trade-ups 1, trade-downs 3.
- Rounds 1-3 capital (24 picks): DL/EDGE 9, CB/S 5, OL 4. Trench (OL + DL/EDGE) share 54% vs league 40%.
- Round 1 RB/TE/LB picks: LB 1.
- School profile: 75% of all picks from Power 4 schools (league about 84%).
- Average RAS of drafted players with a score: 7.45 across 48 players (league 7.958).
- QB urgency entering 2027: QB listed as a need by 0 of 4 team-need sources.
- Round 1 picks: 2020 #17 CeeDee Lamb (WR); 2021 #12 Micah Parsons (LB); 2022 #24 Tyler Smith (OT); 2023 #26 Mazi Smith (DT); 2024 #29 Tyler Guyton (OT); 2025 #12 Tyler Booker (G); 2026 #11 Caleb Downs (S); 2026 #23 Malachi Lawrence (DE).
- Trade notes: traded back in Round 1 on draft day in 2021 (No. 10 to 12), 2024 (No. 24 to 29), and 2026 (No. 20 to 23), and traded up one spot in 2026 (No. 12 to 11 for Caleb Downs). Also acquired LB Dee Winters from San Francisco for a 2026 fifth-round pick.

Sliders: aggressiveness 25, up/down bias +0, BPA proxy 50, trench priority 79, QB urgency 5, athletic threshold 37. Archetype: Selective Trader / Balanced Mover / Trench Builder.

## Steelers profile

**Omar Khan**, General Manager, hired 2022-05-25. Drafts run with team through 2026: 4 (stats window 2023-2026). Khan was hired shortly after the 2022 draft, succeeding Kevin Colbert, so his first draft was 2023. Khan leads personnel; the Rooney family ownership has final authority.

- Draft-day trades (2023-2026): 5 total, 2 trade-ups, 3 trade-downs, 1.25 per draft.
- Round 1 draft-day moves: trade-ups 0, trade-downs 0.
- Rounds 1-3 capital (15 picks): OL 5, WR 2, DL/EDGE 2. Trench (OL + DL/EDGE) share 47% vs league 40%.
- Round 1 RB/TE/LB picks: none.
- School profile: 90% of all picks from Power 4 schools (league about 84%).
- Average RAS of drafted players with a score: 8.62 across 27 players (league 7.958).
- QB urgency entering 2027: QB listed as a need by 4 of 4 team-need sources, ranked No. 1 by 4.
- Round 1 picks: 2023 #14 Broderick Jones (OT); 2024 #20 Troy Fautanu (OT); 2025 #21 Derrick Harmon (DT); 2026 #21 Max Iheanachor (T).
- Trade notes: no Round 1 draft-day trades under Khan. Day 2 and 3 moves: down in 2023 (R3) and 2025 (R5), and in 2026 up twice (R2 and R3) plus down once (R5). All 4 Round 1 picks under Khan were trench players (3 OL, 1 DT).

Sliders: aggressiveness 28, up/down bias -7, BPA proxy 43, trench priority 64, QB urgency 100, athletic threshold 67. Archetype: Selective Trader / Balanced Mover / Balanced Board / RAS Lean / QB Urgent for 2027.

## All 32 teams: simulator sliders

| Team | GM | Drafts run thru 2026 | Agg | Up/down | BPA proxy | Trench | QB urgency | Athletic | Archetype |
|---|---|---|---|---|---|---|---|---|---|
| Arizona Cardinals | Monti Ossenfort | 4 | 39 | -28 | 22 | 41 | 96 | 62 | Active Trader / Trade-Down Accumulator / Balanced Board / QB Urgent for 2027 |
| Atlanta Falcons | Ian Cunningham | 1 | 27 | +25 | 75 | 58 | 72 | 49 | Selective Trader / Trade-Up Hunter / Balanced Board / QB Urgent for 2027 |
| Baltimore Ravens | Eric DeCosta | 8 | 29 | -17 | 33 | 59 | 5 | 47 | Selective Trader / Trade-Down Accumulator / Balanced Board |
| Buffalo Bills | Brandon Beane | 9 | 70 | -21 | 29 | 65 | 5 | 47 | Aggressive Trader / Trade-Down Accumulator / Trench Builder |
| Carolina Panthers | Dan Morgan | 3 | 74 | +8 | 58 | 60 | 5 | 32 | Aggressive Trader / Balanced Mover / Balanced Board |
| Chicago Bears | Ryan Poles | 5 | 62 | -21 | 29 | 49 | 5 | 67 | Aggressive Trader / Trade-Down Accumulator / Balanced Board / RAS Lean |
| Cincinnati Bengals | Duke Tobin | 25 | 16 | -7 | 43 | 66 | 5 | 49 | Stay-Put Drafter / Balanced Mover / Trench Builder |
| Cleveland Browns | Andrew Berry | 7 | 44 | -19 | 31 | 46 | 72 | 41 | Active Trader / Trade-Down Accumulator / Balanced Board / QB Urgent for 2027 |
| Dallas Cowboys | Jerry Jones | 38 | 25 | +0 | 50 | 79 | 5 | 37 | Selective Trader / Balanced Mover / Trench Builder |
| Denver Broncos | George Paton | 6 | 59 | -9 | 41 | 21 | 5 | 56 | Active Trader / Balanced Mover / Skill and Back-Seven Builder |
| Detroit Lions | Brad Holmes | 6 | 63 | +21 | 71 | 66 | 5 | 53 | Aggressive Trader / Trade-Up Hunter / Trench Builder |
| Green Bay Packers | Brian Gutekunst | 9 | 35 | +12 | 62 | 29 | 5 | 55 | Active Trader / Balanced Mover / Skill and Back-Seven Builder |
| Houston Texans | Nick Caserio | 6 | 100 | +19 | 69 | 28 | 5 | 36 | Aggressive Trader / Trade-Up Hunter / Skill and Back-Seven Builder |
| Indianapolis Colts | Ed Dodds (interim personnel chief) | 0 | 44 | -25 | 25 | 24 | 100 | 75 | Active Trader / Trade-Down Accumulator / Skill and Back-Seven Builder / RAS Lean / QB Urgent for 2027 |
| Jacksonville Jaguars | James Gladstone | 2 | 56 | +21 | 71 | 57 | 5 | 57 | Active Trader / Trade-Up Hunter / Balanced Board |
| Kansas City Chiefs | Brett Veach | 9 | 51 | +26 | 76 | 71 | 5 | 56 | Active Trader / Trade-Up Hunter / Trench Builder / Round 1 Trade-Up Lean (3 up, 1 down) |
| Las Vegas Raiders | John Spytek | 2 | 78 | -12 | 38 | 60 | 29 | 49 | Aggressive Trader / Balanced Mover / Balanced Board |
| Los Angeles Chargers | Joe Hortiz | 3 | 37 | +7 | 57 | 71 | 5 | 63 | Active Trader / Balanced Mover / Trench Builder |
| Los Angeles Rams | Les Snead | 15 | 48 | -3 | 47 | 55 | 29 | 35 | Active Trader / Balanced Mover / Balanced Board |
| Miami Dolphins | Jon-Eric Sullivan | 1 | 27 | -7 | 43 | 48 | 100 | 53 | Selective Trader / Balanced Mover / Balanced Board / QB Urgent for 2027 |
| Minnesota Vikings | Nolan Teasley | 0 | 67 | -3 | 47 | 51 | 72 | 50 | Aggressive Trader / Balanced Mover / Balanced Board / QB Urgent for 2027 |
| New England Patriots | Eliot Wolf | 3 | 74 | -17 | 33 | 71 | 5 | 53 | Aggressive Trader / Trade-Down Accumulator / Trench Builder |
| New Orleans Saints | Mickey Loomis | 24 | 35 | +40 | 90 | 56 | 25 | 63 | Active Trader / Trade-Up Hunter / Balanced Board |
| New York Giants | Joe Schoen | 5 | 27 | +12 | 62 | 49 | 29 | 55 | Selective Trader / Balanced Mover / Balanced Board |
| New York Jets | Darren Mougey | 2 | 56 | +36 | 86 | 28 | 100 | 71 | Active Trader / Trade-Up Hunter / Skill and Back-Seven Builder / RAS Lean / QB Urgent for 2027 |
| Philadelphia Eagles | Howie Roseman | 11 | 100 | -17 | 33 | 47 | 25 | 69 | Aggressive Trader / Trade-Down Accumulator / Balanced Board / RAS Lean / Round 1 Trade-Up Lean (5 up, 0 down) |
| Pittsburgh Steelers | Omar Khan | 4 | 28 | -7 | 43 | 64 | 100 | 67 | Selective Trader / Balanced Mover / Balanced Board / RAS Lean / QB Urgent for 2027 |
| San Francisco 49ers | John Lynch | 10 | 51 | -7 | 43 | 34 | 5 | 44 | Active Trader / Balanced Mover / Skill and Back-Seven Builder |
| Seattle Seahawks | John Schneider | 17 | 48 | -14 | 36 | 47 | 29 | 49 | Active Trader / Balanced Mover / Balanced Board |
| Tampa Bay Buccaneers | Jason Licht | 13 | 32 | +20 | 70 | 71 | 29 | 49 | Selective Trader / Trade-Up Hunter / Trench Builder |
| Tennessee Titans | Mike Borgonzi | 2 | 44 | +17 | 67 | 37 | 5 | 59 | Active Trader / Trade-Up Hunter / Balanced Board |
| Washington Commanders | Adam Peters | 3 | 7 | -17 | 33 | 31 | 5 | 67 | Stay-Put Drafter / Trade-Down Accumulator / Skill and Back-Seven Builder / RAS Lean |

## Slider formulas

- **trade_aggressiveness**: 0-100. draft_day_trades_per_draft / 4.5 * 100, clamped to 0-100. 4.5 is just above the league maximum observed (Houston, 4.5 per draft in its window). Counts every trade made during the draft (pick moves, pick-for-player deals, current-for-future deals) as logged on Wikipedia draft pages with the (D) tag.
- **trade_up_vs_down_bias**: -50 to +50. 50 * (ups - downs_adj) / moves * moves/(moves+2). ups = draft-day trades where the team acquired the earlier current-year pick. downs_adj = draft-day trade-downs + draft-day deals where the team sent current picks for only future picks (deferred). moves = ups + downs_adj. The moves/(moves+2) factor shrinks small samples toward 0. Negative = trade-down lean, positive = trade-up lean.
- **bpa_vs_need_bias**: 0-100 proxy. 50 + trade_up_vs_down_bias, clamped. Rationale: trading down to add picks is the classic value/BPA behavior, while trading up targets a specific player. This is a proxy derived from trade direction, not a direct measure of board philosophy.
- **trench_priority**: 0-100. 50 + (team R1-R3 share of OL + DL/EDGE picks - league R1-R3 trench share) * 200, clamped. League R1-R3 trench share 2020-2026 = 0.396. OL = OT/T/G/C, DL/EDGE = DE/DT/OLB.
- **qb_urgency_2027**: 0-100. 5 + 20 * (number of team-need sources listing QB, 0-4) + 3.75 * (number of those sources ranking QB No. 1), clamped. Sources: NFL.com (Reuter), Pro Football Mania, NFL Mock Draft Database must-address, Drafttek high starter needs, as stored in data/team_needs_2027.json (read only) on 2026-12-19.
- **athletic_threshold_weight**: 0-100. 50 + (team average RAS of drafted players with a RAS - league average RAS) * 25, clamped. RAS from RAS.football team pages by draft year, joined to picks by year and overall pick. League average RAS 2020-2026 = 7.958.
- **archetype_label**: Rule-based from the sliders. Activity: trade_aggressiveness >=60 Aggressive Trader, >=35 Active Trader, >=20 Selective Trader, else Stay-Put Drafter. Direction: bias >=15 Trade-Up Hunter, <=-15 Trade-Down Accumulator, else Round 1 Trade-Up Specialist if R1 trade-ups >=3 and more than R1 trade-downs, else Balanced Mover. Build: trench_priority >=65 Trench Builder, <=35 Skill and Back-Seven Builder, else Balanced Board. Tags: RAS Lean if athletic_threshold_weight >=65; QB Urgent for 2027 if qb_urgency_2027 >=70; Round 1 Trade-Up Lean if Round 1 draft-day trade-ups >=3 and more than Round 1 trade-downs.

## Files

- data/gm_tendencies_2027.json: metadata, sources, formulas, and all 32 profiles with raw counts and draft-day trade logs.
- data/gm_tendencies_2027.csv: flat table of all 32 teams.
- raw/gm/: source snapshots and parsed picks, trades, and RAS data. scripts/gm_*.py: rebuild scripts.

