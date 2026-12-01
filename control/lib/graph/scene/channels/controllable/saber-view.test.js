// A LIGHT SABER on the page (feel/saber.js `sheathe`; world-scene.js `heldM`; index.js): what the hand holds is out only
// through a cut (its corners and its ink); the cut's slash is its blade's TRAIL, continuous off it (round-look.js
// SABER_TRAIL); a steel blade keeps its sword in the hand and its arc. A page without a marked figure carries none of it.
import { describe, it, expect } from 'vitest';
import { controllableChannelScript } from './index.js';
import { saberRule } from '../../../gameworld/feel/saber.js';
import { SABER_TRAIL, SLASH_LOOK, DASH_DUST } from '../../../gameworld/feel/round-look.js';
import { b64 } from '../../emit-util.js';

const u8 = (n, v = 128) => b64(new Uint8Array(n).fill(v)), f32 = (n) => b64(new Float32Array(n));
const part = (extra = {}) => ({ pos: f32(9), col: u8(9), faces: 1, q: 'x', idx: 'x', colS: u8(9), ...extra });
const fig = (held) => ({ rig: true, toon: true, bones: [{ id: 'handR', head: [0, 0, 1], tail: [0, 0, 1.1] }], parts: [part(held ? { heldM: u8(3, 255) } : {})], clips: {} });
const hero = (rule = {}) => ({ id: 'hero', pilotable: true, rule: { type: 'platform', ...rule }, body: { type: 'figure', figure: 'body' }, transform: { pos: [0, 0, 0], heading: 0 } });

describe('a light saber drawn only to cut', () => {
  it('the light saber sheathes; a steel blade stays in the hand', () => {
    expect(saberRule().sheathe).toBe(true);
    expect(saberRule({ steel: true }).sheathe).toBeUndefined();
  });
  it('a cel figure with its held marked brings the sheathe (its corners and its ink out through a cut); without, none of it', () => {
    const page = controllableChannelScript([hero(saberRule())], null, { body: fig(true) }), plain = controllableChannelScript([hero(saberRule())], null, { body: fig(false) });
    expect(page).toContain('aToonHeld'); expect(page).toContain('heldInks');
    expect(plain).not.toContain('aToonHeld'); expect(plain).not.toContain('heldInks');
  });
  it('sheathed between cuts: the blade\'s shown is false, never undefined (three.js draws all but visible === false)', () => {
    const page = controllableChannelScript([hero(saberRule())], null, { body: fig(true) });
    const line = page.split('\n').find((l) => l.includes('const on = !e.gone && __stShown(T.m)'));
    const on = new Function('e', '__stShown', 'T', line.trim().replace('const on = ', 'return ').replace(/;$/, ''));
    const e = { rule: saberRule(), swingT: null, mvMove: null, saberCharge: 0 }, shown = () => true;
    expect(on(e, shown, {})).toBe(false);
    expect(on({ ...e, swingT: 0.4, mvMove: 'saber-1' }, shown, {})).toBe(true);
    expect(on({ ...e, saberOut: true }, shown, {})).toBe(true);
  });
  it('its cut is its blade\'s trail, a crescent off the blade; the arc kept for a blade with no strand', () => {
    const page = controllableChannelScript([hero(saberRule())], null, { body: fig(false) });
    expect(page).toContain('__trailDraw'); expect(page).toContain('if (__strands[e.id]) return;');
    expect(SABER_TRAIL.taper).toBeGreaterThan(0.5); expect(SABER_TRAIL.root).toBeGreaterThan(0); expect(SLASH_LOOK.crescent).toBeGreaterThan(0);
  });
});

describe('the wall\'s dust', () => {
  it('a body with the dash\'s dust that clings to walls brings the slide\'s dust and the kick\'s impact; without the cling, or the dust, none', () => {
    const dash = { kind: 'dash', speed: 10, dust: { ...DASH_DUST } }, cling = { slide: 2, toward: 0.3, up: 1, away: 5, lock: 0.1, coyote: 0.1 };
    const page = (rule) => controllableChannelScript([hero(rule)], null, { body: fig(false) });
    const both = page({ dash, cling });
    expect(both).toContain('__wallKick'); expect(both).toContain('__wallPuff');
    // (the kick read off a new kick vector, not its lock, a few frames that can pass between two draws)
    expect(both).toContain('e.kick !== W.kick');
    expect(page({ dash })).not.toContain('__wallKick'); expect(page({ dash })).toContain('__dashDust');
    expect(page({ dash: { kind: 'dash', speed: 10 }, cling })).not.toContain('__wallKick');
  });
});
