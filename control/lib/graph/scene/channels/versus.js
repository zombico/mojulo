// versus channel: a side-view fight on the world (lib/graph/versus). Opt-in on a world's `versus` key (an arena:
// versus/versus-arena.js); absent, it adds nothing to the page.
//
// One block, so none of the fight's names reach the page's scope: the pure modules (rig, library, compile, input,
// core, cpu, and the figure that poses every body in 3D) inlined by stripping their imports and exports, the
// browser runtime (input, the CPU's pads, the match step, the overlay), and the arena adapter (bodies in the scene,
// the camera, the level wire). It hands the page its frame step through `stepFight` (a let the page declares when the
// block is present) and publishes `window.__mojVersus` for probes. It owns the camera (`__ctrlOwnsCamera`), so an arena carries no pilot.
//
// cfg: { plane, half, floor?, roster: [{ id, name, color, archetype, recipe, character? }], rules?, wire: { ready, init,
//        outcome, version }, bodies?: { <character ref>: { bones, parts } } } (versus-page.js versusArenaData)
//      under a fight's register, `cast`: the cast rig its bodies are drawn under (versus/versus-cast.js), and the kit
//      that lays it on them (./cast-rig.js); an arena without one carries neither

import { safeJson } from '../emit-util.js';
import { versusSource, VERSUS_PAGE_MODULES } from '../../versus/versus-page.js';
import { labOf } from '../../versus/versus-lab.js';
import { manaUiSource } from '../../../mana-ui/kernel.js';
import { castKitSource } from './cast-rig.js';
import { fightCast } from '../../versus/versus-cast.js';

export function versusChannelScript(cfg0) {
  // (a fight game's bodies are drawn under the cast rig, handed in as `cast` by whoever resolves the arena: the world's
  // resolver does. An arena handed in without one takes the card here, versus/versus-cast.js fightCast, which reads the
  // rig's core alone (color-theorist/cast-rig-core.js): the rig's solver reads the era's cubes, whose buildings reach
  // back to this emitter, so nothing here may import it)
  const cfg = cfg0.register && !cfg0.cast ? { ...cfg0, cast: fightCast(cfg0.register) } : cfg0;
  const lib = [...VERSUS_PAGE_MODULES, 'versus-figure.js', 'versus-runtime.client.js', 'versus-fx.client.js', 'versus-arena.client.js'].map(versusSource).join('\n');
  // (a fight game's arena, under its register, carries the LAB: mana-ui over the fight, versus/versus-lab.js; an arena
  // made before the register carries none, not a byte)
  const lab = labOf({ register: cfg.register ?? null });
  return `
// ── versus: the fight on this arena ──
{
const VERSUS_ARENA = ${safeJson(cfg)};${lab ? `
const VERSUS_LAB = ${safeJson({ spec: lab.spec, css: lab.css })};
const manaUi = ${manaUiSource()};` : ''}${cfg.register && cfg.cast ? `
const castKit = ${castKitSource()};` : ''}
${lib}
stepFight = stepArenaFight;${cfg.exchanges?.length ? '\n' + versusSource('versus-practice.client.js') : ''}${cfg.formats ? '\n' + versusSource('versus-formats.client.js') : ''}
}`;
}
