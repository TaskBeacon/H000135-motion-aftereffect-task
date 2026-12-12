import {describe,it,expect} from 'vitest';
import {StimBank,TaskSettings,parsePsyflowConfig,type TrialSnapshot,type RuntimeView,type StimSpec} from 'psyflow-web';
import {buildTrials} from '../main';
import {score,timing_quality,timingReasons,final_phases,summarize,type Settings} from '../src/utils';
import yaml from '../config/config.yaml?raw';
import diagnostic from '../config/config_diagnostic.yaml?raw';
import canonical from '../../T000135-motion-aftereffect-task/config/config.yaml?raw';
function build(source:string){const c=parsePsyflowConfig(source,import.meta.url),s=TaskSettings.from_dict(c.task_config) as Settings;s.triggers=c.trigger_config as Record<string,number>;return buildTrials(s,new StimBank(c.stim_config));}
describe('canonical report meaning',()=>{
 it('retains SPACE duration and zero-time legitimate report',()=>{expect(score('space',2.5).reported_duration_s).toBe(2.5);expect(score('space',0).missing_response).toBe(false);});
 it('N has zero duration while response latency remains',()=>{expect(score('n',1.2)).toMatchObject({reported_duration_s:0,report_rt_s:1.2,missing_response:false});});
 it.each([null,NaN,-1])('SPACE invalid RT %s becomes missing',rt=>expect(score('space',rt)).toMatchObject({reported_duration_s:null,missing_response:true,duration_censored:true}));
 it('omission never becomes zero or ceiling',()=>expect(score(null,null)).toMatchObject({reported_duration_s:null,missing_response:true,duration_censored:true}));
 it('timing rejects duration drift, gaps, negative and nonfinite values',()=>{
  expect(timing_quality(30.02,30,.017,.02)).toBe(true);
  for(const args of [[30.08,30,.017,.02],[30,30,.08,.02],[30,30,.017,.08],[30,30,.017,-.01],[NaN,30,.017,.02]])expect(timing_quality(...args as [number,number,number,number])).toBe(false);
 });
 it('missing final phase raises, never substitutes nominal phase',()=>{for(const p of [null,[],[[0,0]],[[0,0],[0,0],[0,0],[NaN,0]]])expect(()=>final_phases(p)).toThrow();});
 it('summary excludes invalid motion while retaining category counts',()=>{
  const rows=[{condition:'left',...score('space',2),motion_valid:true,valid_duration_report:true},{condition:'left',...score('space',8),motion_valid:false,valid_duration_report:false},{condition:'right',...score(null,null),motion_valid:true,valid_duration_report:false}];
  expect(summarize(rows)).toMatchObject({trials:3,motion_ceased_reports:2,missing_reports:1,invalid_motion_trials:1,by_direction:{left:{valid_reports:1,mean_reported_duration_s:2},right:{valid_reports:0,mean_reported_duration_s:null}}});
 });
});
describe('canonical sequence and phase handoff',()=>{
 it.each([[yaml,8],[diagnostic,4]] as const)('balanced counts, same four full-duration phases', (source,count)=>{
  const all=build(source),trials=all.filter(t=>!t.exclude_from_reduced);expect(trials).toHaveLength(count);
  for(const direction of ['left','right'])expect(trials.filter(t=>t.condition===direction)).toHaveLength(count/2);
  for(const t of trials){expect(t.units.map(u=>u.unit_label)).toEqual(['fixation','adaptation','static_test','recovery']);expect(t.units.map(u=>u.duration)).toEqual([1,30,30,60]);expect(t.units[2].response_cfg?.keys).toEqual(['space','n']);expect(t.units[1].phase_drift_hz).toBe(t.condition==='left'?-4:4);}
 });
 it('static specs inherit each actual phase including y without changing bank',()=>{
  const trial=build(diagnostic).find(t=>!t.exclude_from_reduced)!,phases=[[119.8,0],[119.8,.2],[119.8,.3],[119.8,.4]],snapshot={units:{adaptation:{drift_final_phases:phases}}} as unknown as TrialSnapshot;
  const runtime={getReducedRows:()=>[],sumReducedField:()=>0};
  for(let i=0;i<4;i++){const spec=(trial.units[2].stim_refs[i] as (s:TrialSnapshot,r:RuntimeView)=>StimSpec)(snapshot,runtime);expect((spec as {phase:unknown}).phase).toEqual(phases[i]);}
 });
 it('research config is byte-identical to canonical',()=>expect(yaml).toBe(canonical));
});

describe('audit regressions',()=>{
 it('requires an in-window finite RT for both responses',()=>{
  for(const key of ['n','space'])for(const rt of [true,null,-1,NaN,Infinity,30.01]){
   expect(score(key,rt)).toMatchObject({reported_duration_s:null,missing_response:true});
  }
  expect(score('n',.51,'space','n',.5).missing_response).toBe(true);
 });
 it('identifies each timing failure',()=>{
  expect(timingReasons(NaN,30,-.1,Infinity)).toEqual(['adaptation_duration','frame_gap','static_transition_gap']);
 });
 it('keeps demo provenance, stimulus identity and actual block seeds',()=>{
  const c=parsePsyflowConfig(yaml,import.meta.url),s=TaskSettings.from_dict(c.task_config) as Settings;
  s.triggers=c.trigger_config as Record<string,number>;
  s.add_subinfo({subject_id:999,preview_mode:'demo'});
  const bank=new StimBank(c.stim_config);
  const rows=buildTrials(s,bank).filter(t=>!t.exclude_from_reduced);
  for(const row of rows){
   expect(row.trial_state).toMatchObject({subject_id:999,run_mode:'demo',schedule_seed:s.block_seed[Number(row.trial_state.block_idx)]});
   expect(row.units.map(u=>u.context?.stim_id)).toEqual(['fixation','four_translation_gabors','four_translation_gabors','fixation']);
  }
  for(const block of [0,1])expect(rows.filter(t=>t.trial_state.block_idx===block).map(t=>t.condition).sort()).toEqual(['left','left','right','right']);
  s.condition_weights=[1,0];
  expect(()=>buildTrials(s,bank)).toThrow(/unweighted/);
 });
});
