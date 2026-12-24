# Draftcaster vs. Competition: 100-Simulation Engine Study
Run date: Sunday, December 20, 2026, 4:04 PM to 4:16 PM CT.

## What was benchmarked
**Primary competitor: Pro Football Network (PFSN) Mock Draft Simulator**, https://www.profootballnetwork.com/mockdraft (2027 class, free, no login). Its entire CPU pick and trade engine runs in the browser (bundle `mockdraft-simulator-bundle-3e5f64cb10.js` plus inline config and data on the page), so it could be run for real and also read line by line.

- **How the 100 runs were executed:** headless Chromium (Playwright 1.49.1) loaded the live PFSN page fresh for every sim. Settings: Solo mode, **no user team (all 32 teams CPU)**, **Round 1 only**, **PFN board (site default)**, Fast speed (the execution delay was cut to 5 ms after start, which changes timing only, not logic), CPU-to-CPU trades left on at site defaults. Results came straight from the page's own `picksList` and `tradesData` after pick 32. Four tabs ran in parallel. Errors: 0 of 100.
- **Draftcaster:** the live `public/mock-draft/game.html` and `data.json` from ozone503-maker/howboutwow-site, latest `main` (repo head 0858d94; game.html last changed in f55d1eb, the layout commit right after c7469ba; data.json updated Dec 20, 2026). Served locally and run in the same headless Chromium. Settings: **Round 1**, **all 32 teams CPU** (a placeholder user team that owns no picks), **default Chaos 45, Need vs BPA 50, Rich Hill chart**, Fast speed. Every sim reloaded the page, so each draft got a fresh random seed. Errors: 0 of 100.
- **Not run:** PFF (its simulator page loads, but it fingerprints visitors and records a `has_drafted` rate limit for anonymous users, so 100 automated drafts would mean getting around a usage limit). NFL Mock Draft Database (plain fetches got a 403; in headless Chromium the page loaded, but scripted clicks did not start a draft room, because an overlay kept intercepting them). NFL Draft Buzz and StickToTheModel load in headless Chromium and look runnable, but were not sampled this round.

## Headline numbers (100 vs 100, Round 1)
| Metric | PFSN | Draftcaster |
|---|---|---|
| #1 pick is a QB | 57% | 100% |
| #1 overall distribution | Drew Mestemaker (QB) 57, Jeremiah Smith (WR) 32, Dylan Stewart (EDGE) 7, Colin Simmons (EDGE) 4 | Drew Mestemaker (QB) 82, CJ Carr (QB) 13, Austin Simmons (QB) 4, Darian Mensah (QB) 1 |
| Own-board top 5 all go in picks 1-5 | 28% | 0% |
| Own-board top 5 inside picks 1-5 (avg of 5) | 4.16 | 2.91 |
| Own-board top 10 inside picks 1-10 (avg of 10) | 8.12 | 6.53 |
| Pick slot std dev, top 10 prospects | 3.3 | 2.73 |
| Pick slot std dev, top 20 prospects | 3.94 | 3.09 |
| Board top-24 players falling 8+ spots, per draft | 2.16 | 4.9 |
| Board top-10 players falling 8+ spots, per draft | 0.75 | 1.6 |
| Reaches of 10+ spots, per draft | 1.43 | 4.67 |
| Avg gap between pick slot and own board rank | 3.81 | 5.95 |
| Picks that fill a top-3 team need (own need lists) | 77.9% | 86.5% |
| Picks that fill a top-3 need (Draftcaster need lists for both) | 70.8% | 86.5% |
| Picks that take the top available player on own board | 27.4% | 21.1% |
| QBs in Round 1 (avg, range) | 4.78 (3-6) | 6.02 (6-7) |
| Positional runs (5-pick windows with 3+ at one position), per draft | 0.94 | 2.15 |
| CPU-to-CPU trades per draft | 3.3 | 3.24 |
| Trades per draft distribution | 0:2 1:13 2:21 3:22 4:15 5:15 6:10 7:2 | 0:2 1:6 2:16 3:18 4:58 |
| Trade-ups that land a QB | 25% | 32% |
| Avg spots jumped in a trade-up | 10.2 | 5.1 |
| Trade-up slots (1-5 / 6-10 / 11-20 / 21-32) | 49 / 46 / 103 / 132 | 0 / 196 / 125 / 3 |
| Most repeated trade (team at pick, count in 100) | ARI@2 21, CLE@2 17, ARI@8 4 | NYJ@6 70, NE@14 29, LV@8 27 |
| Unique players drafted in R1 across 100 drafts | 47 | 47 |

The two boards agree on 30 of their top 32 names. Measured on the Draftcaster consensus board as a shared yardstick, PFSN picks land 6.51 spots from consensus on average, and Draftcaster lands 5.95.

## Round 1 position counts (avg per draft)
| Pos | PFSN | Draftcaster |
|---|---|---|
| QB | 4.78 | 6.02 |
| EDGE | 3.82 | 3.95 |
| OT | 4.08 | 4.97 |
| WR | 5.25 | 3.74 |
| CB | 4.07 | 4 |
| DL | 3.09 | 3.59 |
| LB | 1.75 | 1.36 |
| IOL | 1.8 | 1.87 |
| S | 1.72 | 0.61 |
| TE | 0.88 | 0.99 |
| RB | 0.76 | 0.9 |

## Top 20 consensus prospects: where they went
Mean slot (min-max), std dev, and share drafted in Round 1. Order follows the Draftcaster consensus rank.

| DC rank | PFSN rank | Player | Pos | PFSN mean (range) | PFSN SD | PFSN R1 | DC mean (range) | DC SD | DC R1 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 1 | Jeremiah Smith | WR | 1.9 (1-3) | 0.7 | 100% | 4.1 (2-13) | 2.6 | 100% |
| 2 | 5 | Leonard Moore | CB | 6.5 (2-20) | 3.2 | 100% | 6.7 (4-12) | 2 | 100% |
| 3 | 2 | Colin Simmons | EDGE | 3.6 (1-5) | 1.2 | 100% | 2.6 (2-13) | 1.4 | 100% |
| 4 | 6 | Charlie Becker | WR | 10.4 (4-25) | 3.8 | 100% | 10.1 (3-15) | 3.5 | 100% |
| 5 | 4 | Dylan Stewart | EDGE | 4.1 (1-17) | 2.7 | 100% | 5.7 (2-15) | 3.7 | 100% |
| 6 | 3 | Drew Mestemaker | QB | 2.6 (1-7) | 2.1 | 100% | 1.7 (1-6) | 1.6 | 100% |
| 7 | 9 | Chris Cole | LB | 11.4 (2-18) | 4.1 | 100% | 14.7 (7-26) | 3.5 | 100% |
| 8 | 8 | Jordan Seaton | OT | 8.5 (3-20) | 3.9 | 100% | 8.2 (3-16) | 2.5 | 100% |
| 9 | 12 | Ashton Hampton | CB | 12.2 (5-26) | 4.3 | 100% | 13.8 (8-20) | 2.9 | 100% |
| 10 | 13 | Ellis Robinson IV | CB | 12.5 (5-21) | 3.8 | 100% | 15.8 (4-23) | 3.6 | 100% |
| 11 | 11 | Xavier Gilliam | DL | 10.5 (2-21) | 4.2 | 100% | 12.5 (3-20) | 3.8 | 100% |
| 12 | 7 | CJ Carr | QB | 8.2 (4-24) | 4.8 | 100% | 5.4 (1-10) | 2.1 | 100% |
| 13 | 16 | Will Echoles | DL | 14.9 (8-30) | 4.6 | 100% | 14.7 (4-26) | 3.6 | 100% |
| 14 | 23 | Jadan Baugh | RB | 24.2 (15-32) | 4.1 | 76% | 27.2 (20-30) | 1.8 | 90% |
| 15 | 20 | Greg Johnson | IOL | 20.5 (11-31) | 5.5 | 93% | 21.7 (9-32) | 4.1 | 98% |
| 16 | 19 | Nick Marsh | WR | 18.9 (12-32) | 4.2 | 100% | 21.9 (10-32) | 5.2 | 98% |
| 17 | 15 | Zereoue Williams | OT | 15.4 (10-30) | 5.1 | 100% | 14.5 (5-24) | 4.2 | 100% |
| 18 | 10 | Austin Simmons | QB | 10.6 (4-30) | 6.5 | 100% | 6.7 (1-15) | 2 | 100% |
| 19 | 14 | Darian Mensah | QB | 17.1 (8-30) | 5.3 | 95% | 9.6 (1-22) | 4.3 | 100% |
| 20 | 18 | Boubacar Traore | EDGE | 17.5 (10-28) | 3.7 | 99% | 19.6 (13-30) | 3.4 | 100% |

## How each engine decides
### PFSN (read from its live bundle and page config)
1. **Small weighted lottery.** Picks 1-10 draw from only the top 6 available players, weighted 40/20/15/12/8/5. Picks 11-32 draw from the top 10, weighted 30/21/15/10/8/6/4/3/2/1. Each weight is multiplied by a per-team position need multiplier (for example ARI needQB 20, needWR 8, needEDGE 6), then one player is drawn by weighted random.
2. **Hand-set player guardrails.** 76 prospects carry a `pickCap` and `pickModifier`. Once the draft reaches the cap, that player's weight is multiplied (Jeremiah Smith x1000 from pick 3, Mestemaker x1000 from pick 7, Dylan Stewart x2000 from pick 17). A modifier below 1 (1e-7) basically blocks a player before the cap (Leonard Moore before pick 2, Charlie Becker before pick 4). That's an analyst range written straight into the engine.
3. **Do-not-draft lists and roster caps.** Each team has positions it won't take in Round 1 (ARI: RB, C). Once a team takes a second QB, its QB weight drops to zero. After each pick, the drafting team's need at that position is cut (to 0.1 or to 1).
4. **Trades.** Before each CPU pick, a trade is checked: 50% base chance at picks 1-2, 16% at picks 3-10, 15% at picks 11-32, cut sharply when the team on the clock already likes a top-3 player for its needs. Buyers are later teams whose top-2 needs match one of the top 3 players on the board (for pick 1, a team with QB need 5 or higher). Packages are built on PFN's value chart so they're worth about 1.0x to 1.5x the pick, depending on the slot, with a random premium. One offer is picked at random.

### Draftcaster (live game.html)
1. **Deterministic scoring, no lottery.** `cpuPick` scores the top 45 available on a board value that blends 55% expected draft slot with 45% consensus rank, then adds: need weight x need bias (needW 50 blended with each team's `bpa_vs_need_bias`), a trench bonus, a QB bonus (`qb_urgency_2027` x 25), a blue-chip pull for falling top-10 players, a capped team position affinity bonus (rounds 1-3), per-draft seeded scouting variance (plus or minus 9.9 at chaos 45), and uniform noise (plus or minus 6.75 at chaos 45). There's an 18-point penalty per player the team already took at that position. The single top score wins.
2. **Top-of-board protection is soft, not a lock.** There's no hard top-5 lock in the live code. The blue-chip pull only adds up to about 18 points (at default settings) to a falling top-10 player.
3. **Trades.** Before each Round 1 CPU pick, a seller must lean trade-down (or be an active trader without a strong trade-up lean). Buyers 2 to 10 slots later qualify when a top-3 QB is available and they have QB urgency of 70 or higher, a top-10 player is falling at a need, or a top-3 player fits both a need and a position affinity. Each candidate gets a probability, and the best one is taken with up to an 80% chance. The package is the buyer's pick plus the cheapest later pick that makes 1.00 to 1.35x on the chosen chart. Hard cap: 4 Round 1 trades and 1 Round 2 trade.

## Why the outcomes differ
- **#1 pick and QBs.** Draftcaster's QB bonus stacks on top of the need weight, and MIA has QB need 100 and QB urgency 100, so the top QB always wins at #1. That even put CJ Carr (consensus #12) first in 13 of 100 drafts. The same stacking drives 6 to 7 QBs in every Round 1. PFSN caps each team at 2 QBs and blocks with do-not-draft lists, so its QB count runs 3 to 6.
- **Top-5 stability.** PFSN's x1000 caps force the elite names off the board inside their hand-set windows, so Jeremiah Smith never got past pick 3 there. In Draftcaster, Smith ranged from pick 2 to 13 (avg 4.1), because need and QB bonuses outscore his board value for QB-needy teams up top.
- **Reaches and falls.** Draftcaster's need term (up to about 26 points for a typical team at default, 36 for the most need-driven teams) plus scouting variance moves players further than PFSN's top-6/top-10 lottery can. A PFSN team literally can't take anyone outside the top 10 available, so a big reach is impossible there.
- **Trades.** PFSN can trade any pick, including #2 (21 of 100 drafts had ARI move up to #2), and the jumps are bigger. Draftcaster trades cluster at picks 6-20 because the 4-trade cap and the seller filter keep repeating the same deals: NYJ moved up to #6 in 70 of 100 drafts.

## Gavin's questions, answered straight
1. **Are the ways Draftcaster is different actually smarter?** In structure, yes. Draftcaster models why teams pick (need weights from a 300-player consensus, GM trade tendencies, chart math, scouting disagreement), while PFSN mostly hard-codes analyst ranges and rolls dice inside a 6- or 10-player window. That's harder to tune but generalizes better as boards move. In output, not yet. Today PFSN looks more like a real draft at the top: QB count, top-5 stability, Smith staying top 3. Draftcaster's QB stacking and its repeated trades are the two spots where a smarter design makes dumber-looking drafts.
2. **Are the differences geared more for user experience than reality?** PFSN's hard caps are pure user experience. They guarantee every draft passes the eye test, but a player's range is whatever an editor typed. Its random trade at #2 roughly half the time is also an entertainment knob. Draftcaster leans toward reality, but a few of its choices behave like entertainment knobs without meaning to: always 3-4 trades, and a QB at #1 every time.
3. **Is less real better for entertainment?** Only up to a point. The fun is surprise that still makes sense. A top prospect sliding a few spots, or a team jumping up for a QB, plays great on air. A #12 QB going first overall, or the same Jets trade in 7 of 10 drafts, reads as broken, not fun. Variety that stays plausible beats raw chaos.
4. **Does entertainment cost credibility?** Yes, when the surprises can't be explained. Hardcore draft fans and radio callers will screenshot one bad #1 pick faster than they'll praise 99 good ones. Credibility is the moat for a How Bout Wow product used on podcasts. Keep the realism default sane, and put the wild stuff behind the Chaos slider so the user picks it on purpose.
5. **Concrete takeaways.**
   - **Keep:** the need-weighted 300-player consensus scoring, GM trade tendencies, real chart math, per-draft scouting variance, the stronger positional runs (2.15 vs 0.94 per draft, closer to how real drafts cluster), and explainable trade notes.
   - **Where PFSN has the edge:** top-of-board stability, a sane QB count, trades possible anywhere in Round 1 including the top 5, and a per-team QB cap.
   - **Fix next:**
     1. **QB sanity:** stop the QB bonus from stacking on top of a 100 need. For example, apply `qb_urgency` only through the need term, or cap QB score so a QB can't jump more than about 8 spots past his expected slot at default chaos. Also add a hard 1-QB-per-team limit in Round 1 and a soft league-wide QB ceiling (around 4-5 in R1 at default).
     2. **Soft elite floor:** give consensus top-5 players a board-value floor, so they can't fall past about pick 8 at chaos 45 or below (the hard limit loosens as chaos rises).
     3. **Trade variety:** add a probability roll per pick instead of filling the 4-trade cap, allow trade-ups into picks 2-5 for QB-urgent buyers, and add a per-draft "already traded" damper so the same buyer and slot can't repeat in most drafts.
   - **Pacing (from Gavin's note):** today Medium is 350 ms, which works out to about 0.4 s per pick (a 50 ms pre-pick plus a 340 ms post-pick pause). PFSN's Normal is 1.0 s and its Slow is 3.0 s per pick. Recommendation: Medium at about 1.5 to 2.0 s per pick with a short pick-is-in beat. Fast should skip the pick-by-pick reveal entirely and jump straight to the user's next pick or the end of the round, with a distinct whoosh or turbo sound.

## Files
- raw/pfsn_100_sims.json: 100 PFSN drafts (picks, teams, trades, board snapshot in sim 1)
- raw/draftcaster_100_sims.json: 100 Draftcaster drafts (picks, seeds, trades, settings)
- raw/pfsn_inline_data_extract.json: PFSN team needs, multipliers, player caps, R1 order
- raw/pfsn_bundle.js, raw/pfsn_page.html, raw/pff_entry.js: competitor engine sources as fetched Dec 20, 2026
- draftcaster/game.html, draftcaster/data.json: exact Draftcaster files used
- harness/pfsn_run.mjs, harness/dc_run.mjs: Playwright runners
- compare.mjs and results.json: comparison script and its full output
