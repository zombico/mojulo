// Film and exposure sheets share visual direction. A cast member's
// performance register and the set's hour are independent of this choice.
import { ensemble } from './depiction.js';
import { readVexar } from './vexar-recipe.js';

export const studioLooks = Object.freeze([
  'film',
  'anime',
  'world',
  'cels',
  'afterglow',
  'continuous',
  'animation',
  'pigment',
  'sculpt',
  'ensemble',
]);
export function studioLook(value) {
  if (value === 'imperfect-cel') return 'cels';
  if (!studioLooks.includes(value)) throw Error('look: ' + studioLooks.join(' | '));
  return value;
}
export function sceneLook(film, scene) {
  return studioLook(scene.look ?? film.look ?? 'film');
}
export function studioDirection(look, world) {
  switch (studioLook(look)) {
    case 'film':
    case 'anime':
      return undefined; // preserve existing renderer choices
    case 'world':
      return readVexar(world);
    case 'ensemble':
      return readVexar({ depiction: ensemble });
    case 'cels':
      return readVexar({ depiction: { all: 'afterglow', cast: 'cels' } });
    default:
      return readVexar({ depiction: look });
  }
}
export function blenderLook(look) {
  return ['anime', 'cels', 'afterglow', 'animation', 'ensemble'].includes(studioLook(look)) ? 'anime' : 'film';
}
