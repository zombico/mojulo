import { readSwirl } from './swirl.js';

// Each stroke renews independently. The floor turns against the rising helix.
// Keep the broad part below the face and let the last thin stroke travel higher.
const floor = {
  draw: 0.47,
  hold: 0.16,
  fade: 0.61,
  radius: 0.85,
  width: 0.24,
  turns: -0.94,
  spin: -1.83,
  bank: 0.72,
  rise: 0.14,
  wave: 0.062,
  color: '#ff823a',
};
const rise = {
  draw: 0.78,
  hold: 0.22,
  fade: 0.76,
  radius: 0.56,
  width: 0.32,
  turns: 1.16,
  spin: 1.83,
  bank: 1.1,
  twist: 2.4,
  rise: 1.36,
  wave: 0.11,
  color: '#ffc450',
};
const strokes = {
  power: [
    floor,
    { ...floor, delay: 0.13, radius: 0.93, width: 0.062, phase: 0.54, color: '#ffe8a3' },
    { ...rise, delay: 0.26 },
    { ...rise, delay: 0.52, phase: 3.14, radius: 0.65, width: 0.2, turns: 0.92, color: '#ff7640' },
    { ...rise, delay: 0.68, width: 0.054, phase: 1.47, rise: 2.07, draw: 0.67, color: '#fff3bb' },
  ],
  charge: [
    { ...floor, color: '#588cff', rise: 0.39 },
    { ...rise, z: 1.42, rise: -0.94, delay: 0.18, turns: -1.18, spin: -2.4, color: '#82deff' },
    { ...rise, z: 1.57, rise: -1.1, delay: 0.36, turns: -1.25, spin: -2.4, width: 0.08, color: '#e4ffff' },
  ],
  lift: [
    { ...rise, width: 0.18, color: '#ffad67' },
    { ...rise, delay: 0.37, phase: 2.8, width: 0.072, rise: 1.85, color: '#fff9c7' },
  ],
};
export const bodySwirlNames=Object.freeze(Object.keys(strokes));
export function bodySwirl(name) {
  if (!Object.hasOwn(strokes, name)) throw Error('swirl needs power, charge or lift');
  return readSwirl({ layers: strokes[name] }).swirl;
}
