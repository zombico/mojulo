import { slashStudy } from './gesture.js';
import { sharedPose, bindPair as solve } from '../vajra/shared-grip.js';
import { weaponKeys } from './weapon-keys.js';
export const greatsword = Object.freeze({ spacing: 170, reach: 1150, pommel: 258 });
export const bindPair = (p, center, z, poles, swivel, weapon = greatsword) =>
  solve(p, center, z, poles, swivel, weapon);
export const heavyPose = (f, t) => sharedPose(f, t, greatsword, weaponKeys.greatsword);
export function greatStudy(pair, steps = 156) {
  return slashStudy(pair, steps).map((row) => row.map((f, i) => heavyPose(f, (i * 39) / steps)));
}
