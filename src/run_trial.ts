import {set_trial_context,type TrialBuilder,type StimBank,type StimRef,type StimSpec,type Resolvable,type TrialSnapshot} from 'psyflow-web';
import {score,timing_quality,final_phases,requireViewport,type Settings} from './utils';

export function run_trial(trial:TrialBuilder,condition:string,{settings,stimBank}:{settings:Settings;stimBank:StimBank}):TrialBuilder{
 if(!['left','right'].includes(condition))throw new Error('Unknown translation direction');
 const driftHz=(condition==='left'?-1:1)*settings.temporal_frequency_hz,triggers=settings.triggers;
 Object.entries({drift_direction:condition,temporal_frequency_hz:driftHz,spatial_frequency_cycles_per_pixel:1/32,gaussian_sigma_pixels:25.6,
  physical_calibration:false,diagnostic:settings.diagnostic,protocol_version:'translation-static-gabor-v1'}).forEach(([k,v])=>trial.setTrialState(k,v));
 const unit=(phase:string,stims:Array<Resolvable<StimRef|StimSpec|null>>,keys:string[]=[],duration:number|null=null)=>{
  const u=trial.unit(phase).addStim(...stims).when(requireViewport);set_trial_context(u,{trial_id:trial.trial_id,phase,deadline_s:duration,valid_keys:keys,block_id:trial.block_id,
   condition_id:condition,stim_id:'four_translation_gabors',task_factors:{direction:condition}});return u;
 };
 const fixation=stimBank.get('fixation'),gratings=[0,1,2,3].map(i=>stimBank.rebuild(`patch_${i}`,{phase:[0,0]}));
 unit('fixation',[fixation],[],settings.fixation_duration).show({duration:settings.fixation_duration,onset_trigger:triggers.fixation_onset}).to_dict();
 unit('adaptation',[...gratings,fixation],[],settings.adaptation_duration).show({duration:settings.adaptation_duration,phase_drift_hz:driftHz,onset_trigger:triggers.adaptation_onset}).to_dict();
 const staticGratings:Array<Resolvable<StimSpec>>=[0,1,2,3].map(i=>snapshot=>stimBank.rebuild(`patch_${i}`,{phase:final_phases(snapshot.units.adaptation?.drift_final_phases)[i]}));
 unit('static_test',[...staticGratings,fixation],settings.report_keys,settings.test_duration).captureResponse({keys:settings.report_keys,duration:settings.test_duration,
  terminate_on_response:true,onset_trigger:triggers.static_onset,response_trigger:{[settings.ceased_key]:triggers.motion_ceased,[settings.none_key]:triggers.no_motion},timeout_trigger:triggers.omission})
  .set_state({hit:null,static_phase_actual:(s:TrialSnapshot)=>final_phases(s.units.adaptation?.drift_final_phases)}).to_dict();
 unit('recovery',[fixation],[],settings.recovery_duration).show({duration:settings.recovery_duration,onset_trigger:triggers.recovery_onset}).to_dict();
 trial.finalize((s,_runtime,h)=>{
  const a=s.units.adaptation,r=s.units.static_test,outcome=score(r.response,r.rt,settings.ceased_key,settings.none_key);
  const exposure=Number(r.onset_time_monotonic_s)-Number(a.onset_time_monotonic_s),samples=a.drift_sample_times_s as number[];
  const tail=exposure-samples.at(-1)!,maxGap=Number(a.drift_max_frame_interval_s),limit=settings.max_frame_gap_s;
  const technical=timing_quality(exposure,settings.adaptation_duration,maxGap,tail,limit),reasons:string[]=[];
  if(!Number.isFinite(exposure)||Math.abs(exposure-settings.adaptation_duration)>limit)reasons.push('adaptation_duration');
  if(!Number.isFinite(maxGap)||maxGap>limit)reasons.push('frame_gap');
  if(!Number.isFinite(tail)||tail<0||tail>limit)reasons.push('static_transition_gap');
  if(Number(a.drift_last_sample_to_close_s)>limit)reasons.push('late_close');
  if(a.drift_viewport_changed)reasons.push('viewport_changed');
  if(a.drift_visibility_changed)reasons.push('visibility_changed');
  if(JSON.stringify(r.static_phase_actual)!==JSON.stringify(a.drift_final_phases))reasons.push('phase_discontinuity');
  const valid=technical&&reasons.length===0;
  Object.entries({...outcome,static_phase_actual:r.static_phase_actual,adaptation_to_static_s:exposure,last_drift_to_static_s:tail,
   technical_timing_ok:technical,motion_invalid_reasons:reasons,motion_valid:valid,valid_duration_report:valid&&!outcome.missing_response})
   .forEach(([k,v])=>h.setTrialState(k,v));
 });return trial;
}
