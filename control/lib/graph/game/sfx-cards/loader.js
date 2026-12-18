/**
 * SFX vocabulary loader — one card per VERB on the game-UI-language SFX shelf
 * (game-ui-language.plan.md, U4). Generated from the registry (glyph-sfx.js) so the discoverable
 * shelf can never drift from the composer. Each card carries the verb's routing phrases +
 * mechanism + default params + the manifest usage shape, so an agent finds an effect by intent
 * (semantic_search({ kinds: ['game_sfx'] })) and reads the manual (get_game_vocab({ id: 'sfx-<verb>' })).
 */

import { SPRITE_VERBS } from '../glyph-sfx-sprites.js';
import { SFX_VERBS, SFX_VERB_IDS } from '../glyph-sfx.js';

const MECHANISM_NOTE = {
  bead: 'emission beads travelling a parametric path (a wisp with a comet trail)',
  field: 'an emission volume (a soft glow field)',
  extinction: 'an absorbing core with a luminous edge',
};

function renderCard(verb) {
  const v = SFX_VERBS[verb];
  const live = SPRITE_VERBS[verb];
  const dflt = { ...(live || v).defaults };
  const color = dflt.color;
  delete dflt.color;
  const body = [
    '## What it is', '', v.summary, '',
    `Mechanism: **${v.mechanism}** — ${MECHANISM_NOTE[v.mechanism]}. The legacy volume composer uses a minimum of ${v.steps} steps.`, '',
    live ? 'Game manifests render deterministic moving sprites with geometry for trails, glints and energy fields where applicable.' :
      'Game manifests skip this effect. Apply the kokusen status look to a character for black lightning.', '',
    '## Default params', '',
    '```json',
    JSON.stringify({ color, ...dflt }, null, 2),
    '```',
    'Set color, size and rate directly on the layer. Put path parameters in params.', '',
    '## Use in a world manifest', '',
    '```json',
    JSON.stringify({ sfx: [{ verb, on: 'pickup-1' }, { verb, at: [4, 0, 0], color, params: {} }] }, null, 2),
    '```',
    'Set at to world coordinates or use on to resolve an entity position when building the scene.',
    'For a look that follows a moving actor read get_play_vocab({id:"play-elements"}).',
  ].join('\n');
  return { id: `sfx-${verb}`, name: `SFX: ${verb}`, summary: v.summary, when: v.when, body };
}

let _catalog = null;
export function getSfxVocabCatalog() {
  if (!_catalog) {
    _catalog = new Map();
    for (const verb of SFX_VERB_IDS) {
      const card = renderCard(verb);
      _catalog.set(card.id, card);
    }
  }
  return _catalog;
}
export function getSfxVocabCard(id) { return getSfxVocabCatalog().get(id) || null; }
export function listSfxVocab() {
  return [...getSfxVocabCatalog().values()].map(({ id, name, summary, when }) => ({ id, name, summary, when }));
}
