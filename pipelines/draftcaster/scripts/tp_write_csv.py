import os as _dc_os
_DC_ROOT = _dc_os.path.abspath(_dc_os.path.join(_dc_os.path.dirname(__file__), '..'))
import json, csv
recs=json.load(open('/tmp/recs2.json'))
obs=json.load(open('/tmp/fut_obs.json'))
obs_by_text={(o['year'],o['text']):o for o in obs}
def lst(x): return ' '.join(str(i) for i in x)
def fl(x): return ' '.join(f'{f[0]}R{f[2]}' for f in x)
def num(x): return '' if x is None else ('%g'%x if isinstance(x,float) else x)
cols=['trade_id','sample','draft_year','wikipedia_note_pick','trade_text','team_a_initiator','team_b_partner','trade_type',
 'pick_only','involves_future_picks','involves_players','moved_up_team','moved_down_team','target_pick','target_round','from_pick','spots_jumped','target_bucket',
 'selection_at_target_pick','position_selected_at_target_pick','qb_trade_up',
 'moved_up_received_current_picks','moved_up_sent_current_picks','moved_up_received_future_picks','moved_up_sent_future_picks',
 'deferred_team','deferred_current_picks_given','deferred_future_picks_received',
 'moved_up_received_current_rh','moved_up_sent_current_rh','moved_up_received_current_jj','moved_up_sent_current_jj',
 'moved_up_received_total_rh_future_adjusted','moved_up_paid_total_rh_future_adjusted','moved_up_received_total_jj_future_adjusted','moved_up_paid_total_jj_future_adjusted',
 'ratio_paid_over_received_rh_same_year_only','ratio_paid_over_received_jj_same_year_only',
 'ratio_paid_over_received_rh_future_adjusted','ratio_paid_over_received_jj_future_adjusted',
 'overpay_pct_rh_future_adjusted','overpay_pct_jj_future_adjusted',
 'ratio_paid_over_received_rh_future_undiscounted','ratio_paid_over_received_jj_future_undiscounted',
 'ratio_paid_over_received_otc_future_adjusted',
 'deferred_implied_future_value_rh','deferred_implied_future_value_jj','ratio_note']
rows=[]
n=0
for r in sorted(recs,key=lambda r:(r['year'],r['note_pick'],r['team_a'])):
    n+=1
    if r['involves_player']: tt='pick_for_player'
    elif not r.get('up_team'): tt='current_for_future_only'
    else: tt='pick_move'
    row={c:'' for c in cols}
    row.update({'trade_id':f"T{n:03d}",'sample':r['sample'],'draft_year':r['year'],'wikipedia_note_pick':r['note_pick'],'trade_text':r['text'],
      'team_a_initiator':r['team_a'],'team_b_partner':r['team_b'],'trade_type':tt,'pick_only':r['pick_only'],
      'involves_future_picks':r['involves_future'],'involves_players':r['involves_player']})
    if r.get('up_team'):
        row.update({'moved_up_team':r['up_team'],'moved_down_team':r['down_team'],'target_pick':r['target_pick'],'target_round':r['target_round'],
          'from_pick':r['from_pick'],'spots_jumped':r['spots_jumped'],'target_bucket':r['bucket'],
          'selection_at_target_pick':r['target_pick_selection'],'position_selected_at_target_pick':r['target_pick_pos'],
          'qb_trade_up':(r['target_round']==1 and r['target_pick_pos']=='QB' and r['pick_only']),
          'moved_up_received_current_picks':lst(r['up_received_cur']),'moved_up_sent_current_picks':lst(r['up_sent_cur']),
          'moved_up_received_future_picks':fl(r['up_received_fut']),'moved_up_sent_future_picks':fl(r['up_sent_fut']),
          'moved_up_received_current_rh':num(r['up_received_cur_rh']),'moved_up_sent_current_rh':num(r['up_sent_cur_rh']),
          'moved_up_received_current_jj':num(r['up_received_cur_jj']),'moved_up_sent_current_jj':num(r['up_sent_cur_jj'])})
        if r['pick_only']:
            row.update({'moved_up_received_total_rh_future_adjusted':num(r['got_rh_round_curve']),'moved_up_paid_total_rh_future_adjusted':num(r['paid_rh_round_curve']),
              'moved_up_received_total_jj_future_adjusted':num(r['got_jj_round_curve']),'moved_up_paid_total_jj_future_adjusted':num(r['paid_jj_round_curve']),
              'ratio_paid_over_received_rh_future_adjusted':num(r['ratio_rh_round_curve']),'ratio_paid_over_received_jj_future_adjusted':num(r['ratio_jj_round_curve']),
              'overpay_pct_rh_future_adjusted':round((r['ratio_rh_round_curve']-1)*100,1),'overpay_pct_jj_future_adjusted':round((r['ratio_jj_round_curve']-1)*100,1),
              'ratio_paid_over_received_rh_future_undiscounted':num(r['ratio_rh_undiscounted']),'ratio_paid_over_received_jj_future_undiscounted':num(r['ratio_jj_undiscounted']),
              'ratio_paid_over_received_otc_future_adjusted':num(r['ratio_otc_round_curve'])})
            if not r['involves_future']:
                row['ratio_paid_over_received_rh_same_year_only']=num(r['ratio_rh'])
                row['ratio_paid_over_received_jj_same_year_only']=num(r['ratio_jj'])
                row['ratio_note']='Same-year picks only; ratio is exact chart math'
            else:
                row['ratio_note']='Includes future picks valued with the empirical future-pick discount curve; undiscounted columns value future picks at the current-year round average'
        else:
            row['ratio_note']='Player involved; no pick-only ratio computed'
    else:
        if r['pick_only']:
            row.update({'deferred_team':r.get('deferred_team'),'deferred_current_picks_given':lst(r.get('defer_cur',[])),'deferred_future_picks_received':fl(r.get('defer_fut_received',[]))})
            o=obs_by_text.get((r['year'],r['text']))
            if o:
                row['deferred_implied_future_value_rh']=num(o['implied_rh']); row['deferred_implied_future_value_jj']=num(o['implied_jj'])
            row['ratio_note']='Current picks exchanged only for future picks; no move up in the current draft. Implied future value columns show the current-pick value paid for the future pick(s)'
        else:
            row['ratio_note']='Player involved; no pick-only ratio computed'
    rows.append(row)
with open(_DC_ROOT+'/data/historical_trades_2020_2026.csv','w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=cols); w.writeheader(); w.writerows(rows)
from collections import Counter
print(len(rows), Counter((x['sample'][:9],x['trade_type']) for x in rows))
print(sum(1 for x in rows if x['ratio_paid_over_received_rh_future_adjusted']!=''))
