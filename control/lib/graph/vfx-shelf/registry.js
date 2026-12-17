// Read-only index over the live tables. No renderer or second set of specs.
import { inventory, OEM } from './index.js';
import { swirls, swirlPreset } from './swirl.js';
import { bodySwirlNames } from './body-swirl.js';
import { SPRITE_VERBS } from '../game/glyph-sfx-sprites.js';
import { LOOKS, PRINT_NAMES, FILAMENTS } from '../playscape/elements/elements.js';
import { MOMENTS } from '../playscape/elements/moments.js';
import { EXPLOSIONS } from '../playscape/elements/explosions.js';

// Seconds from the initiating event. A number is an instantaneous trigger,
// [offset, lifetime] is a sustained status. Simulation owns hits and cancels.
const beats = {
  'solar-invocation': [[0, 1.85], [0.42, 2.46], [1.21, 1.85], 2.68, [2.87, 3.65]],
  'winter-gate': [[0, 1.65], [0.74, 2.6], [1.38, 1.8], 2.18, [2.43, 4.3]],
  'wyrm-call': [[0, 1.2], [0.25, 1.53], [0.68, 1.44], 1.42, [1.61, 3.3]],
  'azure-helix': [0],
  'forked-storm': [0],
  'hunting-flame': [0],
  'comet-swarm': [0],
  'tidal-strike': [0, [0.16, 2.85]],
  'forge-hit': [0, 0.17],
  'fault-break': [0, 0.23],
  'vacuum-collapse': [[0, 1.38], 1.02, 1.38],
  'storm-step': [0, [0.045, 0.48], 0.54],
  'jet-start': [0, [0.09, 0.73], 0.88],
  'petal-step': [
    [0, 0.94],
    [0.23, 1.08],
    [1.06, 1.45],
  ],
  'sun-ward': [0, [0.11, 3.75], [3.64, 0.89]],
  overcharge: [[0, 0.43], [0.14, 1.57], 1.65],
  'frost-lock': [0, [0.28, 3.48], 3.56],
  ascend: [
    [0, 1.82],
    [0.72, 2.84],
    [3.23, 2.12],
  ],
  'shadow-arrival': [[0, 1.14], 0.89, 1.19],
  portal: [[0, 1.58], [0.48, 3.35], 3.66],
  'ash-fall': [[0, 6.8]],
  'dust-devil': [[0, 3.65]],
  waypoint: [
    [0, 3.25],
    [2.73, 1.06],
  ],
  treasure: [[0, 2.68], 2.24],
};
export function score(id) {
  return OEM[id].layers.map(({ cue }, i) => {
    const b = beats[id][i];
    return Array.isArray(b) ? { cue, at: b[0], seconds: b[1] } : { cue, at: b };
  });
}
const anchor = {
  field: 'ground',
  filaments: 'actor',
  look: 'actor',
  aura: 'actor',
  body: 'actor',
  print: 'actor',
  wake: 'ground',
  swirl: 'ground',
  beam: 'target',
  moment: 'point',
  explosion: 'point',
  sprite: 'placed',
};
const techniques = {
  field: 'Taiji',
  filaments: 'stroke',
  look: 'status',
  aura: 'shells',
  body: 'ribbon',
  print: 'vector atlas',
  wake: 'field',
  swirl: 'ribbon',
  beam: 'strand',
  moment: 'moment',
  explosion: 'spray',
  sprite: 'sprite',
};
export function registry(filter = {}) {
  if (
    !filter ||
    typeof filter !== 'object' ||
    Array.isArray(filter) ||
    Object.entries(filter).some(
      ([k, v]) => !['kind', 'anchor', 'name', 'level'].includes(k) || typeof v !== 'string',
    )
  )
    throw Error('catalog accepts kind, anchor, name or level');
  const out = [];
  const groups = {
    ...inventory(),
    field: inventory().wake,
    filaments: FILAMENTS,
    swirl: Object.keys(swirls),
    body: bodySwirlNames,
    print: PRINT_NAMES,
    sprite: Object.keys(SPRITE_VERBS),
  };
  for (const [kind, names] of Object.entries(groups))
    for (const name of names) {
      const look = kind === 'look' ? LOOKS[name] : null;
      const layers = look
        ? Object.keys(look).filter((k) => k !== 'color' && look[k] && (!Array.isArray(look[k]) || look[k].length))
        : [];
      const seconds =
        kind === 'moment'
          ? MOMENTS[name].dur
          : kind === 'explosion'
            ? EXPLOSIONS[name].dur
            : kind === 'swirl'
              ? swirlPreset(name).dur
              : undefined;
      const route =
        kind === 'sprite'
          ? 'world.sfx'
          : kind === 'swirl'
            ? 'vfx.swirl'
            : kind === 'beam'
              ? 'then.beam'
              : kind === 'moment'
                ? 'then.puff'
                : kind === 'explosion'
                  ? 'then.explode'
                  : kind === 'body'
                    ? 'look.swirl'
                    : kind === 'look'
                      ? 'then.status.look'
                      : 'look.' + kind;
      out.push({
        id: kind + '.' + name,
        kind,
        name,
        anchor: anchor[kind],
        level: ['field', 'filaments', 'body', 'print', 'swirl', 'aura', 'wake'].includes(kind)
          ? 'primitive'
          : 'preset',
        technique: techniques[kind],
        route,
        ...(seconds ? { seconds } : {}),
        ...(layers.length ? { layers } : {}),
        ...(kind === 'print' && name === 'ward'
          ? { requires: 'shield' }
          : kind === 'filaments' && ['enchant', 'sparkle', 'heal', 'drain', 'ward'].includes(name)
            ? { requires: name === 'ward' ? 'shield or motes' : 'motes' }
            : {}),
      });
    }
  for (const r of Object.values(OEM))
    out.push({
      id: 'recipe.' + r.id,
      name: r.id,
      level: 'recipe',
      kind: 'recipe',
      anchor: r.anchor,
      route: 'vfx.recipe',
      technique: 'composition',
      layers: r.layers.map((l) => l.kind + '.' + l.name),
    });
  return out.filter((row) => Object.entries(filter).every(([k, v]) => row[k] === v));
}
