import { validateRig, bindLayered, layeredClip } from '../polygonizer/station-loft-rig.js';
import { poseLayered } from '../polygonizer/hero-gesture.js';
import { compileLayered } from '../polygonizer/station-loft.js';

// Compile a cast member once. Resolve the register only AFTER skinning.
export function rigPlayer(recipe) {
  const mesh = compileLayered(recipe),
    R = validateRig(recipe.rig),
    skin = bindLayered(mesh, recipe, R);
  const clips = new Map();
  let last, posed;
  return ({ clip, phase }) => {
    if (!Object.hasOwn(recipe.clips ?? {}, clip)) throw Error('Unknown rig clip ' + clip);
    if (!clips.has(clip)) clips.set(clip, layeredClip(recipe.clips[clip], R));
    if (!last || last.clip !== clip || last.phase !== phase) {
      posed = poseLayered(mesh, recipe, clips.get(clip)(phase), { R, skin }).mesh;
      last = { clip, phase };
    }
    return posed;
  };
}
