import { createSketchHandler } from './sketch-mint.js';
import { mintStashHandler, mintDrawerHandler, gatherHandler } from './stash-mode.js';
import { cookHandler } from './cook.js';
import { getExhibitHandler } from './create-exhibit.js';

const esc = s=>s.replace(/[&<>`*_\[\]\\]/g,c=>'&#'+c.charCodeAt(0)+';');
const number = v=>Number(v.toFixed(5));
export async function publishLesson({plan,runs,rows,folder_ref}) {
  const {question,baseline,lesson,lab,x,y,unitX,unitY,fixed,limit,values}=plan;
  const {className,band,objective,minutes,prompt,stages}=lesson;
  const young=band.endsWith('primary'), advanced=['undergrad','professional'].includes(band);
  const display=v=>v+(unitX==='°'?'':' ')+unitX;
  const start=values.indexOf(baseline);
  const pair=lab==='projectile' ? rows.find(r=>r.value!==baseline&&r.measured===rows[start].measured) : null;
  const target=pair??rows.filter(r=>r.value!==baseline).at(-1);
  const a=display(baseline),b=display(target.value);
  const states=rows.map(({ref,value})=>({ref,label:display(value)}));
  const made=await createSketchHandler({title:question,folder_ref,manifest:{
    kind:'exhibit-states',title:x+' · '+y,label:x,control:'carousel',states,start,
  }});
  const {audit}=await getExhibitHandler({ref:made.ref,audit:true});
  const {stash_ref}=await mintStashHandler({title:question});
  for(const name of ['objectives','activities','assessment','materials','extensions','teacher_notes'])
    await mintDrawerHandler({stash_ref,name});
  const add=(drawer,body_md,side={})=>gatherHandler({stash_ref,drawer,type:'markdown',body_md,metadata:{lesson:side}});
  const step=(i,title,body,teacher_note,response)=>add('activities','# '+title+'\n\n'+body,
    {timing:stages[i]+' min',teacher_note,response});
  await add('objectives',esc(objective));
  await step(0,'Predict',`Before opening the model, compare ${a} with ${b}. ${young?'What do you think will change?':'Will the second result be larger, smaller or the same? Give a reason.'}`,
    'Collect predictions before showing results.'+(plan.prediction?' Suggested prediction — '+esc(plan.prediction):''),'My prediction');
  await step(1,'Investigate',`Start at ${a}. Switch to ${b}. ${prompt} Use the notebook to record ${y.toLowerCase()} for both runs (${unitY}).`,
    'In pairs, let one student control the exhibit and the other record the measurements. Swap after the first run.',
    'Measurements and units');
  await gatherHandler({stash_ref,drawer:'activities',type:'sketch',metadata:{
    sketch_ref:made.ref,label:'Use the same settings in the exhibit and the notebook.',
    lesson:{experiment:{lab,question,values,baseline,focus:target.value,rows}},
  }});
  const diff=number(target.delta);
  const answer=`${a} gives ${number(rows[start].measured)} ${unitY}. ${b} gives ${number(target.measured)} ${unitY}. The change is ${diff} ${unitY}.`;
  const times=lab==='projectile' ? ` Flight times are ${runs[start].result.T.toFixed(2)} s and ${runs[values.indexOf(target.value)].result.T.toFixed(2)} s respectively.` : '';
  await step(2,'Explain',young?'What stayed the same? Use the numbers to explain what you saw.':
    `Subtract the first measurement from the second. Compare the change with your prediction. ${lab==='projectile'?'Compare the flight times too.':''}`,
    answer+times,'My explanation');
  await step(3,'Exit ticket','Answer the check below on your own.','Look for two measurements and a condition held constant.');
  await add('assessment',`What does comparing ${a} and ${b} tell you about ${y.toLowerCase()}? Include one condition you kept fixed.`,
    {answer:answer+times+' Fixed conditions — '+fixed,response:'My conclusion'});
  await add('materials','One browser per pair or a shared projection. Use the notebook to compare both readings.');
  await add('extensions',advanced?'Identify an assumption that could change the result. Design a second comparison that tests it.':
    rows.length>2?'Predict the result at a third setting. Check it in the notebook.':'Choose another setting you would like to test and explain why.');
  await add('teacher_notes','Model limits — '+limit+'\n\nUse the teacher folder for preparation. Share the student copy separately.');
  const cooked=await cookHandler({slices:[{stash_ref}],aim:question,
    report_md:esc(className)+' · '+minutes+' min\n\n'+fixed,
    publication:{kind:'lesson_plan',style:{learner_band:band}}});
  if (!cooked.ok || cooked.skipped_items?.length) throw Error('Lesson publication incomplete.');
  return {stash_ref,exhibit_ref:made.ref,audit,cook_ref:cooked.cook_ref,outcome_dir:cooked.outcome_dir,
    teacher:'index.html',handout:'handout.html',student:'student.html',minutes,band};
}
