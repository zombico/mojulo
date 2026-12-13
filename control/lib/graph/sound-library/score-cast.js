import { PATCHES, RECORDED_TWINS } from '../beats/audio-patches.js';
import { INSTRUMENTS } from '../beats/instruments.js';
import { coverage } from './coverage.js';

// Keep the original chart, performance directions and ensemble rules editable.
// Only the generated patch choices depend on the machine that casts the band.
export function castScore(input, intent, inventory = coverage()) {
  if (input?.kind !== 'beats-composition' || !Array.isArray(input.parts)) throw new Error('cast needs a beats-composition');
  if (!['natural', 'hybrid', 'electronic'].includes(intent)) throw new Error('choose natural, hybrid or electronic');
  const ready = new Set(inventory.groups.filter(g => g.state === 'ready').map(g => g.name));
  const choices = [];
  const parts = input.parts.map(row => {
    const patch = row.patch || INSTRUMENTS[row.instrument]?.patch || 'sinePluck';
    const pick = (target, reason, params) => {
      choices.push({ part: row.name, patch: target, reason });
      return { ...row, patch: target, recorded: false, ...(params ? { patchParams: { ...params, ...row.patchParams } } : {}) };
    };
    if (row.cue || row.gesture || patch === 'voice') return row;
    if (row.recorded !== undefined || PATCHES[patch]?.voice === 'sample' || patch === 'recRockKit') {
      choices.push({ part: row.name, patch: row.recorded ? RECORDED_TWINS[patch] || patch : patch, reason: 'explicit choice' });
      return row;
    }
    if (intent === 'electronic') return pick(patch, 'electronic');
    if (patch === 'drumKit' || patch === 'rockKit90s') {
      if (intent === 'hybrid') return pick(patch, 'keep drum attack');
      return ['kick','snare','hat-closed'].every(k => ready.has(k))
        ? pick('recRockKit', 'recorded rock kit') : pick(patch, 'incomplete drum kit');
    }
    const twin = patch === 'guitarMuted' ? 'guitarMutedRec' : RECORDED_TWINS[patch];
    if (!twin) return pick(patch, 'no matching recording');
    if (!ready.has(PATCHES[twin].library)) return pick(patch, 'recording unavailable');
    const layer = intent === 'hybrid' && /bass|guitar|brass|strings|horn|trumpet/i.test(patch);
    const touch = patch === 'guitarMuted' ? 'mute' : row.performance ||
      (/viola|violin|cello|contrabass|strings/.test(PATCHES[twin].library) ? 'bow' :
        PATCHES[twin].loop ? 'wind' : /guitar|bass|harp|banjo|shamisen/.test(PATCHES[twin].library) ? 'pluck' : 'keys');
    const reason = patch === 'guitarMuted' ? 'shortened clean electric guitar' : 'recorded twin';
    return pick(twin, layer ? reason + ' with synth support' : reason,
      { sampleTouch: touch, maxSampleShift: intent === 'hybrid' ? 3 : 7, ...(layer ? { synthLayerDb: -9 } : {}) });
  });
  return { score: { ...input, recorded: false, parts }, choices };
}
