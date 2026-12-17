import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { moduleDir } from '../../module-dir.js';
import { SketchRepository } from '@/lib/db/repositories/sketches';

// Only embed the learner projection of the measurements. Re-read the exhibit's
// refs so an edited state cannot silently inherit an earlier measurement.
export async function resolveExperiment(ref,spec) {
  const { lab,question,values,baseline,focus,rows } = spec;
  const {planExperiment,verifyReading}=await import('@/lib/graph/exhibit/rails/experiments.js');
  const plan=planExperiment({lab,question,values,baseline});
  const states=SketchRepository.getByRef(ref)?.manifest?.states;
  if (!Array.isArray(states) || states.length!==values.length || rows?.length!==values.length || !values.includes(focus))
    throw Error('The notebook requires matching exhibit states and measurements.');
  const { getExhibitHandler }=await import('@/lib/mcp/tools/create-exhibit.js');
  const points=[], paths=lab==='projectile'?[]:null;
  for(const [i,state] of states.entries()){
    const row=rows[i];
    if(row.value!==values[i] || row.ref!==state.ref) throw Error('Mismatched exhibit state.');
    const result=await getExhibitHandler({ref:state.ref});
    const measured=verifyReading(plan,{ref:state.ref,outcomes:{[plan.outcome]:row.measured}},result);
    points.push({ref:state.ref,value:values[i],measured});
    if(paths) paths.push(result.series[0].samples.map(s=>[s.pos[0],s.pos[2],s.t]));
  }
  const template=await readFile(join(moduleDir(import.meta.url,'lib/outcomes/resolvers'),'../template/experiment-designer.html'),'utf8');
  return template.replace('{{STUDIES}}',()=>JSON.stringify({student:true,labs:[{plan,focus,rows:points,paths}]}).replaceAll('<','\\u003c'));
}
