import { floorBounce } from '../polygonizer/house-light.js';
import { sceneHouseLight } from './house-context.js';
import { depiction } from './depiction.js';

// A studio with no authored world has a neutral horizon and a diffuse floor.
const studio = {
  light: sceneHouseLight({ overrides: { ambient: [0.29, 0.32, 0.39], key: [1.09, 1.01, 0.92] } }),
  night: 0,
  rim: [0.085, 3],
  bases: { floor: [0.33, 0.16, 0.065], foliage: [0.14, 0.22, 0.11], water: [0.15, 0.3, 0.42] },
  air: { zenith: [0.18, 0.26, 0.39], horizon: [0.56, 0.63, 0.72], fog: [0.56, 0.63, 0.72], density: 0 },
};
export function houseFrame({
  world = studio,
  paint = world.bases,
  light = world.light ?? sceneHouseLight(),
  toLight = light.toLight,
  airOn = true,
  rimOn = true,
} = {}) {
  const { key, ambient } = light.house;
  return {
    ...light,
    world,
    paint,
    airOn,
    rimOn,
    toLight,
    house: { ...light.house, bounce: floorBounce(paint.floor, key, ambient) },
  };
}
// Accept the period caption's depiction descriptor and preserve its era and
// style card. A drawing pass is independent of that card and the cube filter.
export function composeDepiction(description = {}, world = {}, treatment = 'continuous') {
  const { era = null, look = null } = description.depiction ?? description;
  return { era, look, register: world.register ?? null, roles: depiction(treatment) };
}
