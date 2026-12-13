import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { moduleDir } from '../../module-dir.js';

const rooms = {
  movement:()=>import('./movement.js'),
  traversal:()=>import('./movement.js'),
  camera:()=>import('./camera.js'),
  contact:()=>import('./contact.js')
};

export async function renderStudy(study, source, player) {
  if (!Object.hasOwn(rooms,study)) throw Error('Unknown rehearsal room');
  const root=moduleDir(import.meta.url,'lib/graph/rehearsal');
  const cast=JSON.parse(await readFile(join(root,'../../../scripts/spikes/jericho/cast.json'),'utf8'));
  if (source) {
    // Reuse the stored actor's own plan and proportions, adding the practice
    // clips only to the temporary in-memory copy.
    const {plan,recipe,...hero}=source;
    // Keep detailed anatomical rigs out of the repeated practice loop.
    // The same lightweight proxy is used by the standalone Jericho reviews.
    if (hero.form === 'realistic') {
      const {outfit,palette,hair}=hero;
      cast.hero.mint.spec={cast:hero.cast,outfit,palette,hair:typeof hair==='string'?hair:'swept',
        clips:{...cast.hero.mint.spec.clips,...hero.clips}};
    } else cast.hero.actor={hero:{...hero,grade:'play',clips:{...cast.hero.mint.spec.clips,...hero.clips},
      motion:{...hero.motion,sprint:true,rollForward:true,speedVault:true}}};
    cast.hero.moves={...cast.hero.moves,...player?.clips};
  }
  return (await rooms[study]()).renderRoom(cast,study);
}
