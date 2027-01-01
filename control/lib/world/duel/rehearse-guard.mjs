import {composeLive} from '../../graph/worlds/controllable/compose.js';
import {startSwordGame, swordScene} from '../sword-game.js';
import {ironGuard} from './guard.mjs';

const engine = composeLive();
export function rehearseGuard(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('Expected a guarded sword rehearsal.');
  const {trials,...settings} = input;
  const {recipe} = swordScene(settings);
  if (!recipe.dodge || !recipe.lock) throw Error('The guarded encounter requires roll and lock.');
  if (!Array.isArray(trials) || !trials.length || trials.length>12) throw Error('Supply 1–12 trials.');
  const results = trials.map(keys=>{
    if (typeof keys!=='string'|| !/^[WSADFRJ.]{1,24}$/.test(keys)) throw Error('Use 1–24 available keys.');
    const game = ironGuard(startSwordGame,engine,recipe);
    const trace = [game.read()];
    let outcome = 'open';
    for (const key of keys) {
      for(let i=0;i<6 && outcome==='open';i++) {
        outcome=game.step({
          forward:+(key==='W')-+(key==='S'),strafe:+(key==='D')-+(key==='A'),
          fire:key==='F'&&i===0,roll:key==='R'&&i===0,jump:key==='J'&&i===0,jumpHeld:key==='J'
        });
      }
      trace.push(game.read());
      if(outcome!=='open') break;
    }
    return {keys,outcome,trace};
  });
  return {recipe,results};
}
