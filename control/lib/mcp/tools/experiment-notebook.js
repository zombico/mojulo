import { isDeepStrictEqual } from 'node:util';
import { planExperiment, verifyReading } from '@/lib/graph/exhibit/rails/experiments.js';

// A single lifecycle for MCP and offline builders. Presenters may add checks
// and write a domain-specific finding, never replace the measured rows.
export async function buildNotebook(design, present) {
  const plan = planExperiment(design);
  if (plan.catalog || design.preview) return { ok:true, preview:true, plan };
  const { question, prediction, base, param, values, outcome, unitX, unitY, baseline } = plan;
  const { runExperimentSweepHandler } = await import('./research-sweep.js');
  const { getExhibitHandler } = await import('./create-exhibit.js');
  const { mintStashHandler, gatherHandler, getStashHandler } = await import('./stash-mode.js');
  const { cookHandler } = await import('./cook.js');
  const { SketchRepository } = await import('@/lib/db/repositories/sketches.js');
  const input = { base, param, values, outcome };
  const { table, chart, folder_ref } = await runExperimentSweepHandler(input);
  const { stash_ref } = await mintStashHandler({title:question});
  const note = (title,body_md) => gatherHandler({stash_ref,type:'markdown',title,body_md});
  const cite = (sketch_ref,label) => gatherHandler({stash_ref,type:'sketch',title:label,metadata:{sketch_ref,label}});
  const escape = s => s.replace(/[&<>`*_\[\]\\]/g,c=>'&#'+c.charCodeAt(0)+';');
  await note(question,[plan.fixed, prediction && 'Prediction — '+escape(prediction)].filter(Boolean).join('\n\n'));
  const runs = [];
  for (const row of table) {
    const {ref,value} = row;
    const result = await getExhibitHandler({ref});
    const measured = verifyReading(plan,row,result);
    await cite(ref, plan.x+' '+value+' '+unitX);
    runs.push({ref,value,measured,recipe:SketchRepository.getByRef(ref).manifest,result});
  }
  await cite(chart.sketch_ref,plan.y+' by '+plan.x);
  const anchor = runs.find(r=>r.value===baseline).measured;
  const rows = runs.map(({ref,value,measured})=>({ref,value,measured,delta:+(measured-anchor).toPrecision(12)}));
  const top = Math.max(...rows.map(r=>r.measured));
  const best = rows.filter(r=>r.measured===top).map(r=>r.value).join(', ');
  const report_md = present ? await present({plan,runs,rows}) : [
    '# '+escape(question), '', plan.fixed, '', prediction && 'Prediction — '+escape(prediction), '',
    `The largest sampled result was ${top} ${unitY} at ${best} ${unitX}. Changes are relative to ${baseline} ${unitX}.`,'',
    `| ${plan.x} (${unitX}) | ${plan.y} (${unitY}) | Change | Recipe |`, '|---|---|---|---|',
    ...rows.map(r=>`| ${r.value} | ${r.measured} | ${r.delta} | ${r.ref} |`),'',plan.limit,
  ].join('\n');
  for (const {ref,recipe,result} of runs) {
    if (!isDeepStrictEqual(recipe,SketchRepository.getByRef(ref).manifest) ||
        !isDeepStrictEqual(result,await getExhibitHandler({ref}))) throw Error('Stale experiment reference '+ref);
  }
  await note('Comparison',report_md);
  const cooked = await cookHandler({slices:[{stash_ref}],aim:question,report_md});
  if (!cooked.ok) throw Error('Notebook report failed for '+stash_ref);
  const summary = {ok:true,plan,folder_ref,stash_ref,cook_ref:cooked.cook_ref,chart,rows,verified:true};
  const notebook = await getStashHandler({stash_ref});
  if (plan.lesson) {
    const { publishLesson } = await import('./experiment-lesson.js');
    summary.lesson = await publishLesson({plan,runs,rows,folder_ref});
  }
  return { ...summary, report_md, archive:{input,plan,rows,notebook,runs,chart:SketchRepository.getByRef(chart.sketch_ref).manifest} };
}
