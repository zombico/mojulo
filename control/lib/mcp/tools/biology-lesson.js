import {biologyDesign} from '../../graph/exhibit/rails/biology-design.js';
import {oxygen} from '../../graph/views/bio/exchange.mjs';
import {transport} from '../../graph/views/bio/transport.mjs';
import {leafTransfer,strand} from '../../graph/views/bio/atlas.mjs';
import {nodes} from '../../graph/exhibit/rails/biology.js';
import {studioSource} from '../../outcomes/resolvers/biology.js';

const plain=s=>s.replace(/[&<>`*_\[\]\\#~!|]/g,c=>'&#'+c.charCodeAt(0)+';');
function checks(){
 const trial=transport().at(-1),wide=transport({area:2}).at(-1);
 const pairs=strand(nodes.dna.recipe.params.sequence);
 return {
  alveoli:'Look for the wall between the air space and the blood vessels. The opening in the model is a viewing cut.',
  exchange:'At 12 and 6 kPa the reference rate is '+oxygen().rate+'×. Doubling area gives '+oxygen({area:2}).rate+'×. Equal pressures give zero net transfer.',
  transport:'Step 40 at default flow and demand. Doubling area changes net entry from '+trial.net.toFixed(2)+' to '+wide.net.toFixed(2)+' model units. Tissue use stays at '+trial.used.toFixed(2)+' units.',
  blood:'Compare the disc and sphere at equal volume. Rotating the cell changes its silhouette, while its surface area stays constant.',
  animal:'Look for a nucleus and mitochondria. This generalized cell differs from a mature human red cell.',
  plant:'Look for both chloroplasts and mitochondria around the central vacuole.',
  energy:'Photosynthesis releases oxygen. Aerobic respiration uses it. Moving dots indicate direction only.',
  dna:'Compare the opening and closing pairs. '+[pairs[0],pairs.at(-1)].map(p=>p.index+' = '+p.base+'–'+p.partner).join(', ')+'.',
  mirror:'Rotation alone cannot reverse handedness. This is a mathematical analogy.',
  leaf:'With inside CO₂ at 0.5, half and full aperture give '+leafTransfer(.5,.5)+' and '+leafTransfer(1,.5)+' model units inward. The sign reverses above 1.',
 };
}
export async function biologyLesson(input){
 const {catalog,recipe,plan}=biologyDesign(input);
 if(catalog)return {ok:true,preview:true,catalog};
 if(input.preview)return {ok:true,preview:true,plan,call:{design:recipe}};
 // Resolve runtime dependencies before creating a stash.
 await studioSource();
 const {mintStashHandler,mintDrawerHandler,gatherHandler}=await import('./stash-mode.js');
 const {cookHandler}=await import('./cook.js');
 const {stash_ref}=await mintStashHandler({title:plan.question});
 for(const name of ['objectives','activities','assessment','materials','teacher_notes'])
  await mintDrawerHandler({stash_ref,name});
 const add=(drawer,body_md,lesson={})=>gatherHandler({stash_ref,drawer,type:'markdown',body_md,metadata:{lesson}});
 const key=checks();
 const {className='Biology',objective,band='secondary'}=plan.lesson||{};
 const print={
  exchange:'On paper, multiply the relative area by the oxygen pressure difference and divide by 6 kPa times relative thickness. Compare areas 1 and 2 at 12 kPa air, 6 kPa blood and thickness 1.',
  transport:'On paper, tissue starts with 0.60 units. With no delivery and 6 units requested in total, how much demand goes unmet?',
  leaf:'On paper, multiply open fraction by (1 − inside CO₂ ratio). Compare 0.5 and 1.0 open fractions at an inside ratio of 0.5.',
  dna:'On paper, use A–T and G–C to pair the first and last bases of '+nodes.dna.recipe.params.sequence+'.',
 };
 await add('objectives',objective?plain(objective):'Connect observations from at least two studies and explain one model limitation.',{biology:recipe});
 await add('activities','# Predict\n\nWrite a prediction before opening the first study.',{timing:'2 min',response:'My prediction'});
 for(const stop of plan.stops){
  await add('activities','# '+stop.name+'\n\n'+[stop.bridge,stop.prompt,stop.limit,print[stop.id]].filter(Boolean).join('\n\n'),
    {timing:stop.minutes+' min',response:'Evidence from '+stop.name,teacher_note:key[stop.id]});
 }
 await add('assessment','Use two observations to answer the opening question. Explain what the models leave out.',
  {answer:'Check that each claim is supported by the chosen study. Label assumptions and distinguish illustrations from measured results.',response:'My conclusion'});
 await add('materials','Use a current browser with WebGL 2 or work through the printed prompts. Save the notebook before closing.');
 const sources=[];
 if(plan.steps.some(id=>['exchange','transport','blood','alveoli'].includes(id)))sources.push('[Oxygen transport](https://www.ncbi.nlm.nih.gov/books/NBK54103/)');
 if(plan.steps.includes('dna'))sources.push('[Base pairs](https://www.genome.gov/genetics-glossary/Base-Pair)');
 if(plan.steps.some(id=>['plant','leaf','energy','animal'].includes(id)))sources.push('[Energy in photosynthetic cells](https://pubmed.ncbi.nlm.nih.gov/27087668/)');
 if(sources.length)await add('teacher_notes','Background reading · '+sources.join(' · '));
 await add('teacher_notes','Reserve the last two minutes for the conclusion. Share student.html or the printable handout. Keep the teacher plan separate.');
 const cooked=await cookHandler({slices:[{stash_ref}],aim:plan.question,report_md:plan.minutes+' min · '+plain(className)+'\n\nStudies authored by Astra. Mojulo’s creator initiated the research and approved its overall direction.',
  publication:{kind:'lesson_plan',style:{learner_band:band}}});
 if(!cooked.ok||cooked.skipped_items?.length)throw Error('Incomplete biology lesson publication.');
 return {ok:true,preview:false,plan,stash_ref,cook_ref:cooked.cook_ref,outcome_dir:cooked.outcome_dir,
  files:{student:'student.html',teacher:'index.html',print:'handout.html',studio:'studio.html',recipe:'recipe.json'}};
}
