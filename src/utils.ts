import type {TaskSettings} from 'psyflow-web';

export type Settings=TaskSettings & {fixation_duration:number;adaptation_duration:number;test_duration:number;recovery_duration:number;
 temporal_frequency_hz:number;max_frame_gap_s:number;report_keys:string[];ceased_key:string;none_key:string;continue_key:string;diagnostic:boolean;triggers:Record<string,number>};
export type Row=Record<string,unknown>;
export function requireViewport():true{
 if(innerWidth<600||innerHeight<600)throw new Error('At least600CSSpixels in both viewport dimensions required; no stimulus downscaling');
 return true;
}
export function validateProtocol(s:Settings){
 const blocks=s.diagnostic?1:2;
 if(s.total_blocks!==blocks||s.trial_per_block!==4||s.total_trials!==4*blocks||
    [...s.conditions].sort().join(',')!=='left,right'||s.condition_weights!=null)
  throw new Error('Expected unweighted blocks of two left and two right trials');
 if(!Number.isFinite(s.max_frame_gap_s)||s.max_frame_gap_s<=0||!Number.isFinite(s.temporal_frequency_hz)||s.temporal_frequency_hz<=0)
  throw new Error('Motion speed and frame-gap tolerance must be positive');
 if(s.ceased_key===s.none_key||s.report_keys.length!==2||!s.report_keys.includes(s.ceased_key)||!s.report_keys.includes(s.none_key))
  throw new Error('Expected distinct cessation and no-motion keys');
}
export function score(response:unknown,rt:unknown,ceasedKey='space',noneKey='n',deadline=30){
 if(typeof rt==='number'&&Number.isFinite(rt)&&rt>=0&&rt<=deadline&&(response===ceasedKey||response===noneKey)){
  const none=response===noneKey;
  return {report_category:none?'no_apparent_motion':'motion_ceased',reported_duration_s:none?0:rt,report_rt_s:rt,missing_response:false,duration_censored:false};
 }
 return {report_category:'missing',reported_duration_s:null,report_rt_s:rt,missing_response:true,duration_censored:true};
}
export function timingReasons(exposure:number,requested:number,maxGap:number,transitionGap:number,limit=.05){
 const reasons:string[]=[];
 if(!(Number.isFinite(exposure)&&Number.isFinite(requested)&&requested>0&&exposure>0&&Math.abs(exposure-requested)<=limit))reasons.push('adaptation_duration');
 if(!(Number.isFinite(maxGap)&&maxGap>=0&&maxGap<=limit))reasons.push('frame_gap');
 if(!(Number.isFinite(transitionGap)&&transitionGap>=0&&transitionGap<=limit))reasons.push('static_transition_gap');
 return reasons;
}
export function timing_quality(exposure:number,requested:number,maxGap:number,transitionGap:number,limit=.05){
 return timingReasons(exposure,requested,maxGap,transitionGap,limit).length===0;
}
/** Strict phase handoff: missing animation evidence must never become nominal phase. */
export function final_phases(value:unknown):[number,number][]{
 if(!Array.isArray(value)||value.length!==4||!value.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))throw new Error('Four actual final grating phases are required');
 return value.map(p=>[p[0],p[1]]);
}
export function summarize(rows:Row[]){
 const by_direction:Record<string,unknown>={};
 for(const direction of ['left','right']){
  const selected=rows.filter(r=>r.condition===direction),durations=selected.filter(r=>r.valid_duration_report===true).map(r=>Number(r.reported_duration_s));
  by_direction[direction]={trials:selected.length,valid_reports:durations.length,mean_reported_duration_s:durations.length?durations.reduce((a,b)=>a+b,0)/durations.length:null,invalid_motion:selected.filter(r=>!r.motion_valid).length};
 }
 return {trials:rows.length,motion_ceased_reports:rows.filter(r=>r.report_category==='motion_ceased').length,no_apparent_motion_reports:rows.filter(r=>r.report_category==='no_apparent_motion').length,
  missing_reports:rows.filter(r=>r.missing_response).length,invalid_motion_trials:rows.filter(r=>!r.motion_valid).length,by_direction,
  interpretation:'Self-reports only; no accuracy score, calibrated threshold, or proof of an aftereffect.'};
}
