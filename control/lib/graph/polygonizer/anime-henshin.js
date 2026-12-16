// Named on-model appearances. Store only the base, the authored changes and
// an optional selector. Never feed an earlier state's resolved cut into another.
import { resolveAnimeExpression, resolveAnimeHair, validateAnimeExpression, validateAnimeHair } from './anime-head.js';
import { validateAnimeSculpt } from './anime-sculpt.js';
import { faceMarkErrors, resolveFaceMarks } from './anime-marks.js';
import { warpErrors } from './anime-form-warps.js';
import { heroAura } from './hero-aura.js';

const object = x => x != null && typeof x === 'object' && !Array.isArray(x);
const controls = ['formWarps', 'eyeEffect', 'palette', 'hair', 'faceMarks', 'expression', 'sculpt'];
const eyeControls = ['eyeStyle', 'irisSize', 'irisOval', 'pupil', 'catchlight', 'browAngle', 'browThick', 'browArch'];
const stateName = key => typeof key === 'string' && /^[a-z][a-z0-9_-]{0,31}$/i.test(key) && key !== 'base' && !Object.hasOwn(Object.prototype, key);

const eyeEffect = value => typeof value === 'string' ? { motif: value } : value;

export function henshinErrors({ head, henshin, henshinState, sculpt }) {
  const errors = [];
  if (henshinState != null && henshinState !== 'base' && !(stateName(henshinState) && object(henshin) && Object.hasOwn(henshin, henshinState)))
    errors.push('henshinState: unknown state');
  if (henshin == null) return errors;
  if (head !== 'anime') errors.push('henshin: requires an anime head');
  if (!object(henshin)) return [...errors, 'henshin: expected a map of named appearances'];
  for (const [key, change] of Object.entries(henshin)) {
    const label = 'henshin.' + key;
    if (!stateName(key)) errors.push(label + ': invalid or reserved name');
    if (!object(change) || !Object.keys(change).length) { errors.push(label + ': expected appearance controls'); continue; }
    for (const k of Object.keys(change)) if (!controls.includes(k)) errors.push(label + '.' + k + ': unsupported on-model control');
    errors.push(...warpErrors(change.formWarps, label + '.formWarps'));
    if (change.eyeEffect !== undefined) {
      const fx = eyeEffect(change.eyeEffect);
      if (!object(fx) || !['ring', 'slit', 'star', 'halo', 'flare'].includes(fx.motif)
        || Object.keys(fx).some(k => !['motif', 'side', 'colour'].includes(k))
        || (fx.side !== undefined && !['left', 'right', 'both'].includes(fx.side))
        || (fx.colour !== undefined && (typeof fx.colour !== 'string' || !/^#[a-f0-9]{6}$/i.test(fx.colour))))
        errors.push(label + '.eyeEffect: expected ring, slit, star, halo or flare with optional side and #rrggbb colour');
    }
    if (change.palette !== undefined && (!object(change.palette) || Object.entries(change.palette).some(([k,v]) =>
      !stateName(k) || typeof v !== 'string' || !/^#[a-f0-9]{6}$/i.test(v)))) errors.push(label + '.palette: expected named #rrggbb colours');
    if (change.sculpt !== undefined) {
      if (sculpt === false || !object(change.sculpt) || Object.keys(change.sculpt).some(k => !eyeControls.includes(k)))
        errors.push(label + '.sculpt: only eye and brow controls on a sculpted head');
      else errors.push(...validateAnimeSculpt(change.sculpt, label + '.sculpt'));
    }
    if (change.hair !== 'none') errors.push(...validateAnimeHair(change.hair, label + '.hair'));
    errors.push(...validateAnimeExpression(change.expression, label + '.expression'));
    errors.push(...faceMarkErrors(change.faceMarks).map(e => label + '.' + e));
  }
  return errors;
}

// Keep one paint path through a take, including the unmarked frames.
export function prepareHenshin(hero) {
  const errors = henshinErrors(hero);
  if (errors.length) throw new Error(errors.join('; '));
  const { henshin, henshinState, ...base } = hero;
  if (!henshin || !Object.keys(henshin).length) return base;
  if (!base.painterly && Object.values(henshin).some(s => s.eyeEffect || resolveFaceMarks(s.faceMarks).length)) base.painterly = true;
  return selectHenshin({ ...base, henshin }, henshinState);
}

export function selectHenshin(hero, state = 'base') {
  const { henshinState: previous, ...base } = hero;
  if (state === 'base' || state == null) return previous === undefined ? hero : base;
  if (!stateName(state) || !hero.henshin || !Object.hasOwn(hero.henshin, state)) throw new Error('Unknown henshin state ' + String(state));
  return state === previous ? hero : { ...base, henshinState: state };
}

// Transient input to the ordinary hero builder. The stored character is never
// rewritten. Supplying faceMarks replaces the list, including an explicit [].
export function henshinAppearance(hero) {
  if (!hero?.henshinState || hero.henshinState === 'base') return hero;
  const { henshinState, ...out } = hero;
  const change = hero.henshin[henshinState];
  if (change.formWarps) out.formWarps = change.formWarps;
  if (change.eyeEffect) out.eyeEffect = eyeEffect(change.eyeEffect);
  if (change.palette) out.palette = { ...hero.palette, ...change.palette };
  if (change.sculpt) out.sculpt = { ...hero.sculpt, ...change.sculpt };
  if (change.expression != null) out.expression = resolveAnimeExpression(change.expression);
  if (change.hair === 'none') out.hair = 'none';
  else if (change.hair != null) {
    const cut = resolveAnimeHair(change.hair);
    // A standalone arrangement inherits the character's cut. A new family owns its silhouette.
    out.hair = !cut.style && !cut.shapes && hero.hair && hero.hair !== 'none'
      ? resolveAnimeHair([hero.hair, change.hair].flat()) : cut;
  }
  if (change.faceMarks !== undefined) out.faceMarks = resolveFaceMarks(change.faceMarks);
  return out;
}

const ramp = (x, from, to) => {
  const u = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return u*u*(3 - 2*u);
};
const tint = (a, b, t) => '#' + [1,3,5].map(i => {
  const byte = c => parseInt(c.slice(i,i+2), 16);
  return Math.round(byte(a)*(1-t) + byte(b)*t).toString(16).padStart(2,'0');
}).join('');

// Intermediate drawings always start at the stored base. Keep matching
// scars intact, grow incoming marks in order and fade outgoing marks.
function changingMarks(before, after, t) {
  const remaining = [...before], result = [];
  let order = 0;
  for (const mark of after) {
    const i = remaining.findIndex(m => Object.keys(m).length === Object.keys(mark).length &&
      Object.keys(mark).every(k => mark[k] === m[k]));
    if (i >= 0) { result.push(...remaining.splice(i, 1)); continue; }
    const u = ramp(t, .1 + .4 * order++ / after.length, .86);
    if (u) result.push({ ...mark, opacity: (mark.opacity ?? 1)*u, scale: Math.max(.25, (mark.scale ?? 1)*(.28 + .72*u)) });
  }
  const fade = 1 - ramp(t, 0, .35);
  return fade ? [...remaining.map(m => ({ ...m, opacity: (m.opacity ?? 1)*fade })), ...result] : result;
}

function drawing(base, final, change, t, palette) {
  const eyes = ramp(t, 0, .38), body = ramp(t, .15, .94);
  const out = { ...base, palette: { ...base.palette } };
  for (const [slot, colour] of Object.entries(change.palette ?? {})) {
    const from = palette[slot] ?? base.palette?.[slot];
    const amount = ['Iris','Pupil','Sclera','Brow'].includes(slot) ? eyes : body;
    if (/^#[a-f0-9]{6}$/i.test(from)) out.palette[slot] = tint(from, colour, amount);
    else if (amount === 1) out.palette[slot] = colour;
  }
  if (final.eyeEffect) out.eyeEffect = { ...final.eyeEffect, strength: eyes };
  if (change.sculpt && eyes >= .5) out.sculpt = final.sculpt;
  if (change.faceMarks !== undefined) out.faceMarks = changingMarks(base.faceMarks ?? [], final.faceMarks, t);
  if (change.formWarps && t > .22) {
    const growth = ramp(t, .22, .96);
    out.formWarps = Object.fromEntries(Object.entries(change.formWarps).map(([k,v]) => [k,v*growth]));
    if (change.palette?.Horn && !out.palette.Horn) out.palette.Horn = change.palette.Horn;
  }
  if (change.hair && change.hair !== 'none' && base.hair !== 'none') out.hairLift = ramp(t,.3,.92);
  return out;
}

// One rig throughout the performance. Use the existing showcase's named beats,
// including its mirrored and retimed versions. Cache each drawing by phase.
export function henshinPerformance(hero, state, rig, { left = false, seconds, body, progressive = false, palette = {} } = {}) {
  if (seconds !== undefined && !(Number.isFinite(seconds) && seconds > 0)) throw new Error('Expected a positive duration');
  const base = selectHenshin(hero);
  const target = selectHenshin(base, state);
  if (target === base) throw new Error('A henshin performance needs a named appearance');
  const final = henshinAppearance(target);
  const onset = { ...base };
  if (final.eyeEffect) onset.eyeEffect = final.eyeEffect;
  if (final.faceMarks) onset.faceMarks = final.faceMarks;
  if (final.sculpt) onset.sculpt = final.sculpt;
  for (const k of ['Iris', 'Pupil', 'Sclera', 'Brow']) {
    if (final.palette?.[k]) onset.palette = { ...onset.palette, [k]: final.palette[k] };
  }
  const take = heroAura(left ? 'henshinLeft' : 'henshin', rig, { seconds, body });
  const beats = Object.fromEntries(take.beats.map(b => [b.name, b.t]));
  const frames = new Map();
  return { take, beats, sample(time) {
    if (!Number.isFinite(time)) throw new Error('Expected time in seconds');
    const t = Math.max(0, Math.min(time, take.seconds));
    if (progressive && t >= beats.out && t < beats.sweep) {
      // Bound the number of different meshes/textures independently of frame rate.
      const step = 1 + Math.floor(12 * (t - beats.out) / (beats.sweep - beats.out));
      if (!frames.has(step)) frames.set(step, drawing(base, final, base.henshin[state], step / 13, palette));
      return { phase: 'out-' + step, hero: frames.get(step), pose: take.clip.fn(t / take.seconds) };
    }
    const phase = t < beats.out ? 'base' : t < beats.sweep ? 'out' : 'sweep';
    return { phase, hero: phase === 'base' ? base : phase === 'out' ? onset : target, pose: take.clip.fn(t / take.seconds) };
  } };
}
