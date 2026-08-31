import {BlockUnit,StimBank,SubInfo,TaskSettings,TrialBuilder,mountTaskApp,next_trial_id,parsePsyflowConfig,reset_trial_counter,type CompiledTrial} from 'psyflow-web';
import {run_trial} from './src/run_trial';
import {summarize,requireViewport,type Settings} from './src/utils';
import researchYaml from './config/config.yaml?raw';
import diagnosticYaml from './config/config_diagnostic.yaml?raw';

export function buildTrials(settings:Settings,stimBank:StimBank):CompiledTrial[]{
 reset_trial_counter();const perBlock=Number(settings.trial_per_block),trials:CompiledTrial[]=[];
 if(perBlock%2||settings.total_trials!==settings.total_blocks*perBlock)throw new Error('Use even balanced blocks and consistent trial count');
 const wait=(id:string)=>{const t=new TrialBuilder({trial_id:id,block_id:id,trial_index:-1,condition:id}).excludeFromReduced();
  t.unit(id).addStim(stimBank.get(id)).waitAndContinue({keys:[settings.continue_key]});trials.push(t.build());};
 wait('instruction');
 for(let blockIdx=0;blockIdx<settings.total_blocks;blockIdx++){
  const blockId=`block_${blockIdx+1}`,block=new BlockUnit({block_id:blockId,block_idx:blockIdx,settings,n_trials:perBlock});
  block.generate_conditions({weights:settings.resolve_condition_weights()});
  block.conditions.forEach((condition,index)=>{
   const t=new TrialBuilder({trial_id:next_trial_id(),block_id:blockId,trial_index:index,condition});t.setTrialState('block_idx',blockIdx);
   run_trial(t,condition,{settings,stimBank});
   if(blockIdx===settings.total_blocks-1&&index===perBlock-1)t.finalize((s,r,h)=>h.setTrialState('session_summary',summarize([...r.getReducedRows(),{condition:s.condition,...s.trial_state}])));
   trials.push(t.build());
  });
  if(blockIdx+1<settings.total_blocks)wait('block_break');
 }
 wait('good_bye');return trials;
}
export async function run(root:HTMLElement,diagnostic=new URLSearchParams(window.location.search).get('diagnostic')==='1'):Promise<unknown>{
 const parsed=parsePsyflowConfig(diagnostic?diagnosticYaml:researchYaml,import.meta.url),settings=TaskSettings.from_dict(parsed.task_config) as Settings;
 settings.triggers=parsed.trigger_config as Record<string,number>;const subInfo=new SubInfo(parsed.subform_config),stimBank=new StimBank(parsed.stim_config);
 return mountTaskApp({root,task_id:'H000135-motion-aftereffect-task',task_name:String(settings.task_name),settings,subInfo,stimBank,buildTrials:()=>{
  requireViewport();
  return buildTrials(settings,stimBank);
 }});
}
export {run as main};
export default run;
