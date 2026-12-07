// match3 channel: Philosopher's Stone lifted onto the World page (lib/graph/match3 match3-stage.js). Opt-in on a world's
// `match3` key (a stage carrying the board); absent, it adds nothing to the page.
//
// One block, so none of the board's names reach the page's scope: the pixelizer core and the saga round it (the referee,
// the same code the pixel cabinet and Node play), the crystal response as a material patch under the board's own names
// (channels/crystal.js cryPatchSource: the board shades its own stones, whether or not the page has crystal faces), then
// the board's client (the slab, the stones, the beats a move plays, the pads, the overlay, the hosted wire). It hands the
// page its frame step through `stepMatch3` (a let the page declares when the block is present) and publishes
// `window.__mojMatch3` for probes. It owns the camera (`__ctrlOwnsCamera`).
//
// Its sound is the pixel cabinet's own (pixelizer/philosophers-stone-beats.js): the theme looped and the foley cued off
// the board's beats, synthesized by the beats kernel inlined here (M3A), started on the first press.
//
// cfg: match3Data's (match3/match3-stage.js): { mode, level?, saga?, spec?, W, H, reagents, board, stones, gems, … }

import { safeJson } from '../emit-util.js';
import { cryPatchSource } from './crystal.js';
import { inlineSource } from '../../pixelizer/philosophers-stone-shell.js';
import { match3ClientSource } from '../../match3/match3-stage.js';
import { emitBeatsKernel } from '../../beats/beats-kernel.js';
import { beatsFeatures, pagePatches } from '../../beats/beats-features.js';
import { PS_THEME, PS_SFX } from '../../pixelizer/philosophers-stone-beats.js';

export function match3ChannelScript(cfg) {
  return `
// ── match3: Philosopher's Stone, its reagents as minerals on a slab ──
{
const M3 = ${safeJson(cfg)};
const M3K = (function () {
${inlineSource('philosophers-stone-core.js')}
${inlineSource('philosophers-stone-saga.js')}
return { newGame, step, sagaLevel, sagaStart, sagaStep, levelTargetFor };
})();
const M3A = { kernel: (${emitBeatsKernel([...beatsFeatures(PS_THEME), ...beatsFeatures(PS_SFX)])})(), patches: ${JSON.stringify(pagePatches(PS_THEME))}, theme: ${JSON.stringify(PS_THEME)}, sfx: ${JSON.stringify(PS_SFX)} };
const __m3Decode = (s) => (typeof s === 'string' ? decodeF32(s) : s);
${cryPatchSource({ name: '__m3Patch', cfg: 'M3', decode: '__m3Decode', up: true })}
${match3ClientSource()}
stepMatch3 = stepMatch3Board;
}`;
}
