import type {TaskSettings} from 'psyflow-web';

export type Settings=TaskSettings & {fixation_duration:number;adaptation_duration:number;test_duration:number;recovery_duration:number;
 temporal_frequency_hz:number;max_frame_gap_s:number;report_keys:string[];ceased_key:string;none_key:string;continue_key:string;diagnostic:boolean;triggers:Record<string,number>};
export type Row=Record<string,unknown>;
export function requireViewport():true{
 if(innerWidth<600||innerHeight<600)throw new Error('At least600CSSpixels in both viewport dimensions required; no stimulus downscaling');
 return true;
}
export function score(response:unknown,rt:unknown,ceasedKey='space',noneKey='n'){
 if(response===noneKey)return {report_category:'no_apparent_motion',reported_duration_s:0,report_rt_s:rt,missing_response:false,duration_censored:false};
 if(response===ceasedKey&&typeof rt==='number'&&Number.isFinite(rt)&&rt>=0)return {report_category:'motion_ceased',reported_duration_s:rt,report_rt_s:rt,missing_response:false,duration_censored:false};
 return {report_category:'missing',reported_duration_s:null,report_rt_s:rt,missing_response:true,duration_censored:true};
}
export function timing_quality(exposure:number,requested:number,maxGap:number,transitionGap:number,limit=.05){
 return [exposure,requested,maxGap,transitionGap].every(Number.isFinite)&&Math.abs(exposure-requested)<=limit&&maxGap>=0&&maxGap<=limit&&transitionGap>=0&&transitionGap<=limit;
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
