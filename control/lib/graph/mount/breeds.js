// Art-direction ratios relative to the riding horse. Pace is a game tuning at a gallop,
// not measured racing performance. Coat stays independently selectable.
// cells selects a closed mesh for [realistic, stylized] at each build's dimensions.
export const BREEDS = Object.freeze({
  arabian:      { cells: [65, 58], coat: 'grey',     leg: .96, neck: 1.04, rise: .08, head: .91, ear: .88, hoof: .97, girth: .94, crest: .97, mane: 1.18, lift: 1.07, pace: 1.06 },
  thoroughbred: { cells: [65, 53], coat: 'bay',      leg: 1.04, neck: 1.1, rise: -.06, head: .98, ear: .98, hoof: .96, girth: .88, crest: .86, mane: .55, lift: .94, pace: 1.10 },
  friesian:     { cells: [57, 54], coat: 'black',    leg: 1.01, neck: 1.08, rise: .12, head: 1.05, ear: 1, hoof: 1.1, girth: 1.11, crest: 1.23, mane: 1.55, lift: 1.24, pace: .96, feather: .65 },
  clydesdale:   { cells: [58, 54], coat: 'bay',      leg: 1.09, neck: 1.03, rise: .05, head: 1.14, ear: 1.1, hoof: 1.24, girth: 1.19, crest: 1.29, mane: 1.09, maneRange: [.12, .84], lift: 1.08, pace: .85, feather: 1, markings: { blaze: true, stocking: ['LF', 'RF', 'LH', 'RH'] } },
  mustang:      { cells: [53, 52], coat: 'buckskin', leg: .91, neck: .91, rise: -.05, head: .96, ear: 1, hoof: 1.06, girth: 1.09, crest: 1.09, mane: .98, lift: 1, pace: 1.02 },
  pony:         { cells: [52, 59], coat: 'palomino', leg: .79, neck: .76, rise: .01, head: .88, ear: .85, hoof: 1.17, girth: 1.26, crest: 1.26, mane: 1.34, lift: 1.12, pace: .87 },
});
export function breedOf(name) {
  if (name === undefined) return null;
  if (typeof name !== 'string' || !Object.hasOwn(BREEDS, name)) throw new Error('mount: breed must be one of ' + Object.keys(BREEDS).join(', '));
  return BREEDS[name];
}
