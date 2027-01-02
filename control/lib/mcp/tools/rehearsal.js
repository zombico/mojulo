import { SketchRepository } from '@/lib/db/repositories/sketches';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { outcomeDirFor, outcomeUrlFor } from '@/lib/outcomes-paths';
import { directionSchema } from '@/lib/graph/shoot/direction';

const rooms=['movement','traversal','camera','contact'];
// These links are data so the manual can resolve the current pack for each card.
const studyField=(description,tool,id)=>({type:'object',description,guide:{tool,args:{id}}});
export const rehearseSchema={
  type:'object',additionalProperties:false,required:['study'],
  description:'Review without saving or building the campaign. Compare operative defaults on a hero, preview coverage of a world or inspect a scene clock.',
  properties:{
    study:{enum:[...rooms,'temple','cinematography','performance','cutscene','competition','interface','decision','observe','painting','matter']},
    painting:studyField('Brushes and movable parts. Use sample "landing" with a recorded decision to project its first arrival.','get_sketch_vocab','word-painter'),
    matter:studyField('Local terrain, soil, rain, sand, footprints and history.','get_game_vocab','earth'),
    decision:studyField('Built island course. Give route and omit. Returns landing time and live material contact.','get_game_vocab','game-decision'),
    interface:studyField('A HUD, a menu or both.','get_play_vocab','game-interface'),
    competition:studyField('Track plan or a public move sequence.','get_game_vocab','battle-city'),
    temple:{type:'object',additionalProperties:false,description:'Choose a discipline, a solo weapon or a three-cut rail. Rail takes no other settings. Solo weapons accept student and rank.',properties:{
      discipline:{enum:['hands','sword','spell','seal']},
      student:{enum:['Sentinel','Duelist','Conqueror','Dancer']},
      instructor:{enum:['Sentinel','Duelist','Conqueror','Dancer']},
      rank:{enum:[0,1,2]},sidestep:{enum:[0,210,390]},range:{enum:[-60,0,120]},
      genre:{enum:['grounded','heroic','duel']},tempo:{enum:[.75,1,1.25]},
      weapon:{enum:['sword','katana','axe','warhammer','spear']},
      rail:{enum:['fable-of-artesia','ebon-spirits','fallen-angel']}
    }},
    actor:{type:'string',description:'hero on the given gameworld, or a minted hero sketch ref. Omit both refs for the sample cast.'},
    compare:{const:true},interactive:{const:true},
    direct:directionSchema,level:{type:'string'},scene:{type:'string'}
  }
};

async function page(html,study){
  const id='rehearsal_'+createHash('sha256').update(html).digest('hex').slice(0,20);
  const dir=outcomeDirFor(id),file=study+'.html';
  await mkdir(dir,{recursive:true});
  await writeFile(join(dir,file),html);
  return {path:join(dir,file),url:outcomeUrlFor(id)+file};
}

export async function rehearse(input,{game,heroRefOf}){
  const {ref,rehearse:r}=input;
  if(!r || typeof r!=='object' || Array.isArray(r) ||
     !rehearseSchema.properties.study.enum.includes(r.study) ||
     Object.keys(input).some(k=>!['ref','rehearse'].includes(k)) ||
     Object.keys(r).some(k=>!Object.hasOwn(rehearseSchema.properties,k)) ||
     [r.interactive,r.compare].some(x=>x!==undefined&&x!==true))
    throw Error('rehearse needs a study on its own with optional ref');
  const {study,actor}=r;
  const base={ok:true,saved:false,study,recipe:input};
  if (study === 'painting') {
    if (Object.keys(r).some(k=>!['study','painting','decision'].includes(k))) throw Error('Use painting with optional decision only.');
    let level;
    if (ref!==undefined) {
      const book=game(ref);
      const key=book.quick?.gaps && Object.keys(book.made??{}).find(k=>k.startsWith('level-'));
      level=key && SketchRepository.getByRef(book.made[key].ref);
      if (!level) throw Error('Supply a built island game book or omit ref to paint freely.');
    }
    const {paintingEdition}=await import('@/lib/graph/visual-development/edition');
    return paintingEdition(input,level);
  }
  if (r.painting!==undefined) throw Error('Use painting with study painting.');
  if (study === 'matter') {
    if(ref!==undefined||Object.keys(r).some(k=>!['study','matter'].includes(k)))throw Error('Use study matter alone without a ref.');
    const {earthReport,readEarth}=await import('@/lib/graph/materials/earth');
    const conditions=readEarth(r.matter);
    const {emitThreeWorld}=await import('@/lib/graph/scene/scene-three');
    const html=emitThreeWorld({title:'The Inheritance of Matter',bg:'#151914',chrome:false,hud:false,inline:true,
      cameras:[{worldFraming:{cameraPosition:[.13,-1.24,1.43],lookAt:[0,0,0],horizontalFov:54}}],
      earthMatter:{conditions,origin:[0,0,0]}});
    return {ok:true,study,saved:false,report:earthReport(conditions),...await page(html,study)};
  }
  if(r.matter!==undefined)throw Error('Use matter with study matter.');
  if (study === 'observe') {
    if (!ref || Object.keys(r).length!==1) throw Error('Give a game book ref and study observe alone.');
    const book=game(ref);
    const key=book.quick?.gaps && Object.keys(book.made ?? {}).find(k=>k.startsWith('level-'));
    const level=key && SketchRepository.getByRef(book.made[key].ref);
    if (!level) throw Error('Build an island course before observing it.');
    const {observeCourse}=await import('@/lib/graph/game/course-observe');
    return {...base,report:await observeCourse(level)};
  }
  if (study === 'decision') {
    if (!ref || Object.keys(r).some(k=>!['study','decision'].includes(k))) throw Error('Give ref and decision alone.');
    const book=game(ref);
    const key=book.quick?.gaps && Object.keys(book.made ?? {}).find(k=>k.startsWith('level-'));
    const level=key && SketchRepository.getByRef(book.made[key].ref);
    if (!level) throw Error('Build an island course before rehearsing its decisions.');
    const {compareDecision}=await import('@/lib/graph/game/course-decision');
    const {recording,...report}=await compareDecision(level,r.decision);
    if (!recording) return {...base,report};
    base.recipe={ref,rehearse:{...r,decision:{...r.decision,recording}}};
    const {decisionReview}=await import('@/lib/graph/game/decision-review');
    const edition=await page(decisionReview(report,base.recipe),study);
    const {traces,...summary}=report;
    if(summary.withPress.landing)summary.paint='Copy recipe.rehearse.decision into workingEdits.painting.rehearse.decision and set painting.sample to "landing". Keep the recording for later edits.';
    return {...base,report:summary,...edition};
  }
  if (r.decision!==undefined) throw Error('decision settings require study decision.');
  if (study === 'interface') {
    if (ref!==undefined || Object.keys(r).some(k=>!['study','interface'].includes(k)))
      throw Error('Interface practice uses a disposable state. Give interface alone without a game ref.');
    const {interfaceStudy} = await import('@/lib/graph/playscape/ui/interface-study');
    const {report,html} = interfaceStudy(r.interface);
    return {...base,report,...await page(html,study)};
  }
  if (r.interface!==undefined) throw Error('interface settings require study interface.');
  if (study === 'competition') {
    const spec = r.competition === undefined ? {} : r.competition;
    if (!spec || typeof spec !== 'object' || Array.isArray(spec) ||
        Object.keys(r).some(k => !['study','competition'].includes(k)) ||
        (ref !== undefined && (typeof ref !== 'string' || !ref)))
      throw Error('Use study competition with competition settings alone. Only board practice uses ref.');
    const trial = ref === undefined
      ? (await import('@/lib/graph/contest/practice-meet')).meetPractice(spec)
      : (await import('@/lib/graph/tabletop/practice')).practiceBoard(SketchRepository.getByRef(ref)?.manifest, spec);
    const {html,...review} = trial;
    return {...base,...review,...await page(html,study)};
  }
  if (r.competition !== undefined) throw Error('competition settings require study competition.');
  if(study==='temple'){
    if(ref!==undefined||Object.keys(r).some(k=>!['study','temple'].includes(k)))
      throw Error('Temple uses a practice rig. Supply only study and temple.');
    const fields=rehearseSchema.properties.temple.properties;
    if(r.temple!==undefined&&(!r.temple||typeof r.temple!=='object'||Array.isArray(r.temple)||
      Object.entries(r.temple).some(([k,v])=>!Object.hasOwn(fields,k)||!fields[k].enum.includes(v))))
      throw Error('Invalid Temple settings. See rehearsal-studio.');
    const {templeStudy,templePage}=await import('@/lib/graph/gameworld/temple-study.js');
    const trial=templeStudy(r.temple);
    return {...base,rig:'practice proxy',report:trial.report,...await page(templePage(trial),study)};
  }
  if(r.temple!==undefined)throw Error('Temple settings require study temple');
  if(rooms.includes(study)){
    if(r.direct||r.level||r.scene|| (actor!==undefined && (typeof actor!=='string'||!actor))) throw Error('Actor rooms take actor, compare and interactive');
    const world=ref?game(ref):null;
    const hero=actor && actor!=='hero'?actor:world?heroRefOf(world,ref):null;
    const {renderStudy}=await import('@/lib/graph/rehearsal/rooms');
    const source=hero ? SketchRepository.getByRef(hero)?.manifest?.hero : null;
    if(hero && !source) throw Error('Rehearsal needs a minted humanoid hero at '+hero);
    const html=await renderStudy(study,source,world?.player);
    return {...base, actor:hero||'sample',rig:!source||source.form==='realistic'?'practice proxy':'play',comparison:'Standard vs operative practice settings',...await page(html,study)};
  }
  if(actor||r.compare) throw Error('Use subjects inside direct for this study');
  if(study==='cinematography'){
    if(!ref||!r.direct?.intent||r.level||r.scene) throw Error('Cinematography needs a world sketch ref and direct.intent');
    const {forgeMotionHandler}=await import('./motion');
    const out=await forgeMotionHandler({subject:{world_ref:ref},direct:{...r.direct,preview:true}});
    return {...base,...out,recipe:{ref,rehearse:{study,direct:out.direct}}};
  }
  const {timeline}=await import('@/lib/graph/rehearsal/timeline');
  let scenes,sequence,recipe=input;
  if(r.direct){
    if(ref||r.level||r.scene||!r.direct.moments) throw Error('Supply direct.moments alone or ref, level and scene');
    const {forgeMotionHandler}=await import('./motion');
    sequence=await forgeMotionHandler({direct:r.direct});
    scenes=sequence.live;
    recipe={rehearse:{study,direct:sequence.direct}};
  }else{
    if(!ref||!r.level||!r.scene) throw Error('Supply a gameworld ref, level and scene or direct.moments');
    const world=game(ref),level=world.levels?.[r.level];
    const scene=level?.scenes?.find(s=>s.id===r.scene);
    if(!scene) throw Error('Unknown scene '+r.level+'/'+r.scene);
    const {directLevelScene}=await import('@/lib/graph/shoot/exchange');
    scenes=[directLevelScene(scene,level.seed??world.seed??0,world.levels)];
  }
  return {...base,recipe,scenes,plan:sequence?.plan,format:'Interactive timing sheet',...await page(timeline(scenes,study),study)};
}
