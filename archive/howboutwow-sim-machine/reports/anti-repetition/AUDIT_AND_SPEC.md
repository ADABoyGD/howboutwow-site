# Draftcaster Anti-Repetition Audit and Engine Spec
Built Sunday, December 20, 2026 (America/Chicago). Prototype files: patched_game.html and patched_data.json in this folder. Baselines: live howboutwow-site main (public/mock-draft/game.html and data.json pulled Dec 20, 2026, after the speed and turbo update), the Old Draftcaster 100-sim run, and the PFSN 100-sim run from the competitor study.

## 1. Headline
Every pass criterion cleared on 100 fresh Round 1 simulations at the default settings (Chaos 45, Need vs BPA 50, Rich Hill chart, all 32 teams CPU, fresh page per sim, 0 page errors). Repetition dropped sharply (the most repeated CPU trade went from NYJ at 6 in 70 of 100 drafts to 8 of 100; the most repeated team and player pair from 82 to 54; zero teams double-dipping at QB, down from 92) while credibility improved (10+ spot reaches 4.67 to 1.76 per draft, top-24 falls 4.9 to 2.36, average board gap 5.95 to 4.17).

## 2. Three-way 100-sim comparison (Round 1, default settings)
Top-5 is measured on the market board (55% average mock slot + 45% big board rank), the same way PFSN is measured on its own board. The market top 5 is Jeremiah Smith, Colin Simmons, Drew Mestemaker, Leonard Moore and Dylan Stewart, which matches the PFSN top 5 exactly. Charlie Becker is No. 4 on the raw big board but his average mock slot is 10.9, so he is protected by the softer top-12 fall pressure rather than the hard floor.

| Metric | Old Draftcaster | PFSN | New Draftcaster |
|---|---|---|---|
| #1 pick is a QB | 100% | 57% | 42% |
| #1 overall mix | Drew Mestemaker (QB) 82, CJ Carr (QB) 13, Austin Simmons (QB) 4, Darian Mensah (QB) 1 | Drew Mestemaker (QB) 57, Jeremiah Smith (WR) 32, Dylan Stewart (EDGE) 7, Colin Simmons (EDGE) 4 | Drew Mestemaker (QB) 42, Jeremiah Smith (WR) 39, Colin Simmons (EDGE) 18, Leonard Moore (CB) 1 |
| Top-5 (market) in picks 1-5, avg of 5 | 3.75 | 4.16 | 4.33 |
| All top-5 in picks 1-5 | 0% | 28% | 35% |
| Worst slot of any top-5 player | 15 | 20 | 7 |
| Drafts with a top-5 player past pick 9 | 34 | 18 | 0 |
| R1 QBs avg | 6.02 | 4.78 | 4.71 |
| R1 QB range | [6, 7] | [3, 6] | [4, 6] |
| Teams taking 2 QBs in R1 (total over 100) | 92 | 0 | 0 |
| R1 WR avg | 3.74 | 5.25 | 4.87 |
| R1 S avg | 0.61 | 1.72 | 1.33 |
| R1 OT avg | 4.97 | 4.08 | 4.67 |
| Reaches of 10+ spots per draft | 4.67 | 1.43 | 1.76 |
| Top-24 falls of 8+ per draft | 4.9 | 2.16 | 2.36 |
| Avg gap pick vs board rank | 5.95 | 3.81 | 4.17 |
| Most repeated (team, player) pair, of 100 | MIA:Drew Mestemaker (82) | MIA:Drew Mestemaker (57) | NO:Leonard Moore (54) |
| (team, player) pairs in over 50% of drafts | 7 | 1 | 3 |
| Avg share of the modal player at each slot | 0.355 | 0.24 | 0.258 |
| Unique R1 players across 100 | 47 | 47 | 48 |
| CPU trades per draft | 3.24 | 3.3 | 3.33 |
| Trade count distribution | 0: 2, 1: 6, 2: 16, 3: 18, 4: 58 | 0: 2, 1: 13, 2: 21, 3: 22, 4: 15, 5: 15, 6: 10, 7: 2 | 0: 2, 1: 4, 2: 22, 3: 28, 4: 26, 5: 14, 6: 1, 7: 3 |
| Share of drafts at the most common trade count | 58% | 22% | 28% |
| Trade-up slots 1-5 / 6-10 / 11-20 / 21-32 | 0 / 196 / 125 / 3 | 49 / 46 / 103 / 132 | 14 / 71 / 117 / 131 |
| Most repeated buyer at slot | NYJ@6 70, NE@14 29, LV@8 27 | ARI@2 21, CLE@2 17, ARI@8 4 | ARI@6 8, MIN@21 7, MIN@17 6 |
| Avg spots jumped | 5.1 | 10.2 | 6.8 |
| Trade-ups landing a QB | 32.0% | 25% | 37.0% |

## 3. Pass criteria (all from the same 100 new sims)
| Pass criterion | Old | New | Result |
|---|---|---|---|
| Zero teams drafting 2 QBs in Round 1 | 92 | 0 | PASS |
| #1 overall pick not 100% QB (healthy mix) | 100% QB | 42% QB: Drew Mestemaker (QB) 42, Jeremiah Smith (WR) 39, Colin Simmons (EDGE) 18, Leonard Moore (CB) 1 | PASS |
| Round 1 QB avg 3.5 to 5.0 | 6.02 | 4.71 | PASS |
| QB never more than ~8 spots ahead of expected slot at Chaos 45 | max 37.0 spots, 159 QB picks over 8 | max 7.7 spots, 0 QB picks over 8 | PASS |
| Top-5 consensus players in picks 1-5 avg >= 4.0 | 3.75 | 4.33 | PASS |
| All 5 top-5 players in picks 1-5 (% of drafts, meaningful) | 0% | 35% | PASS |
| Zero top-5 falls past pick 9 (and past 8) | 34 past 9 / 43 past 8, worst #15 | 0 past 9 / 0 past 8, worst #7 | PASS |
| Most repeated (buyer, pick) trade <= 20% of drafts | NYJ@6 70% | ARI@6 8% | PASS |
| Trades in all four R1 buckets | 1-5: 0, 6-10: 196, 11-20: 125, 21-32: 3 | 1-5: 14, 6-10: 71, 11-20: 117, 21-32: 131 | PASS |
| Natural trade count (avg 2.5 to 3.5, no cap pile-up) | 3.24 avg, 58% at 4 | 3.33 avg, mode share 28%, range 0-7 | PASS |
| Lower top (team, player) repetition | ['MIA:Drew Mestemaker', 82] | ['NO:Leonard Moore', 54] | PASS |
| Healthier pick diversity (modal player share by slot, lower is more varied) | 0.355 | 0.258 | PASS |
| Avg pick-to-board deviation lower than Old | 5.95 | 4.17 | PASS |
| 10+ spot reaches per draft in credible band (Old 4.67, PFSN 1.43) | 4.67 | 1.76 | PASS |
| Top-24 falls of 8+ per draft in credible band (Old 4.9, PFSN 2.16) | 4.9 | 2.36 | PASS |
| WR count back in board range (board top-32 market: 4 to 5) | 3.74 | 4.87 | PASS |
| S count back in board range (board top-32 market: 1, next S at 33-34) | 0.61 | 1.33 | PASS |

## 4. Chaos calibration (100 sims each)
Low Chaos is tight and chalky, default is natural variety with the blue-chip floor on, high Chaos opens the wild stuff (the floor turns off above Chaos 60).

| Setting | #1 QB % | Top-5 in 1-5 | All 5 locked | Worst top-5 slot | R1 QBs | Reaches 10+ | Top-24 falls 8+ | Modal player share | Unique players | Trades |
|---|---|---|---|---|---|---|---|---|---|---|
| Chaos 10 | 32% | 5.0 | 100% | #5 | 4.42 | 0.24 | 1.68 | 0.455 | 40 | 2.95 |
| Chaos 45 (default) | 42% | 4.33 | 35% | #7 | 4.71 | 1.76 | 2.36 | 0.258 | 48 | 3.33 |
| Chaos 85 | 37% | 3.99 | 19% | #11 | 4.96 | 3.73 | 3.44 | 0.177 | 53 | 3.72 |


## 5. Repetition audit: every root cause found in the live engine
### 5.1 Pick and player-to-team repetition
- cpuPick returned scored[0], a strict argmax. Any team whose top two scores were a few points apart made the same pick every time.
- The per-draft scoutVar swing was additive and flat (44 x Chaos points, so about +/-10 at Chaos 45) on top of a linear rankScore (60 minus slot gap). A flat swing scrambles elite tiers (where a 2 point gap is huge) and barely moves the middle (where many players sit within 2 points), which is exactly the pattern measured: unstable top 5, rigid mid round.
- Fixed bonuses (need x 22, QB urgency x 15, trench up to 5, team position factor up to 7) were identical every draft, so the same team landed on the same player: MIA and Mestemaker 82%, LAC and Colin Simmons 69%, TEN and Jeremiah Smith 65%, NYJ and Austin Simmons 61%, NYJ and Darian Mensah 60%, DEN and Trey'Dez Green 58%, MIN and Jadan Baugh 55%. Slot locks: pick 1 QB 100%, pick 2 EDGE 87%, pick 29 TE 85%, pick 11 OT 83%, pick 5 QB 82%.
### 5.2 QB double counting and the multi-QB bug
- QB score stacked need (QB weight 100 x 22 x needBias) plus qb_urgency_2027 x 15 (up to +15) on the same position, so a QB-needy team got up to about 26 points for a QB, more than the entire value gap between a top-5 player and the No. 18 QB.
- The only repeat guard was -18 per prior pick at the same position, which a 26 point QB stack beats. Result: 92 teams across 100 drafts took two QBs in Round 1 (NYJ took Austin Simmons and Darian Mensah in 60%+ of drafts).
- CPU trade-ups also fired for any qb_urgency 70+ team when a top-3 QB was on the board, adding more QB picks. Round 1 QBs: 6.02 per draft, range 6 to 7. No reach cap existed, so the No. 12 board player CJ Carr went No. 1 in 13% of drafts; the worst QB pick came 37 spots ahead of his expected slot, and 159 QB picks across 100 drafts were 8+ spots early.
### 5.3 Top-of-board instability vs mid-round rigidity
- No floor for blue chips: top-5 players fell as far as pick 15, past pick 9 in 34 of 100 drafts. Root causes: the QB stack pushed QBs over elite non-QBs, the flat scout swing hit the top tier as hard as the middle, and the blue-chip bonus (max 12, halved for need-leaning teams) was smaller than the QB stack.
- Mid round stayed rigid because need weights plus fixed bonuses dominated the small spread of mid-round board values, so the same need fits went to the same teams.
### 5.4 Trade loop repetition
- A trade could only fire when the team on the clock passed a fixed seller filter (trade_up_vs_down_bias <= 0, or aggressiveness 45+ with bias <= 15), so only the same handful of picks were ever for sale.
- The buyer was the argmax probability candidate (cands sorted, first taken), so the same buyer won the same slot: NYJ at 6 in 70 of 100, NE at 14 in 29, LV at 8 in 27.
- Buyers had to sit within 10 picks in the same round, so late Round 1 (needs Round 2 buyers) almost never traded: 3 trade-ups in picks 21-32 across 100 drafts. Picks 1-5 had zero because those owners failed the seller filter.
- A hard cap of 4 Round 1 trades plus high per-pick odds meant 58 of 100 drafts hit exactly 4.
### 5.5 Copy and UX repetition
- Howard's Verdict was a single template (two possible opening sentences, fixed clause order), so every class read the same.
- CPU trade text was one fixed sentence (TRADE: X trades #a + #b to Y for #c, plus one of three why phrases). User trade-down offers and trade-up accept/reject alerts were single fixed strings. CPU picks had no ticker callout at all (status only said the team is picking).
### 5.6 Unused or underweighted GM data
- athletic_threshold_weight: 0 uses in game.html.
- bpa_vs_need_bias: was 50 + trade_up_vs_down_bias (a trade-direction proxy) and only 30% of the need mix (70% global slider), so GM philosophy barely moved picks, and the proxy was wrong for many teams (Detroit scored need-heavy because Brad Holmes trades up).
- trench_priority (up to +5) and pos_affinity (up to +7) were fixed per team every draft, adding to the slot locks (pick 11 OT 83%, pick 19 OT 80%) and an OT surplus (4.97 per R1 vs 4.08 PFSN) that crowded out WR and S.
### 5.7 Thin WR and S
- Old R1 averages: WR 3.74 and S 0.61, against a 2027 market board with 4 WRs and 1 S in its top 32 (Cam Coleman and Jackson Harris at 33-34, Jelani McDonald next S at 36). Causes: 6+ QBs and about 5 OTs took 2 to 3 extra slots every draft, and the fixed trench and OT position factors pushed linemen past WRs and safeties of similar value. New engine: WR 4.87, S 1.33, both in line with the board. PFSN shows more safeties (1.72) because its own board ranks more safeties inside 32.

## 6. Redesigned engine (what patched_game.html changes)
All changes live in the main engine script plus the CPU trade block; UI, pacing, sounds, board, recap card and share code are untouched.
### 6.1 Per-draft war room plus soft selection (scorePick and cpuPick)
- Each team sees each prospect through a per-draft multiplicative board perturbation: teamSlot = marketSlot x exp(sigma x g), with g a seeded normal unique to (draft seed, team, player) and sigma = 0.06 + 0.36 x Chaos. Elite tiers stay tight (slot 2 moves about 0.3), the middle breathes (slot 20 moves about 3 to 4).
- Value is logarithmic: -24 x ln(teamSlot + 2), so a gap between No. 2 and No. 6 matters far more than No. 22 vs No. 26.
- Secondary needs (weight under 90) get a seeded per-draft jitter of +/-(0.12 + 0.33 x Chaos), clamped 0.5x to 1.6x.
- Strict argmax replaced with a temperature draw among the top 6 candidates within 3.5T of the best: T = 0.8 + 7.5 x Chaos (about 4.2 at default). Chaos 0 is near-deterministic, 100 is wild.
- Need mix is now 50% user slider and 50% the verified GM profile (was 70/30), and need is scaled 0.4x to 1.6x by that mix, so a Strong BPA room (Washington, Rams, Ravens, Eagles, Lions) really does take value while Need rooms (Saints, Steelers, Patriots, Vikings, Chiefs) chase holes.
- Trench bonus capped at 3 (was 5), team position factor capped at 4 (was 7).
- athletic_threshold_weight is wired: (RAS - 7) x weight x 1.5 applies as soon as prospects carry a ras field. No 2027 RAS exists until Combine and pro day testing, so it is dormant now by design rather than faked.
### 6.2 QB sanity
- No qb_urgency bonus on top of need. Only a +5 premium for true QB-need teams (QB weight 80+).
- Hard cap: a team that already drafted a QB gets -999 on QBs in Round 1 and -40 on Day 2.
- Reach cap: a QB more than (2 + 13 x Chaos) spots ahead of his average mock slot (7.85 at default) loses 12 points per extra spot. Max in 100 sims: 7.7 spots.
- Soft league ceiling: once 3 QBs are gone in Round 1, every further QB costs (n - 2) x 9 x (1.25 - Chaos).
### 6.3 Blue-chip floor (standing rule)
- Market top-5 players: at Chaos 60 or lower, from pick round(4 + 9 x Chaos) - 1 on (pick 7 at default) the top remaining blue chip is taken. Above Chaos 60 the floor is off.
- Fall pressure for everyone: market top 5 gain 3 points per spot past slot (cap 30), top 6-12 gain 1.6 per spot (cap 14), anyone in the top 34 gains 0.8 per spot beyond 3 (cap 10), all scaled down as Chaos rises.
- Reach guard for all positions: picks more than (2.5 + 0.3 x pick) x (0.55 + 1.5 x Chaos) spots early cost 3 points per extra spot.
### 6.4 Organic CPU trades (maybeCpuTrade)
- Rolled at every pick in Rounds 1 and 2. Base odds by slot: 1-5 7.5%, 6-10 11.5%, 11-20 12.5%, 21-32 13%, Round 2 3.5%, times seller willingness (aggressiveness and trade-down lean, cut 55% when the seller is staring at a blue chip at its own top need), times the strongest live motive, times 0.8 per trade already made (smooth decay, no hard cap), times (0.75 + 0.6 x Chaos).
- Every team picking in the next 2 to 14 slots is a candidate buyer (late Round 1 can be bought from early Round 2 even in a one-round draft). A team buys at most once per round.
- Live motives: QB (QB need 70+, no QB yet, a QB whose mock slot is within 6 picks; urgency 1.3 when another QB-needy team sits in between), falling blue chip (market top 12 sliding, buyer need 45+), top need (top-5 available at a need of 70+ who will not last), and the late-R1 fifth-year option motive.
- Buyer chosen by weighted random draw: motive x (0.45 + aggressiveness) x trade-up lean x distance decay x random jitter, never argmax. Package: own pick plus the cheapest one or two later picks that land at 1.0 to 1.4 of chart value. The target gets +10 in the buyer's pick score so the jump makes sense.
### 6.5 Copy and UX variety
- Pools (league-neutral, plural team nicknames): trade reasons by motive (6 QB, 6 blue chip, 5 need, 5 late R1), seller tags (5), CPU pick ticker by context (steal 5, reach 5, need 5, positional run 3, traded-up 3, plain 5), user offer intros (5), trade-up accept (3) and reject (3), Howard's Verdict openers by grade (A 6, B 7, C 6, D 5, F 4), steal (4), lead (3), reach (3), no reach (3), need hit (3), need miss (4), heavy class (2), spread (2), trades (3).
- Lines are chosen with a per-draft seed, so a draft reads the same every time its recap or verdict is shown, while back-to-back drafts read fresh.
- Across 100 new drafts: 325 distinct trade callouts out of 333 trades (123 distinct sentence skeletons), 98 distinct Howard's Verdicts out of 100, 15 distinct verdict openers, and only 6 of 99 back-to-back drafts opened the verdict the same way. Old engine: one fixed trade sentence (39 skeletons only because team codes and pick numbers vary) and one fixed verdict skeleton.

## 7. Verified 32-GM Need vs BPA overhaul (gm_need_vs_bpa_2027.json)
Score scale: 0 = pure BPA, 100 = pure Need. Built only from verified pick behavior, 2020-2026 Rounds 1-3:
- Every pick from Wikipedia 2020-2026 draft pages (profiler raw/gm).
- ESPN pre-draft big board overall rank for all 720 Round 1-3 picks (ESPN core API draft athlete records).
- NFL.com post free agency top needs for all 32 teams, 2021-2026 (top 3 used; the 2020 page could not be parsed by team).
- Signals: top-3 need hit rate (R1 x2, R2 x1.5), need reaches, non-need value picks that slid past board slot, and doubling up at a recently invested position. Score = clamp(50 + 14 z(need hit) + 5 z(need reach) - 7 z(non-need value) - 4 z(double-up), 12, 88).
- Gavin's rule: GMs with 0-2 drafts use the franchise trend unless they have a proven GM record elsewhere. All eight recent hires (ATL Cunningham, IND Dodds interim, JAX Gladstone, LV Spytek, MIA Sullivan, MIN Teasley, NYJ Mougey, TEN Borgonzi) were checked against their Wikipedia career histories and none has held an NFL GM job, so all eight use franchise_historic_trend. 3-draft GMs (CAR, LAC, NE, WAS) blend tenure with the franchise trend; 4+ draft GMs use their own tenure.
- Press quotes ("best player available") are logged as context links per team, but almost every GM says it, so they do not move the score.

| Team | Decision maker | Drafts w/ team | Basis | New score | Old proxy | Change | Label | Top-3 need hit rate |
|---|---|---|---|---|---|---|---|---|
| WAS | Adam Peters | 3 | current_gm_tenure | 12 | 33 | -21 | Strong BPA | 36% |
| LAR | Les Snead | 15 | current_gm_tenure | 19 | 47 | -28 | Strong BPA | 38% |
| ATL | Ian Cunningham | 1 | franchise_historic_trend | 27 | 75 | -48 | Strong BPA | 46% |
| BAL | Eric DeCosta | 8 | current_gm_tenure | 27 | 33 | -6 | Strong BPA | 59% |
| PHI | Howie Roseman | 11 | current_gm_tenure | 27 | 33 | -6 | Strong BPA | 53% |
| DET | Brad Holmes | 6 | current_gm_tenure | 33 | 71 | -38 | Strong BPA | 49% |
| NYJ | Darren Mougey | 2 | franchise_historic_trend | 33 | 86 | -53 | Strong BPA | 62% |
| JAX | James Gladstone | 2 | franchise_historic_trend | 37 | 71 | -34 | BPA-leaning | 43% |
| CLE | Andrew Berry | 7 | current_gm_tenure | 41 | 31 | +10 | BPA-leaning | 54% |
| IND | Ed Dodds (interim personnel chief) | 0 | franchise_historic_trend | 41 | 25 | +16 | BPA-leaning | 65% |
| HOU | Nick Caserio | 6 | current_gm_tenure | 42 | 69 | -27 | BPA-leaning | 56% |
| DAL | Jerry Jones | 38 | current_gm_tenure | 45 | 50 | -5 | Balanced | 57% |
| SEA | John Schneider | 17 | current_gm_tenure | 45 | 36 | +9 | Balanced | 52% |
| TB | Jason Licht | 13 | current_gm_tenure | 46 | 70 | -24 | Balanced | 67% |
| ARI | Monti Ossenfort | 4 | current_gm_tenure | 49 | 22 | +27 | Balanced | 54% |
| LAC | Joe Hortiz | 3 | current_gm_tenure | 51 | 57 | -6 | Balanced | 62% |
| CAR | Dan Morgan | 3 | current_gm_tenure | 53 | 58 | -5 | Balanced | 64% |
| GB | Brian Gutekunst | 9 | current_gm_tenure | 53 | 62 | -9 | Balanced | 60% |
| DEN | George Paton | 6 | current_gm_tenure | 59 | 41 | +18 | Need-leaning | 57% |
| SF | John Lynch | 10 | current_gm_tenure | 59 | 43 | +16 | Need-leaning | 53% |
| LV | John Spytek | 2 | franchise_historic_trend | 61 | 38 | +23 | Need-leaning | 60% |
| TEN | Mike Borgonzi | 2 | franchise_historic_trend | 61 | 67 | -6 | Need-leaning | 71% |
| BUF | Brandon Beane | 9 | current_gm_tenure | 62 | 29 | +33 | Need-leaning | 66% |
| CIN | Duke Tobin | 25 | current_gm_tenure | 62 | 43 | +19 | Need-leaning | 67% |
| NYG | Joe Schoen | 5 | current_gm_tenure | 63 | 62 | +1 | Need-leaning | 71% |
| CHI | Ryan Poles | 5 | current_gm_tenure | 65 | 29 | +36 | Need-driven | 70% |
| MIA | Jon-Eric Sullivan | 1 | franchise_historic_trend | 66 | 43 | +23 | Need-driven | 61% |
| KC | Brett Veach | 9 | current_gm_tenure | 67 | 76 | -9 | Need-driven | 77% |
| MIN | Nolan Teasley | 0 | franchise_historic_trend | 69 | 47 | +22 | Need-driven | 68% |
| NE | Eliot Wolf | 3 | current_gm_tenure | 71 | 33 | +38 | Need-driven | 67% |
| PIT | Omar Khan | 4 | current_gm_tenure | 74 | 43 | +31 | Need-driven | 86% |
| NO | Mickey Loomis | 24 | current_gm_tenure | 81 | 90 | -9 | Need-driven | 70% |

Notable realignments: Detroit (Brad Holmes) 71 to 33: only 49% of picks hit a listed top-3 need, one of the lowest rates, with off-need swings like Jahmyr Gibbs and Jack Campbell. Baltimore (Eric DeCosta) 33 to 27: the most non-need value picks in the league (32%). Philadelphia (Howie Roseman) 33 to 27: takes sliding value (22% non-need value picks). Rams (Les Snead) 47 to 19 and Washington (Adam Peters) 33 to 12: lowest need hit rates. Need side: Pittsburgh (Omar Khan) 43 to 74 (86% need hits), New England (Eliot Wolf) 33 to 71, Chicago (Ryan Poles) 29 to 65, Buffalo (Brandon Beane) 29 to 62, New Orleans stays need-heavy at 81. The NYJ (86 to 33) and ATL (75 to 27) drops come from franchise history, because both GMs are too new to have a sample of their own.

## 8. Handoff notes for the CloudAgent
- patched_game.html is the live game.html with the engine sections replaced (src/apply_patch.py shows the exact edits, applied on top of live main as of Dec 20, 2026). Re-apply onto latest main rather than overwriting if main has moved.
- patched_data.json is the live data.json with bpa_vs_need_bias replaced per team (old value kept as bpa_vs_need_bias_proxy_old, plus bpa_vs_need_basis and bpa_vs_need_label) and a gm_need_vs_bpa_note.
- Harness: harness/dc_run.mjs (the study harness, speed set to Fast, optional Chaos argument, records trade reasons and a verdict probe) and harness/run100.sh. QA flow (harness/qa_flow.mjs) ran a full 7-round user draft and a Medium-speed ticker check on desktop (1400x900) and mobile (390x844) with 0 page errors.
- Also recommended for the next pass: run desktop and mobile Playwright checks on the integrated build, and re-run run100.sh after any data.json board wave since the floor and QB cap read the live board.
- Zero em-dashes in every file in this folder.
