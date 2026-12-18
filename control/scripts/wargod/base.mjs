import { schoolPoses } from '../../lib/graph/gameworld/temple-room.js';
import { runTemple } from '../../lib/graph/gameworld/temple.js';
import { slashStudy } from '../../lib/graph/versus/gesture.js';
import { compileWeaponMotion } from '../../lib/graph/versus/weapon-motion.js';
const pair = runTemple({ discipline: 'sword' }, schoolPoses()).pair,
  steps = 624,
  source = slashStudy(pair, steps);
export const clips = Object.fromEntries(
  ['sword', 'katana', 'greatsword', 'staff'].map((id) => [id, compileWeaponMotion(pair, id, { source, steps }).frames]),
);
