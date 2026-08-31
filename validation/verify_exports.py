"""Recompute actual downloaded browser exports, never synthesize a session."""
from pathlib import Path
import csv,json,hashlib
p=Path(__file__).parent/'browser'
rows=json.loads((p/'H000135-motion-aftereffect-task_reduced.json').read_text())
raw=[json.loads(s) for s in (p/'H000135-motion-aftereffect-task_raw.jsonl').read_text().splitlines()]
csvrows=list(csv.DictReader((p/'H000135-motion-aftereffect-task_reduced.csv').open(encoding='utf-8-sig')))
checks=[]
def check(name,value): checks.append({'name':name,'pass':bool(value)})
check('rows4_raw18_csv4',len(rows)==len(csvrows)==4 and len(raw)==18)
check('seed_order',[r['condition'] for r in rows]==['right','right','left','left'])
check('reports',[r['report_category'] for r in rows]==['motion_ceased','no_apparent_motion','missing','motion_ceased'])
for row,csvrow in zip(rows,csvrows):
 i=row['trial_id'];a=next(r for r in raw if r['trial_id']==i and r['unit_label']=='adaptation');s=next(r for r in raw if r['trial_id']==i and r['unit_label']=='static_test')
 times=row['adaptation_drift_sample_times_s'];shifts=row['adaptation_drift_phase_shifts_cycles'];hz=row['temporal_frequency_hz']
 exposure=s['onset_time_monotonic_s']-a['onset_time_monotonic_s'];gap=max(b-a for a,b in zip(times,times[1:]));tail=exposure-times[-1]
 check(f'{i}_complete_clock',len(times)==len(shifts)==row['adaptation_drift_frame_count'] and len(times)>1700 and times[0]==0 and 29.95<times[-1]<30)
 check(f'{i}_monotonic_phase_hz',all(b>a for a,b in zip(times,times[1:])) and all(abs(v-hz*t)<1e-10 for t,v in zip(times,shifts)))
 check(f'{i}_actual_timing',abs(exposure-30)<=.05 and gap<=.05 and 0<=tail<=.05 and abs(gap-row['adaptation_drift_max_frame_interval_s'])<1e-12 and abs(tail-row['last_drift_to_static_s'])<1e-12)
 check(f'{i}_phase_continuity',row['static_phase_actual']==row['adaptation_drift_final_phases']==s['extra_data']['static_phase_actual'])
 check(f'{i}_motion_flags',row['motion_valid'] and not row['motion_invalid_reasons'] and not row['adaptation_drift_viewport_changed'] and not row['adaptation_drift_visibility_changed'])
 check(f'{i}_csv_phase_timing',json.loads(csvrow['static_phase_actual'])==row['static_phase_actual'] and float(csvrow['adaptation_to_static_s'])==row['adaptation_to_static_s'])
 check(f'{i}_unchanged_timings',[r['duration'] for r in raw if r['trial_id']==i]==[1,30,30,60])
check('Nzero_RTretained',rows[1]['reported_duration_s']==0 and rows[1]['report_rt_s']>0)
check('missingnullcensored',rows[2]['reported_duration_s'] is None and rows[2]['duration_censored'] and rows[2]['static_test_timeout_triggered'])
check('no_accuracy',all(r['static_test_hit'] is None for r in rows))
summary=rows[-1]['session_summary']
check('summary',summary['trials']==4 and summary['invalid_motion_trials']==0 and summary['missing_reports']==1 and summary['by_direction']['right']['mean_reported_duration_s']==rows[0]['reported_duration_s']/2 and summary['by_direction']['left']['mean_reported_duration_s']==rows[3]['reported_duration_s'])
files=[{'file':f.name,'bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()} for f in p.glob('H000135*')]
out={'status':'pass' if all(c['pass'] for c in checks) else 'fail','check_count':len(checks),'checks':checks,'files':files,'clock':'RAF submission software; not physical frames or human MAE','trials':[{k:r[k] for k in ['trial_id','condition','report_category','adaptation_to_static_s','last_drift_to_static_s','adaptation_drift_max_frame_interval_s','motion_valid']} for r in rows]}
(p/'data-audit.json').write_text(json.dumps(out,indent=2),encoding='utf8')
print(out['status'],len(checks));assert all(c['pass'] for c in checks)
