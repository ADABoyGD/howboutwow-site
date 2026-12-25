# Draftcaster pipeline

This is the Draftcaster Python pipeline. Historical copies live in `ADABoyGD/howboutwow-site` at `pipelines/draftcaster/`.

The live DraftCaster simulator is maintained solely in `ADABoyGD/nfldraftcaster` and is hosted at https://nfldraftcaster.com/. howboutwow.com links out in a new tab to `https://nfldraftcaster.com/?from=howboutwow` and 301-redirects `/draftcaster/` and `/mock-draft/` there. Do not treat `public/mock-draft/` in this repo as the live frontend.

Run pipeline scripts from `pipelines/draftcaster/`. Internal `scripts/`, `data/`, and `reports/` paths resolve from this folder.

Source snapshot: public GitHub repo `ADABoyGD/howboutwow-sim-machine` branch `main`, HEAD `fe720c7b88`. Dec 21, 2026 board corrections are applied in this copy: Kelley Jones to No. 24, KJ Bolden / Kade Pieper / Lance Heard each down one, Jayden Jackson and Corey Myrick marked Returning to school.

# Draftcaster. The Ultimate NFL Draft Simulator.

Data and reports for Draftcaster. The Ultimate NFL Draft Simulator. A How Bout Wow product hosted at https://nfldraftcaster.com/. The project folder keeps its original name, pipelines/draftcaster/.

Durable data and reports for Gavin Dawson's 2027 NFL Draft coverage. Initial build: Saturday, Dec 19, 2026. Expanded to 300 prospects on Dec 19, 2026 at Gavin's request.

## Files

- data/consensus_board_2027.json: full dataset (metadata, methodology, excluded returning players, sources, 300 prospects with every individual source rank and pick, averages, consensus score, and Top 60 scouting reports).
- data/consensus_board_2027.csv: flat table of all 300 prospects.
- data/scouting_reports_2027_300.json: master Draftcaster scouting dataset, all 300 prospects in consensus order, one consistent schema (broadcast hook, production, strengths, weaknesses, league-neutral scheme fit, stock note, media links, sources).
- data/scouting_reports_23_60.json, scouting_reports_61_120.json, scouting_reports_121_180.json, scouting_reports_181_240.json, scouting_reports_241_300.json: the batch files merged into the master dataset.
- data/sources_2027.json: every source with outlet, author, date, type, depth, URL, access notes, and whether it is averaged in.
- reports/top_prospects_2027.md: Top 60 table plus all 60 Top 60 radio-ready scouting reports in consensus order, including No. 20 and No. 21.
- reports/scouting_reports_2027_300.md: concise radio-ready scouting entries for all 300 prospects.
- reports/simulator_product_spec_notes.md: Draftcaster product spec notes.
- raw/: source snapshots (HTML, extracted text, parsed JSON) and intermediate files. raw/deep/ holds the deep board snapshots fetched for the 300 expansion.
- backup_top60/: the initial top 60 edition, kept for comparison.
- scripts/build_consensus.py: parses the original raw snapshots into raw/computed.json.
- scripts/build_300.py: merges raw/computed.json with the deep boards into raw/computed_300.json.
- scripts/finalize_300.py: builds the 300-player JSON, CSV, and sources file.
- scripts/report_300.py: rebuilds the markdown scouting report from the JSON.

## Scouting report schema (data/scouting_reports_2027_300.json)

| Field | Meaning |
|---|---|
| consensus_rank, position_rank, name, position, school, class_year | Board identity fields, matched to consensus_board_2027.json |
| draft_status, draft_status_note | Declaration or return status and supporting detail |
| height, weight, projected_range | Measurables and projected draft range |
| avg_big_board, big_boards_counted, avg_mock, mocks_counted | Consensus averages; avg_mock is null when never mocked in Round 1 |
| scouting_report | broadcast_hook, production, strengths, weaknesses, scheme_fit, stock_note, note, scouting_depth |
| media_links | Player card links: type (stats, highlights, film, news, scouting, bio), label, url |
| sources | URLs used for the report |

Late-December status updates (Dec 19, 2026) are synced into consensus_board_2027.json and .csv (draft_status, draft_status_note) and the master scouting file. Rebuild with python3 scripts/build_merge_300.py and verify with python3 scripts/verify_full_300.py.

## Prospect schema (consensus_board_2027.json, prospects list)

| Field | Meaning |
|---|---|
| consensus_rank | Draftcaster consensus overall rank, 1 to 300 (by consensus_score) |
| position_rank | Rank within position, e.g. QB2 |
| name, position, school | Player, normalized position (DT used for interior DL, IOL for guards and centers), school |
| class_year | Class from Drafttek codes (redshirt noted), then PFN, then CBS |
| draft_status | Declared with date (PFN declarations tracker), Senior, draft eligible, No declaration logged, or TBD |
| height, weight | Listed measurables (CBS first, then Drafttek, PFN, Tankathon); TBD if unverified |
| avg_big_board | Mean rank across boards where the player appears |
| big_boards_counted | Number of boards where the player appears |
| consensus_score | Depth-adjusted score used for ordering; lower is better |
| big_board_ranks | source_id to rank |
| avg_mock | Mean Round 1 pick across mocks where the player appears; null if never mocked in Round 1 |
| mocks_counted | Number of mocks where the player appears in Round 1 |
| adjusted_avg_mock | Mean counting missing Round 1 appearances as pick 33 |
| mock_picks | source_id to pick |
| projected_range | Top 5, Top 10, Round 1, Round 2, Round 3, Rounds 4-5, Rounds 6-7, Late Day 3 / Priority FA |
| previous_top60_rank | Rank in the initial top 60 edition, if listed there |
| note | Short trend, declaration, or mock landing note |
| scouting_report | production, strengths, weaknesses, scheme_fit, note (profiled players only) |

## Methodology (300 edition)

1. 23 big boards are averaged, latest edition per analyst. Four boards go deep: Drafttek (600), PFN (340), CBS Sports / Mike Renner (200), Tankathon (173).
2. Consensus score: each board rank is divided by that board's depth. When a board of 50 or more leaves a prospect unranked, it counts as (depth + 1) / depth. Boards shorter than 50 only count where the prospect appears. The score is the mean of those values.
3. The initial top 60 edition used a rank-based adjusted average. With boards from 25 to 600 deep, that method compressed ranks past 100 and lifted players listed on only one deep board, so the 300 edition uses the depth-adjusted score. previous_top60_rank shows how the top moved.
4. Projected range: Top 5 or Top 10 when the adjusted mock average is 5.5 or less, or 10.5 or less. Otherwise Round 1 for ranks 1 to 32 or players in 3 or more Round 1 mocks; Round 2 for ranks 33 to 64; Round 3 for 65 to 100; Rounds 4-5 for 101 to 170; Rounds 6-7 for 171 to 260; Late Day 3 / Priority FA for 261 to 300.
5. Players listed as returning to school on the PFN declarations tracker are excluded. The excluded list is in metadata.excluded_returning.

## Team needs tracker: data/team_needs_2027.json

Tracks each NFL team's consensus Top 3 needs going into 2027 free agency, so the board page can list, for each position, every team that has it as a Top 3 need.

| Field | Meaning |
|---|---|
| last_updated | Date of the last refresh (2026-12-19) |
| phase | Offseason phase, e.g. "Pre-Free Agency (Late Regular Season / CFP)". Change to "Free Agency", "Post-Draft", etc. as the offseason moves |
| position_codes | The 11 board position codes |
| method | How the four sources are scored and reconciled, and how positions are mapped to board codes |
| sources | Each needs source and the Tankathon draft order, with outlet, author, date, type, URL, and used_in_consensus |
| teams | All 32 teams: team, abbr, current_pick (first Round 1 slot in the Tankathon order, null if the team has no Round 1 pick), current_pick_note (extra traded picks or no pick), top_3_needs (rank, position, score, sources_listing, note), source_needs (each source's list), offseason_moves_log |
| by_position | For each position: team_count and teams (team, abbr, need_rank, current_pick), sorted by need rank then pick |

offseason_moves_log entries should record date, move type (signing, trade, cut, re-signing, draft pick), player, position, and the effect on needs, e.g. {"date": "2027-03-12", "move": "signing", "player": "...", "position": "CB", "effect": "CB need drops out of top 3"}.

### Refresh guide (free agency and offseason)

1. Re-download the sources into raw/needs/: NFL.com Reuter draft order and needs, PFM team needs, MDDB team-needs-2027, the 32 Drafttek team pages, Tankathon mock draft page (draft order), and ESPN needs for context.
2. Re-parse into raw/needs/nflcom_needs.json, pfm_needs.json, mddb_needs.json, drafttek_needs.json (same structure as the Dec 19 build).
3. Run python3 scripts/build_team_needs.py, then update last_updated and phase.
4. Log every signing, trade, cut, or draft pick that changes a need in that team's offseason_moves_log. If a source has not caught up with a move, adjust the team's top_3_needs by hand and note why in the need's note.
5. Update the Canvas page: replace the NEEDS data block (teams and by_position) with the new tracker values.
6. Keep zero em-dashes. Use N/A or a hyphen for blanks.

## Update guide

1. Refresh raw snapshots: Tankathon big board and mock, CBS prospect rankings and Renner top 200 article, Drafttek big board pages 1 to 4 (600 players) and mock, PFN big board (full list is embedded in the page data) and declarations tracker, and the MDDB pages for each analyst board and mock (latest edition per analyst). ESPN pages need a fetch tool; curl gets HTTP 202.
2. Re-parse into the JSON files in raw/ and raw/deep/, then run python3 scripts/build_consensus.py, python3 scripts/build_300.py, python3 scripts/finalize_300.py, and python3 scripts/report_300.py.
3. Update scouting text in raw/profiles_input.json with newly verified stats only.
4. Check declaration and return news (PFN and Fox Sports declaration trackers) and remove players who return to school.
5. Keep zero em-dashes in every output: grep for the em-dash character in data, reports, and README should find none. Use N/A for missing mock averages.

## Key milestones

CFP and bowls (December to January), declaration deadline (Jan 19, 2027; Jan 28 for title game underclassmen), Senior Bowl, NFL Combine, Pro Days, weekly mock and board waves, draft April 29 to May 1, 2027 in Washington, D.C.

## DraftCaster Live Board + Laptop Fit (Muse, Dec 19, 2026 11:24 PM CT)

Gavin feedback implemented:

- Trade Room and Creator Room are hidden by default. Top buttons labeled Trade Room and Creator Room open them as poke-around panels; on laptop they open as an overlay panel so the main screen does not scroll away.
- Live Draft Board is now prominent right next to Start Draft controls. Before the selected team picks, every CPU pick hits the board in sequence with pick number, team, player, position, school, consensus rank, and grade.
- Cowboys default is pick 16, so picks 1-15 fill the board before Dallas is on the clock. The user's upcoming pick and on-the-clock row are highlighted, and the board auto-scrolls to the latest pick.
- Each pick lights up: gold flash, player name glow, scale pop, and a WebAudio pick sound. User picks get a brighter fanfare, on-the-clock gets a double ding. Sound toggle is at the top and remembered on device.
- Laptop one-screen layout at widths above 900px: compact header, controls, live board, Best Available player list, team needs/intel, Your Haul, and Draft Log fit in one viewport with internal panel scrolling only. Mobile stacks normally.
- Jump to my pick now animates at 150ms per pick instead of instant, so the board still fills visibly.

Files changed:

- Site repo `ozone503-maker/howboutwow-site`: `public/mock-draft/game.html`, commit `29175141d8e5f686ce253da7e1748c8d2752defd`.
- This repo: `simulator/index.html` synced to same build, plus this README section.
- Runtime data unchanged.

Grokbot next:

- Playtest Cowboys default on laptop and phone: Start Draft, watch picks 1-15 light up, confirm Dallas on-clock at 16, sound toggle, Trade Room and Creator Room buttons.
- If adding features, preserve one-screen laptop rule and hidden-by-default rooms. Do not push Trade/Creator panels back into main flow.
- Future polish: team-color pick flashes, commissioner-style pick announcement card, crowd/cheer variants, reduced-motion respect.

## Mock Avg Reconciliation (Muse, Dec 19, 2026 11:30 PM CT)

Gavin flagged Samuel Omosigho: consensus #66, mock avg 27, Range Round 3. Reconciled, not a data typo:

- `avg_mock` is a conditional Round 1-only mean: mean pick only across the 19 December Round 1 mocks where the player was actually picked in Round 1. Omosigho appears in exactly 1 of 19 mocks, at pick 27, so avg_mock is 27. The other 18 mocks did not have him in Round 1 at all.
- His consensus inputs: big board avg 49.0 across 9 boards, consensus rank 66, expected draft slot 64.2, realistic range picks 52 to 76. Projected range Round 3 comes from consensus rank 65 to 100 band.
- Display fix: board now reads "R1 mock avg 27 (1/19 mocks, thin sample)" and "no R1 mocks" when absent. Player card shows consensus, big board avg with board count, R1 mock avg with mock count, expected slot, and the conditional definition.
- Runtime data.json now carries mocks_counted, big_boards_counted, expected_draft_slot, realistic_range per prospect (previously stripped, which hid the sample size).
- Grading Ledger expected slot now uses expected_draft_slot, never avg_mock. A thin-sample mock avg must never drive grades, CPU value, or availability.

Grokbot next: keep mocks_counted/big_boards_counted/expected slot in every runtime data rebuild. Consider suppressing or graying avg_mock when mocks_counted is 2 or fewer, and audit other thin-sample divergences (242 of 300 have 0 R1 mocks, 9 have exactly 1).

## Side-by-Side Redesign (Muse, Dec 19, 2026 11:33 PM CT)

Gavin liked a rival simulator's clean side-by-side layout with lots of room to scroll Best Available right next to who's been taken, and asked to emulate that approach:

- Main laptop screen is now two large equal panels side by side: **Best Available** (search/position filter, sticky table header, tall internal scroll) and **WHO'S BEEN TAKEN** (live draft board, tall internal scroll). Both fill the remaining viewport height.
- Compact control bar on top: team/rounds/speed/sliders/chart, Start/Pause/Jump/Trade Up/Copy, Trade Room and Creator Room hidden behind top buttons, Sound toggle, on-clock status, team intel, trade-down offers.
- Your Haul and Draft Log are a slim bottom strip, not competing with the two main panels.
- Pick light-up animation, player-name glow, pick/clock sounds, and on-clock pulse are unchanged.
- Mobile stacks the two panels with sticky Best Available / Who's Been Taken jump tabs, each panel scrolling internally.
- Live at https://howboutwow.com/draftcaster/ (legacy /mock-draft/), site commit d2ca853. simulator/index.html in this repo matches the live game file.

Grokbot next: keep the two-panel hierarchy in any layout work. Do not reintroduce page scroll on laptop or shrink either main panel for secondary features; new features go behind top buttons or in the bottom strip.

## GROKBOT AUDIT DIRECTIVE: Confusing Discrepancies (Gavin via Muse, Dec 19, 2026 11:33 PM CT)

Gavin approved this audit. Execute it, do not just note it.

Trigger: Samuel Omosigho showed consensus #66, mock avg 27, Range Round 3. Reconciled above: avg_mock is conditional Round 1-only, 1 of 19 mocks. Gavin asked whether similar discrepancies could confuse users elsewhere. Answer is yes until proven otherwise: 242 of 300 prospects have 0 Round 1 mocks, 9 have exactly 1.

Audit every prospect and every displayed field for the same class of problem:

1. Conditional averages: avg_mock is Round 1-only conditional mean. Anywhere it appears, label must say R1 mock avg, show mocks_counted / total mocks, and flag thin sample at 2 or fewer. Suppress or gray it when mocks_counted is 0 or 1. Never present it as overall average draft position.
2. Sample counts: big_boards_counted and mocks_counted must travel with every average in data, runtime data.json, player cards, CSV, and reports. An average without its count is a bug.
3. Range vs consensus/expected slot: projected_range band must reconcile with consensus_rank, expected_draft_slot, and realistic_range. Flag every prospect where range round disagrees with expected slot round, or where adjusted_avg_mock pulls range away from consensus, and explain or fix each one.
4. Grading inputs: grades, steal/reach, CPU value, and availability odds must use expected_draft_slot / consensus, never thin-sample avg_mock. Search code and data builders for any avg_mock use in grading, CPU logic, or availability and remove or guard it.
5. Labels everywhere: board list, player card, grading ledger, share/recap cards, CSV headers, reports. Same field, same name, same definition. No bare "mock avg" anywhere.
6. Other thin/conditional fields: check avg_big_board with low big_boards_counted, position_rank vs consensus gaps, adjusted_avg_mock (missing = pick 33) display, and any field averaged only where a player appears.

Deliverables:

- Fix data, labels, and code where the audit finds confusion. Keep counts in every rebuild.
- Update this README with findings: counts by category, worst examples, what was fixed, what remains, and any field definition changes.
- Do not overwrite DraftCaster design/layout work in progress (side-by-side Best Available / Who's Been Taken redesign). If a fix touches simulator/index.html, rebase on latest main first and preserve layout changes.
- Verify: grep for bare mock avg labels, spot-check Omosigho plus the 9 single-mock prospects, confirm grading uses expected slot.


## On-The-Clock Chime (Muse, Dec 19, 2026 11:40 PM CT)

Gavin asked for the classic televised draft chime sound (reference: https://www.youtube.com/watch?v=Pn1dOk6-Q-8, the ESPN ten-note draft chime) whenever the selected team goes on the clock.

- Implemented as an original synthesized WebAudio bell sting inspired by that chime. No YouTube audio was ripped or sampled, and no audio asset file is needed.
- Plays once per user-team pick when the team goes on the clock, delayed slightly so it does not stack on the previous pick sound. A per-pick guard prevents repeats on re-render.
- Respects the existing Sound: On/Off toggle and remembered preference.
- Live at https://howboutwow.com/draftcaster/ (legacy /mock-draft/), site commit 5ec67a6. simulator/index.html in this repo matches the live game file.

Grokbot next: keep the chime synthesized/original unless a licensed audio asset is provided. Do not replace it with ripped broadcast audio.

## War Room dashboard skin, Dec 19 2026 night

Muse integrated Gavin's DraftCaster dashboard art plus DraftCaster-War-Room-Skin.html and DraftCaster-Skin-Handoff.md into the live simulator without replacing the draft engine, data, rankings, trade logic, or state.

Live: https://howboutwow.com/draftcaster/ (legacy /mock-draft/ kept). Site commits: masthead art 62a6b61, dashboard game 1ba2341.

What changed:
- HOWBOUTWOW.COM top nav and compact DraftCaster masthead using cropped dashboard art at /img/draftcaster-masthead.jpg, gold divider.
- One toolbar: Draft settings sheet, Propose trade, Trade offers count, Restart, Speed segmented control, Start Draft, Pause, Jump to my pick, Copy Results, Trade Room, Creator Room, Sound toggle, Creator mode.
- Settings sheet holds team, rounds, speed, Need vs BPA, Chaos, trade chart.
- ON THE CLOCK strip above workspace with status, GM intel, team needs, trade-down offers jump.
- Three columns on laptop: Live Draft Board left with Draft order/My picks/Queue/Depth chart tabs, Best Available center light table with search, position chips, draft range, need weight, queue toggle, gold Draft buttons, Your Haul plus Trade Desk plus Draft Log right rail.
- Skin colors and values from handoff: deep navy #061525, brand navy #071c31, gold #d3b56b, cream/data surfaces, 9px radii, focus states, no em dash copy.
- Preserved: 300-prospect data, CPU picks, light-up board animation, pick sound, on-the-clock chime, trade offers/up, grading ledger, availability odds, share links/cards, creator voting/timer/custom board, player cards/media links, mock-average thin-sample labels.
- Team identifiers are text abbreviations with color chips, no team logos added.

Grokbot next: playtest laptop and phone, check settings sheet and tabs, audit thin-sample discrepancies per directive above, keep three-column hierarchy and do not overwrite dashboard skin when updating data.

## Dec 19, 2026 late fix: team dropdown and settings on load

Gavin reported the team dropdown was blank and asked for settings up on load so it is clear where to start. Fixed in live site and simulator/index.html: all 32 teams are hard-coded in the select (alphabetical, Dallas Cowboys selected) so it is never blank before data.json loads, init preserves the chosen team, Draft settings panel is open on load with team/rounds/speed and a prominent Start Draft button inside it, and the panel closes when the draft starts. Grokbot: keep the hard-coded team options and open-on-load settings in future rebuilds.

## Start Draft crash fix Dec 19 2026 night

Gavin reported Start Draft did nothing. Root cause: `lastClockChimePick` was assigned on the first script line but declared with `let` later in the same script, so the browser threw a ReferenceError before initialization, data.json never fetched, and no Start handler was ever attached. Fixed by declaring it once up top. Also: toolbar Start shows Loading and stays disabled until data loads, data load failure now shows a visible status message instead of a silent dead button, team change before data load is guarded. Grokbot: do not reintroduce a second declaration, and run a real click-through to the user team on the clock after any script edit, syntax check alone does not catch this.

Display note Dec 19 2026 night: Gavin asked to take the board/mock counts out of the player display. Board rows and player cards now show clean labels only, R1 mock avg with a thin sample warning and no counts, big board avg with no board count, settings line no longer lists board/mock totals. The count fields stay in data.json for the audit and grading logic, just not on screen.

## On-the-clock chime verification Dec 19 2026 11:52 PM CT

Gavin repeated the chime request after the Start Draft crash fix. Muse verified the trigger headlessly against the live simulator code and data: Start Draft with Dallas selected runs picks 1-15, Dallas goes on the clock at pick 16, the synthesized ten-note bell sting is scheduled exactly once for that pick, and re-running the clock state does not duplicate it. Sound defaults On for a fresh visitor and the toggle now reflects a remembered Off immediately on load, before data finishes loading. Chime volume was raised with a master gain and compressor so it is clearly audible on laptop speakers over the pick sounds. Still original synthesized WebAudio, no ripped YouTube/broadcast audio. Grokbot: keep the per-pick guard, default-on toggle, and synthesized chime in future rebuilds.

## Right rail fix Dec 19 2026 night: trade offers visible, Draft Log removed

Gavin screenshot feedback: he could not see the trade offers, and the Draft Log was confusing. He asked why it was there. It duplicated the Live Draft Board, so it is gone.

- Draft Log panel removed entirely from the dashboard, along with its render function. The Live Draft Board on the left already shows every pick. Internal state.log still drives the board, haul, and grades.
- Right rail is now two panels only: compact YOUR HAUL on top (grade, remaining picks, haul list capped with internal scroll) and TRADE DESK filling the rest of the rail height.
- Trade offers area flexes to fill the Trade Desk panel with its own internal scroll, first offer visible at the top when the selected team goes on the clock, Accept buttons fully reachable. Earlier CSS capped offers at 86px, which hid them.
- Trade offers and Trade-down offers buttons now scroll the offers list to the top and focus the first Accept button instead of scrolling the page.
- One laptop screen preserved: right rail no longer scrolls as a whole on desktop, panels size to the workspace, internal scroll only inside haul and offers.
- Grokbot: do not reintroduce a Draft Log panel. Keep Trade Desk as the tall panel in the right rail and offers uncapped with internal scroll.

## On-the-clock chime retune Dec 19 2026 night

Gavin said the synthesized chime sounded weird and asked for it closer to the televised draft cue. The old version was a slow ascending sine arpeggio, which was the problem. Retuned as an original descending ten-note electric-piano style sting in two phrases, done in about 1.6 seconds, with FM tine attack, bell harmonics that decay at different rates, a short slapback tail, and a compressor. Still synthesized WebAudio only, no sampled or ripped broadcast audio. Trigger verified headlessly: fires once per selected-team pick, duplicate clock renders do not replay it. Grokbot: keep it descending, fast, and electric-piano voiced; do not revert to ascending sine tones.

## PR4 audit integrated live, counts off screen (Muse, Dec 20, 2026)

Grokbot PR4 audit delivered and merged: thin-sample guards, expected-slot range reconciliation, grading/CPU/availability off thin mock averages. PR4 also restored sample counts on screen, which conflicts with Gavin's Dec 19 instruction to take the board/mock counts out of the player display. Gavin's display rule wins.

- Live DraftCaster now uses PR4 audit data and logic: R1 mock avg suppressed at 0 to 1 mocks, thin sample flag at 2, big board avg thin flag at 3 or fewer boards, projected range follows expected draft slot, realistic range carried per prospect.
- CPU value, pick value/grades, grading ledger, and availability odds use expected_draft_slot, never avg_mock.
- No sample counts on screen anywhere: no board/mock totals in settings, board rows, or player cards, and display strings in live data.json carry no count fractions. Labels read "R1 mock avg suppressed (thin sample)" or "R1 mock avg X (thin sample)".
- Numeric count fields (mocks_counted, big_boards_counted) stay in data.json for audit and logic only. Do not render them.
- Samuel Omosigho check: consensus 66, expected slot 66.0, realistic range picks 58 to 74, projected Round 3, R1 mock avg suppressed on screen.
- Grokbot: keep counts in data and reports, keep them off the DraftCaster screen in every rebuild. Do not restore count fractions to UI labels.

## Role details instead of mock thin-sample labels (Muse, Dec 20, 2026)

Gavin: remove "R1 mock avg suppressed (thin sample)" style parts from the player display. Instead show short position role details, like box / free / slot safety, 1-tech / 3-tech DT, press-man / zone CB.

- Every prospect in simulator/data.json now carries `role_detail`, derived from his scouting broadcast hook, scheme fit, and strengths plus position/size fallback. Examples: KJ Bolden "box / free safety", Will Echoles "3-tech / run anchor DT", Leonard Moore "press-man / zone CB", Samuel Omosigho "coverage / blitzer LB", Trey'Dez Green "move/big-slot / seam/red-zone TE".
- Best Available desktop rows, mobile cards, and the player card show role_detail. Player card reads "Role: ... Consensus #... expected slot ...".
- No mock average, big board average, thin sample, suppressed, or board/mock counts anywhere on screen. The `r1_mock_avg_label` display field was removed from runtime data.
- Numeric audit fields stay in data only: avg_mock, mocks_counted, avg_big_board, big_boards_counted, expected_draft_slot. Grading/CPU/availability still use expected_draft_slot, never avg_mock. This supersedes earlier README display instructions to show thin-sample labels or sample counts on screen; Gavin's display rule wins. Counts still belong in data and audit reports.
- Grokbot: keep `role_detail` on every prospect in every data rebuild, regenerate it from scouting text when reports change, keep it short (max two role tags), and do not restore mock/thin-sample/count labels to the UI. Data fetch cache version bumped to data.json?v=20261220c.
- simulator/index.html synced to live game file, including the mobile Best Available card rows.

## Mobile player profile opens at top (Muse, Dec 20, 2026)

Gavin: on mobile, tapping a player opened the profile at the bottom. Fix: at 760px and below the player dialog is fixed to the top of the screen (top 12px, centered, max-height 100dvh minus 24px), and card() resets dialog scrollTop to 0 on open and again in requestAnimationFrame, focusing the player name heading with preventScroll. Grokbot: keep the top anchor and scroll reset in rebuilds; do not let the profile open scrolled to the bottom or centered low in the iframe.

## Mobile art crop fix and phone UI polish (Dec 20, 2026)
Synced the merged mobile DraftCaster build from ozone503-maker/howboutwow-site PR #8, commit 8b155fa.
Phone masthead art now scales to full width with no side crop, and War Room controls are compact on mobile.
Trade Room and Creator Room stay hidden until tapped, and settings start collapsed on phone widths.
simulator/index.html matches public/mock-draft/game.html from that commit.

## Dec 20, 2026 top-header cleanup
Synced ozone503-maker/howboutwow-site PR #9, commit 6e653ce.
Removed redundant inner .topnav and swapped the triple-repeat masthead for single-logo draftcaster-card.jpg.

## Restart Draft end state (Muse, Dec 20, 2026)

Gavin asked for a bold, prominent button to restart the draft when it is over. When the final pick is made, finish() now shows a DRAFT COMPLETE banner under the on-the-clock strip with a large gold RESTART DRAFT button, disables Pause/Jump, and keeps Copy Results enabled. Restart clears the timer and draft state, hides the banner, reopens Draft settings, resets the board/haul/offers/status, and focuses Start Draft in settings. The toolbar Restart button uses the same reset. Grokbot: keep the end-state banner and settings-open reset in rebuilds; do not leave a finished draft with only the small toolbar Restart.

## Laptop full-viewport fill (Muse, Dec 20, 2026)

Gavin's laptop Chrome screenshot at 100% showed wasted header/footer height and panels not filling the screen. On laptop widths the site wrapper now hides the ribbon, footer, and below-frame block, shrinks the site header to a 44px logo bar, and gives the DraftCaster iframe the rest of 100dvh. Inside DraftCaster the masthead is capped at 54px, toolbar/clock strip are compact, the workspace flexes to fill the remaining viewport height, and Live Draft Board / Best Available rows are larger and more readable. Grokbot: keep the one-screen laptop fill; do not restore the 170px wrapper deduction, 720px iframe minimum, or tall masthead on desktop.

## Live board sync, all picks, round tabs (Dec 20, 2026)
Gavin: live draft board was buggy on laptop, only showing last 30-40 picks, scroll ahead of names hitting board, chime/light not synced. Fixed: board renders ALL picks (no window), Live/R1-R7 round tabs to go back through results (manual scroll or round tab pauses follow, Live resumes), each CPU name lights in view as board smooth-scrolls pick by pick toward selected team, board stops centered on user pick and only then clocklit highlight + on-the-clock chime fire. Grokbot: keep all-picks rendering, round tabs, follow/pause behavior, and chime-after-arrival in rebuilds; never window the board or fire chime before scroll arrival.

## Position chips one line (Muse, Dec 20, 2026)
Gavin: Best Available position buttons wrapped WR to a second line, costing valuable height. On widths above 760px all 12 chips (All, CB, DT, EDGE, IOL, LB, OT, QB, RB, S, TE, WR) now fit one nowrap flex line with compact 26px chips. Mobile at 760px and below keeps horizontal scroll chips. Grokbot: keep one-line laptop chips; do not restore wrapping.

## Prominent Pause/Unpause (Dec 20, 2026)
Gavin: prominent button to pause and unpause the draft. The small toolbar Pause was removed; a large red ❚❚ PAUSE DRAFT button now sits in the on-the-clock strip beside Trade-down offers (full width on mobile). Pausing clears pending CPU/clock timers, shows PAUSED status with the next pick, turns the button green ▶ RESUME DRAFT with aria-pressed state; resuming restarts the CPU sequence / on-the-clock arrival. Grokbot: keep the big clock-strip pause toggle and timer clearing in rebuilds; do not bury pause back in the toolbar.

## Always-available prominent Restart Draft (Dec 20, 2026)
Gavin: Restart Draft button must be prominent and always available at any point in the process. The small toolbar Restart was removed; a large gold ↻ RESTART DRAFT button now sits in the on-the-clock strip beside Pause/Resume and Trade-down offers, visible before the draft starts, during CPU picks, while paused, on the clock, and after the draft ends (full width on mobile). It is never disabled and needs no confirmation: one tap clears timers/state, hides the DRAFT COMPLETE banner, reopens Draft settings, and resets board/haul/offers/status. The end-state DRAFT COMPLETE banner with its own Restart Draft button is kept. Grokbot: keep the always-visible clock-strip restart in rebuilds; do not bury restart back in the toolbar or gate it behind the end state.

## Creator hidden, compact needs/controls line (Dec 20, 2026)
Gavin: take away the Creator mode checkbox and hide Creator totally for now; take away the on-the-clock strip text and GM profile, keep team needs, and put Restart Draft and Pause Draft on the same line. Creator mode checkbox, Creator Room button, and visible Creator panel sections are removed/hidden (dormant code only). The former clock strip is now one compact line: Needs badges, prominent Pause/Resume, prominent Restart Draft, and Trade-down offers on the same line on laptop; on mobile Needs sits above Pause/Restart side by side. Status text remains in the DOM hidden for JS/aria flow, board light-up/chime still mark the on-clock pick. Grokbot: do not restore Creator UI, GM profile/archetype/tendencies in the strip, or a tall on-the-clock banner in rebuilds.

## Dec 20, 2026 Live Draft Board fix and CPU variety
Synced ozone503-maker/howboutwow-site PR #10 and PR #11, commit f16f284.
Desktop Live Draft Board in-place updates and scroll tracking.
32-team verified pos_affinity data, per-draft CPU scouting variance, and realistic CPU-to-CPU Round 1 trade-ups.

## Dec 20, 2026 laptop page-scroll layout
Gavin wants to scroll the page down so the site header, DraftCaster masthead, toolbar, and needs/controls line move out of the way, with Live Draft Board + Best Available at the top of the screen and the workspace filling the rest of the laptop viewport.
Site wrapper (tools/build-site.js) no longer locks desktop overflow/height; the frame is taller than the viewport and resizes to workspace offset + one full screen via a same-origin postMessage from the game. Game workspace height is calc(100dvh - var(--dc-workspace-offset)) on desktop, panels keep internal scroll. Mobile keeps the locked full-height frame.
Grokbot: do not restore the desktop overflow:hidden full-height lock or shrink the workspace back under the header/toolbar in rebuilds. Also synced site PR #12 Living Weekly Stock Board + Recap Export/Howard Verdict into simulator/index.html so sim and live byte-match.

## CPU Need Cap + Inner Scrollbars (Muse, Dec 20, 2026)

Gavin flagged four safeties atop Best Available at pick 43. Diagnosis: Best Available list is pure consensus order (need pill is display only, All filter was selected), but CPU scoring overweighted need (55 scale, about 28 slots max) plus trench/QB/affinity bonuses, and only 3 teams carry S need 60+, so safeties (consensus 34/39/41/42) slid en masse. Sim: 3+ safeties atop BPA at 43 in about 80% of drafts before, about 40% after.

Fix live and synced here: need scale 55 to 22 (about 11 slots max at default Need vs BPA 50), trench 10 to 5, QB urgency 25 to 15, position affinity cap 9 to 5. BPA stays consensus with modest need bump on CPU side. Inner panel scrollbars hidden visually; panels still scroll by wheel/touch. Grokbot: do not restore the old need scale or visible inner scrollbars.

## Dec 20, 2026 speed and Fast turbo-jump sync
Synced ozone503-maker/howboutwow-site PR #13, commit 8a8c9dc.
Slow ~3.1s/pick, Medium ~1.65s/pick, Fast instant jump with synthesized Web Audio whoosh/turbo SFX.

## Our Verdict label (Muse, Dec 20, 2026)

Gavin: on Howard's verdict, just say "Our Verdict". The draft-complete verdict box, verdict body copy, copy-text recap, and PNG recap card now read OUR VERDICT / Our Verdict everywhere user-facing, and simulator/index.html byte-matches the live renamed game file. Grokbot: do not restore "Howard's Verdict" in the DraftCaster UI, recap, or export in rebuilds.

## Live board current-pick centering (Muse, Dec 20, 2026)

Gavin: by pick 16 the top names were disappearing too quickly. The current pick now lights in the middle of the Live Draft Board window with previous picks visible above it. Picks 1-5 stay at the top, centering starts at pick 6 (or earlier if it is the user pick), every later CPU pick and the user pick center, and a live-board bottom spacer lets even the final picks center. Grokbot: do not restore the old top-pinned/28-percent scroll target or the user-pick span logic that pushed the current pick to the top of the window.

## Clickable drafted players in live board (Muse, Dec 20, 2026)

Gavin asked if players in the live draft window can be clicked to look at their profile. Drafted rows in the Live Draft Board (Live and R1-R7 views) and My picks tab now open the existing top-anchored player profile dialog: the player name is a real button (keyboard Enter/Space, visible focus ring, aria-label "View profile for ..."), and clicking anywhere on a drafted row opens it too. Upcoming/on-clock rows are not clickable. Opening a profile does not pause the draft or change board follow/scroll behavior. Grokbot: keep drafted board rows clickable to the profile in rebuilds.

## Dec 20, 2026 anti-repetition engine and 32-GM Need vs BPA rebuild
Synced ozone503-maker/howboutwow-site PR #14, commit dad2e50.
CPU pick and trade loops now use the anti-repetition engine: per-draft war rooms, soft selection, QB sanity with a Round 1 one-QB cap, a blue-chip floor, and organic CPU trades. All 32 teams carry verified 2020-2026 Need vs BPA scores. simulator/index.html and simulator/data.json match public/mock-draft/game.html and data.json from that commit.

Study and audit artifacts:
- reports/competitor-study/: 100-sim Draftcaster vs PFSN study report, comparison JSON, and raw 100-sim runs.
- reports/anti-repetition/: anti-repetition audit and engine spec, 32-GM Need vs BPA table, three-way comparison, and new Draftcaster 100-sim results.

Grokbot: keep the anti-repetition engine, verified GM Need vs BPA scores, and copy variety in rebuilds. Do not restore the old argmax CPU pick, stacked QB urgency, or trade-direction Need vs BPA proxy.

## Dec 20, 2026 Your Haul players clickable
Gavin asked for Your Haul players to be clickable like the live board. Haul rows now open the existing top-anchored player profile: the name is a real button (keyboard Enter/Space, visible focus ring, aria-label "View profile for ...") and clicking anywhere on the haul row opens it too. Grokbot: keep Your Haul rows clickable to the profile in rebuilds.

## More trade-down offers (Muse, Dec 20, 2026)

Gavin: more trade offers coming in to make DraftCaster more interesting. Competitor check: PFF (CPU-initiated offers in inbox), PFN (simulation-to-you offers you can counter), and NFL Draft Buzz (AI trading incl. CPU-to-CPU) all send CPU offers on the clock, often several early; none publish an exact offer rate. MDDB historically leaned user-initiated. Our old engine only checked teams exactly 3/6/10 picks back with one sweetener in a narrow value band: Rich Hill average 2.56 offers in Round 1, 2.50 in Round 2, then 0.17/0.14 in Rounds 6/7 (85-86% of late picks got none); Dallas got a fixed 2 at pick 16 and 1 at pick 43.

New motivated-buyer engine in buildTradeOffers(): every unique team picking within 12-20 slots can call, probability from buyer need for the top of the board (QB/blue-chip motive), GM trade aggressiveness/bias, round, and distance, seeded per draft so rerenders are stable. Packages are searched across the target pick plus up to two later picks and/or a discounted 2028 future pick, ratio 0.90-1.28 of chart, with distance/package-type diversity and a cap so it is not spam. Simulated after (Rich Hill, 40 drafts): Round 1 avg 4.43 offers, Round 2 3.19, Round 3 2.21, Round 4 2.11, Round 5 1.33, Round 6 1.18, Round 7 1.03; Dallas avg 4.75 at pick 16 and 3.08 at pick 43. Offer cards name the player/need the buyer is eyeing. Grokbot: do not restore the 3/6/10-only offer check.


## Trade Desk visibility (Dec 20, 2026, Muse)
- Trade-down offers render only on the clock; during CPU picks the desk shows a placeholder naming your next pick, never blank white.
- On the clock the right rail gets .offerslive: Your Haul compacts, Trade Desk gets a gold outline/flash, first offer above the fold. Trade-down offers button shows the count.
- Trade offers / Trade-down offers buttons postMessage draftcaster-scroll-to with the desk offset; the site wrapper scrolls the parent page to the Trade Desk top. Do not restore scrollIntoView block:nearest inside the tall iframe, it stops at the board.

## Your Haul grade strip (Dec 20, 2026, Muse)
- Gavin: final Your Haul grade smaller, just the orange line at the top, more space for players so he does not scroll beyond two players.
- Grade is now one compact strip: orange top line, DRAFT GRADE label and small grade pill on one line; Remaining Picks label and pills share one line.
- Haul player list max-height raised to min(44dvh, 400px) desktop / 48dvh mobile (was 118px, about two players), so most of a class shows without scrolling. On the clock with live offers it caps at 132px so the Trade Desk stays visible. Grokbot: do not restore the big grade box or the 88/118px haul cap.
