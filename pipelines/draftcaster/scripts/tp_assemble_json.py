import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
import json, csv
from collections import Counter
B=_DC_ROOT+'/'
A=json.load(open('/tmp/analysis.json'))
comps=json.load(open('/tmp/comps.json'))
charts=[]
for x in csv.DictReader(open(B+'data/trade_value_charts.csv')):
    charts.append({'pick':int(x['pick']),'rich_hill':float(x['rich_hill']),'jimmy_johnson':float(x['jimmy_johnson']),'otc_fitzgerald_spielberger':float(x['otc_fitzgerald_spielberger'])})
log=list(csv.DictReader(open(B+'data/historical_trades_2020_2026.csv')))
main=[x for x in log if x['sample'].startswith('2020')]
counts={
 'draft_day_trades_2020_2026':len(main),
 'draft_day_trades_2020_2026_by_type':dict(Counter(x['trade_type'] for x in main)),
 'pick_only_move_trades_2020_2026_priced':sum(1 for x in main if x['trade_type']=='pick_move'),
 'pick_only_current_for_future_only_2020_2026':sum(1 for x in main if x['trade_type']=='current_for_future_only'),
 'player_involved_2020_2026_not_priced':sum(1 for x in main if x['trade_type']=='pick_for_player'),
 'round1_draft_day_supplement_2017_2019':sum(1 for x in log if not x['sample'].startswith('2020')),
 'rows_in_csv':len(log)}
bench=A['bench']
def band(scope,fut,b,c,lo,hi):
    d=bench[scope][fut][b][c]
    return d.get(lo), d.get(hi), d.get('median_ratio'), d.get('n')

real_windows={}
chaos_windows={}
for b in ['R1 Top 5','R1 6-15','R1 16-32','R2','R3','Day 3 (R4-7)']:
    src_b = 'R1 6-15' if b=='R1 Top 5' else b
    lo,hi,med,n=band('2020_2026','including_future_pick_trades_future_adjusted',src_b,'rh','p10_ratio','p90_ratio')
    # widen slightly, and enforce a minimum width
    real_windows[b]={'min_ratio_paid_by_mover_up':round(max(0.80,lo-0.03),3),'max_ratio_paid_by_mover_up':round(hi+0.05,3),
                     'historical_median_ratio':med,'historical_p10':lo,'historical_p90':hi,'historical_n':n,
                     'basis':('Borrowed from R1 6-15 because only 2 top-5 trades exist in 2020-2026' if b=='R1 Top 5' else 'Historical p10 to p90 of Rich Hill paid/received ratio, widened by 0.03 below and 0.05 above')}
    chaos_windows[b]={'min_ratio_paid_by_mover_up':round(max(0.60,lo-0.20),3),'max_ratio_paid_by_mover_up':round(hi+0.30,3)}
real_windows['R1 Top 5']['max_ratio_paid_by_mover_up']=round(max(real_windows['R1 Top 5']['max_ratio_paid_by_mover_up'],1.35),3)

anti={
 'design_principle':'Every trade is valued with transparent chart math shown on screen. The same acceptance test applies no matter who proposes the trade, so neither the user nor the CPU can push through a lopsided deal.',
 'valuation':{
   'primary_chart':'rich_hill',
   'secondary_charts_shown_on_screen':['jimmy_johnson','otc_fitzgerald_spielberger'],
   'future_pick_valuation':'future pick value = average current-year chart value of its round x model_ratio_used for that round from future_pick_discount_curve (chart-specific). Two years out: multiply by the same factor again (extrapolated, no isolated two-year sample).',
   'ratio_definition':'ratio = total value the team moving up pays / total value the team moving up receives',
   'bucket_definition':{'R1 Top 5':'target pick 1-5','R1 6-15':'target pick 6-15','R1 16-32':'target pick 16-32','R2':'target pick in round 2','R3':'target pick in round 3','Day 3 (R4-7)':'target pick in rounds 4-7'},
   'target_pick_definition':'best (lowest overall) current-year pick received by the team moving up'},
 'symmetric_acceptance_test':{
   'rule':'Compute the Rich Hill ratio (paid by mover-up / received by mover-up) for any proposed trade, whether proposed by the user or by a CPU team. Accept only if the ratio is inside the window for the target bucket and all hard caps pass. The same test is applied to user offers and CPU offers.',
   'blocks_user_exploiting_cpu':'If the user moves up and offers less than the window minimum, the CPU rejects and shows its Ask Price. If the user moves down and demands more than the window maximum, the CPU rejects.',
   'blocks_cpu_ridiculous_offers':'A CPU offer is only shown to the user if it passes the same window. CPU offers that ask for far more than chart value (for example several picks to move up a few spots) are never generated or displayed.',
   'cpu_offer_generation_band':'CPU-initiated offers are generated inside a tighter band: historical median ratio for the bucket, plus or minus 0.04 in Realistic mode.',
   'on_screen_explanation':'Show both sides of the ledger (each pick with its chart value), the ratio, the historical window for that bucket, and the closest historical comp.'},
 'modes':{
   'realistic':{'acceptance_windows_rh':real_windows,
     'future_picks_allowed_years_ahead':[1],
     'max_future_picks_per_side_per_trade':2,
     'max_future_picks_per_trade':2,
     'max_assets_per_side_per_trade':4,
     'require_pick_in_trade':True,
     'player_for_pick_trades':'off by default; if enabled, player value must come from a separate valuation source (not built here)'},
   'chaos':{'acceptance_windows_rh':chaos_windows,
     'future_picks_allowed_years_ahead':[1,2],
     'max_future_picks_per_side_per_trade':3,
     'max_future_picks_per_trade':4,
     'max_assets_per_side_per_trade':6,
     'note':'Wider windows allow unusual but not absurd deals. Symmetric test and hard caps still apply.'}},
 'hard_caps':{
   'future_pick_caps_basis':'In 54 pick-only 2020-2026 draft-day trades with future picks, one side sent at most 2 future picks, a trade contained at most 3 future picks, and every future pick was for the next draft (1 year ahead). The largest number of assets on one side was 4.',
   'realistic':{'max_future_picks_sent_by_one_team_per_trade':2,'max_future_picks_in_one_trade':2,'max_future_years_ahead':1,
                'max_future_first_rounders_sent_by_one_team_per_trade':1,
                'max_future_picks_a_team_can_trade_away_per_draft_class_from_any_future_year':3,
                'max_future_first_rounders_a_team_can_trade_away_per_draft_class':2,
                'future_pick_year_limit_note':'NFL rules generally allow trading picks in the next three drafts; the simulator limits future picks in a single draft-day trade to the next draft in Realistic mode because every verified draft-day future pick in 2020-2026 was for the next draft.'},
   'chaos':{'max_future_picks_sent_by_one_team_per_trade':3,'max_future_picks_in_one_trade':4,'max_future_years_ahead':2,
            'max_future_first_rounders_sent_by_one_team_per_trade':2,
            'max_future_picks_a_team_can_trade_away_per_draft_class_from_any_future_year':5,
            'max_future_first_rounders_a_team_can_trade_away_per_draft_class':3},
   'ownership_check':'A team can only trade picks it currently owns; future picks already traded away are unavailable.'},
 'ask_price_quote_generator':{
   'purpose':'When the user wants to move up to a pick owned by a CPU team, show the exact package the CPU asks for, with the math.',
   'steps':[
     '1. Identify the target pick and its bucket. Compute its Rich Hill value, plus the value of any other picks the CPU would send back.',
     '2. Base ask = target package value x historical median ratio for the bucket (Rich Hill, future-adjusted) from empirical_market_benchmarks.',
     '3. Adjustments, each shown as its own line: QB premium if the user is on the clock for a QB and the target is in the top 12 (add the gap between QB and non-QB medians for big jumps only if configured; default off because the overall sample shows no consistent QB premium); CPU GM trade-down tendency from gm_tendencies_2027 (teams that trade down often ask slightly less, aggressive teams ask slightly more, bounded to plus or minus 0.03); bidding war if another CPU team is offering for the same pick (raise ask toward the window maximum).',
     '4. Build the package from picks the user owns: start with the user\'s current pick nearest the target, then add the user\'s next most valuable available picks until the package reaches the ask, preferring current-year picks and using at most the future-pick cap for the mode.',
     '5. If the package overshoots the ask by more than the value of the smallest pick added, offer an alternate package where the CPU sends back a later pick to balance it.',
     '6. Display the quote: each pick with Rich Hill, Jimmy Johnson and OTC values, totals for both sides, the ratio, the historical window, the future-pick discount applied, and the closest historical comp with its on-screen line.'],
   'counter_offer_rule':'If the user offers below the window minimum, the CPU counters with its Ask Price package. If the user offer is inside the window, the CPU accepts unless a GM personality rule says it wants more, in which case it counters within the window.',
   'example_display_fields':['target_pick','bucket','target_value_rh','ask_value_rh','adjustments','package_picks','package_value_rh','package_value_jj','package_value_otc','ratio_rh','window','future_discount_applied','historical_comp']},
 'education_on_screen':{
   'rule':'Surface real front-office intelligence during every trade negotiation: chart math for all three charts, the historical overpay range for the bucket, the future-pick discount, and a verified historical comp.',
   'examples':[c['on_screen_line'] for c in comps[:3]]}
}

curve=A['curve']
fut_section={
 'method':'For each pick-only 2020-2026 draft-day trade where future picks were on only one side, implied future value = current-pick chart value received by the team that gave the future picks minus current-pick chart value it sent. Compare with the baseline: the average chart value of that round in the same draft year. Ratio = implied / baseline.',
 'exclusions':'Two trades where the team moving down added a future 7th as a sweetener (Dallas in 2024 and 2026) are listed but excluded, because the residual is dominated by the main pick exchange.',
 'baseline':'Average chart value of all picks in the future pick\'s round during the draft year of the trade.',
 'curves':curve,
 'two_years_ahead':'No pick-only draft-day trade isolated a pick two drafts ahead, so a second-year discount is extrapolated by applying the one-year factor again.',
 'interpretation':'Next-year picks traded at well below the current-year average value of the same round. On the Rich Hill chart, the overall median single-future-pick trade valued a future pick at about 46 percent of its round\'s current average, close to the common rule of thumb that a future pick is worth about one round later in the current draft. Future 1sts (small sample, 2 isolated trades) traded at about 33 percent of the current first-round average on Rich Hill.',
 'observations':A['fut_obs_out']}

out={
 'title':'2027 NFL Draft simulator: historical trades and anti-cheese pricing database',
 'last_updated':'2026-12-19',
 'as_of':'Saturday, Dec 19, 2026 (CT)',
 'sources':[
  {'outlet':'Drafttek Rich Hill model','url':'https://www.drafttek.com/2022-NFL-Draft-Team-Pages/NFL-Trade-Value-Chart-Rich-Hill.asp','fetched':'2026-12-19','used_for':'Rich Hill chart values, picks 1-262 (saved snapshot raw/picks/rh_c89b2d.html, re-fetched live and identical)'},
  {'outlet':'Drafttek classic chart','url':'https://www.drafttek.com/NFL-Trade-Value-Chart.asp','fetched':'2026-12-19','used_for':'Jimmy Johnson chart values, picks 1-256 (page states values use the classic Jimmy Johnson chart)'},
  {'outlet':'Sporting News','url':'https://www.sportingnews.com/us/nfl/news/nfl-draft-pick-trade-value-chart-jimmy-johnson-rich-hill/osqu1t12mtdo16qmrfidzbzu','fetched':'2026-12-19','used_for':'Jimmy Johnson values for picks 257-262 (all 1), and cross-check of Rich Hill picks 1-262 (exact match with Drafttek). Its Johnson values differ slightly from Drafttek for picks 145-226, so Drafttek is used for 1-256.'},
  {'outlet':'OverTheCap, Fitzgerald-Spielberger NFL Draft Trade Value Chart','url':'https://overthecap.com/draft-trade-value-chart','fetched':'2026-12-19','used_for':'Fitzgerald-Spielberger values, picks 1-256'},
  {'outlet':'OverTheCap Trade Calculator data (public page data load)','url':'https://overthecap.com/trade-calculator','fetched':'2026-12-19','used_for':'Fitzgerald-Spielberger values, picks 257-262 (188, 186, 184, 182, 180, 178); matches the chart page exactly on picks 1-256. Pick 257 = 188 also matches the NFL Lines chart image and its note that picks 250-257 total 1560 points.'},
  {'outlet':'Wikipedia draft pages 2020-2026 (trade notes)','url':'https://en.wikipedia.org/wiki/2026_NFL_draft','fetched':'2026-12-19','used_for':'230 verified draft-day trades, 2020-2026 (saved snapshots raw/gm/trade_texts.json, trades_classified.json)'},
  {'outlet':'Wikipedia draft pages 2017-2019 (trade notes)','url':'https://en.wikipedia.org/wiki/2018_NFL_draft','fetched':'2026-12-19','used_for':'19 verified Round 1 draft-day trades, 2017-2019, added for QB trade-up sample size (saved in raw/trades/)'},
  {'outlet':'Wikipedia draft results 2017-2026','url':'https://en.wikipedia.org/wiki/2026_NFL_draft','fetched':'2026-12-19','used_for':'Player and position selected at each pick, and round boundaries for each draft year'}],
 'chart_coverage':{
   'rich_hill':{'coverage':'1-262','notes':'Drafttek table lists all 262 picks.'},
   'jimmy_johnson':{'coverage':'1-262','notes':'Drafttek lists 1-256. Picks 257-262 are 1 each per Sporting News, consistent with Drafttek values of 1 for picks 227-256.'},
   'otc_fitzgerald_spielberger':{'coverage':'1-262','notes':'OverTheCap chart page lists 1-256. Picks 257-262 come from OverTheCap trade calculator data.'},
   'projected_2027_picks':257},
 'trade_value_charts':charts,
 'trade_log_counts':counts,
 'methodology':{
   'trade_up_team':'The team that received the best (lowest overall) current-year pick in the trade.',
   'ratio':'Value paid by the team moving up divided by value received by the team moving up. Above 1 means the team moving up paid more than chart value.',
   'same_year_ratio':'Uses only current-year picks at their exact chart values.',
   'future_adjusted_ratio':'Future picks are valued with the empirical future-pick discount curve for that chart.',
   'undiscounted_ratio':'Future picks valued at the current-year average of their round, with no discount. Shown for comparison.',
   'player_trades':'Draft-day trades involving players are logged but not priced.',
   'deferred_trades':'Current picks traded only for future picks are logged with the implied value of the future pick(s).',
   'round_labels':'Rounds of current picks were checked against actual round boundaries for each draft year. Two source texts mislabel rounds (2020 picks 196 and 200 called fifth-round; 2025 pick 142 called fourth-round); overall pick numbers were used.',
   'supplement_tag':'2017-2019 rows are tagged in the sample column and only include Round 1 draft-day trades.'},
 'empirical_market_benchmarks':bench,
 'qb_trade_up_premium':A['qbprem'],
 'future_pick_discount_curve':fut_section,
 'historical_trade_comps':{'jump_buckets':['Top 5','Picks 6-12','Picks 13-22','Late Round 1','Round 2','Round 3'],
   'usage':'Pick the comp whose target pick is closest to the target pick in the negotiation, preferring the same bucket and, for QB negotiations, a QB comp.',
   'comps':comps},
 'anti_cheese_trade_engine_guardrails':anti,
 'files':{'trade_value_charts_csv':_DC_ROOT+'/data/trade_value_charts.csv','historical_trades_csv':_DC_ROOT+'/data/historical_trades_2020_2026.csv','this_json':_DC_ROOT+'/data/trade_pricing_2027.json'}
}
s=json.dumps(out,indent=1,ensure_ascii=False)
assert '\u2014' not in s and '\u2013' not in s
open(B+'data/trade_pricing_2027.json','w').write(s)
print(counts)
print(json.dumps(real_windows,indent=0))
print(json.dumps(chaos_windows))
