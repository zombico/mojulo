// Build at authoring time. Only fixed source and validated scalar settings enter the page.
import {readFileSync} from 'node:fs';
import {headroom, admission} from '../../machine/wake.mjs';

export async function exportDuel(recipe, {budget = Infinity, measure = headroom, pace = 0.4} = {}) {
  const decision = admission(measure(), budget, 112);
  if (!decision.fits) return {status: 'deferred', decision};
  if (![0.4, 1].includes(pace)) throw Error('Select practice or full speed.');
  const {swordScene, startSwordGame} = await import('../sword-game.js');
  const {emissionSource} = await import('../../graph/worlds/controllable/compose.js');
  const scene = swordScene(recipe);
  if (!scene.recipe.dodge || !scene.recipe.lock) throw Error('This duel requires roll and target lock.');
  const normal = swordScene({preset: 'third-person-sword'});
  const read = path => readFileSync(new URL(path,import.meta.url),'utf8');
  const root = '../../../public/vendor/three/';
  const moduleURL = js => 'data:text/javascript;base64,'+Buffer.from(js).toString('base64');
  const imports = {
    core:moduleURL(read(root+'three.core.min.js')),
    three:moduleURL(read(root+'three.module.min.js').replaceAll('"./three.core.min.js"','"core"'))
  };
  const start = `
    const live = ${emissionSource({hitstop:true})}, flat = {ground:()=>0};
    const round = n => Math.round(n * 1000) / 1000;
    const setups = ${JSON.stringify([scene,normal])};
    const swordScene = input => structuredClone(setups.find(s => s.recipe===input ||
      Object.keys(s.recipe).every(k=>input[k]===s.recipe[k])));
    const defaultPace = ${pace};
    ${startSwordGame.toString()}
  `;
  const js = ['import * as T from "three";', start, read('primitives.mjs')+read('stage.mjs').replace('/*lamps*/',()=>read('lamps.mjs')).replace('/*halls*/',()=>read('halls.mjs')),read('fighters.mjs'),read('play.mjs')].join('\n');
  const html = read('page.html')
    .replace('<!--vendor-->',()=> '<!--'+read(root+'LICENSE')+'-->\n<script type="importmap">'+JSON.stringify({imports})+'</script>')
    .replace('/*game*/',()=> js.replace(/<\/script/ig,'<\\/script'));
  return {status:'ok',decision:{...decision,after:measure().rss},html};
}
