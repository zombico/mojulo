// Read-only index over the live tables. No renderer or second set of specs.
import { inventory, OEM } from './index.js';
import { swirls, swirlPreset } from './swirl.js';
import { bodySwirlNames } from './body-swirl.js';
import { SPRITE_VERBS } from '../game/glyph-sfx-sprites.js';
import { LOOKS, PRINT_NAMES, FILAMENTS } from '../playscape/elements/elements.js';
import { MOMENTS } from '../playscape/elements/moments.js';
import { EXPLOSIONS } from '../playscape/elements/explosions.js';

import { score } from './score-data.js';
export { score };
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
