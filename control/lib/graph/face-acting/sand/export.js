import { sandPerformance } from '../sand.js';
import { fittedPage } from './bake.js';
import { surfaceRecipe } from './surface.js';
import { animateBody, bindBody, scenePerformance } from './motion.js';

export async function exportFitted(manifest,options,lookup) {
  const owner=manifest.persona?lookup(manifest.persona.hero):manifest;
  const hero=owner?.hero;
  if(!hero?.sandSurface)throw Error('A fitted portrait needs sandSurface on its saved hero');
  const surface=surfaceRecipe(hero.sandSurface);
  if(options.scene && (options.take!==undefined||!options.actor))throw Error('Use sand.scene with actor instead of take');
  if(options.actor && !options.scene)throw Error('sand.actor requires sand.scene');
  const perf=options.scene?scenePerformance(options.scene,options.actor):sandPerformance(manifest,options);
  let rig=null;
  if(options.body || options.scene){
    if(!hero.outfit)throw Error('Choose an outfit for a full body rehearsal');
    const {expandLayeredManifest}=await import('../../../mcp/tools/layered.js');
    const {recipe,dials}=expandLayeredManifest(owner);
    const sex=hero.cast==='female'?'female':'male';
    const bound=bindBody(recipe,dials,{sex,surface});
    rig=animateBody(bound,perf,sex);
  }
  const out=fittedPage(surface,perf,rig);
  if(rig)Object.assign(out.sand,{bodyFrames:rig.roots.length,settled:rig.settled,unreachable:rig.unreachable,bodyVersion:hero.physique?.laws});
  return out;
}
