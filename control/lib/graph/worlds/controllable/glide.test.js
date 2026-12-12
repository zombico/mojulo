import { describe, expect, it } from 'vitest';
import { composeLive, emissionSource } from './compose.js';
import { readCastEffect, lowerCastEffect } from '../../playscape/ui/cast.js';

// A BODY CARRIED (glide.js): a cue's glide moves a body along straight lines through the air, its height with it, each
// leg eased, and holds it at the last point, saying arrive at each as a walk does. The concept on one pod lowered from
// overhead onto the ground; a skipped scene lands it; and a page that never glides carries none of it.
const E = composeLive();
const hooks = { ground: () => 0 };
const world = () => E.createWorld({ entities: [{ id: 'pod', rule: { type: 'walk', speed: 0, eye: 0 }, transform: { pos: [0, 0, 60], heading: 0 } }] });
const run = (w, s, at = () => {}) => { for (let i = 0; i < Math.round(s * 60); i++) { E.stepWorld(w, {}, 1 / 60, hooks); at(w.byId.pod, i); } };

describe('a body carried', () => {
  it('is lowered along its line over the seconds it was given, eased, and holds where it was set down', () => {
    const w = world(), e = w.byId.pod, zs = [];
    E.castOps(w, [{ op: 'glide', who: 'pod', points: [[0, 0, 20], [10, 0, 2]], names: ['hover', 'pad'], seconds: 6, face: 90 }]);
    run(w, 7, (p) => zs.push(p.transform.pos[2]));
    expect(e.transform.pos).toEqual([10, 0, 2]);                       // (no ground snap: it stands where it was set)
    expect(e.arrivals).toBe(2);
    expect(e.arrivedAt).toBe('pad');
    expect(e.glide).toBe(null);
    expect(e.transform.heading).toBeCloseTo(Math.PI / 2, 6);
    // (eased: slow off the top, fast in the middle of the leg, slow onto the hover)
    const v = (i) => zs[i] - zs[i + 1];
    expect(v(1)).toBeLessThan(v(100) / 4);
    // (the whole way in its seconds: the first leg is 40 m of the 60.6 the pod goes, so the hover at 3.96 s)
    const hoverAt = zs.findIndex((z) => z <= 20 + 1e-9);
    expect(hoverAt / 60).toBeGreaterThan(3.85);
    expect(hoverAt / 60).toBeLessThan(4.05);
  });

  it('a point with no height keeps the height it has; a skipped scene lands it at once', () => {
    const w = world(), e = w.byId.pod;
    E.castOps(w, [{ op: 'glide', who: 'pod', points: [[30, 0, null]], speed: 5 }]);
    run(w, 1);
    expect(e.transform.pos[2]).toBe(60);
    expect(e.transform.pos[0]).toBeGreaterThan(0);
    E.castOps(w, [{ op: 'finish' }]);
    expect(e.transform.pos).toEqual([30, 0, 60]);
    expect(e.arrivals).toBe(1);
  });

  it('is read from a cue as a place\'s height, and opt-in on the page', () => {
    const t = readCastEffect('glide', { glide: { who: 'pod', to: ['pad', [4, 5]], seconds: 3 } }, 'cue');
    const frag = { reactions: [] };
    lowerCastEffect(t, 'go', frag, [{ id: 'pad', at: [1, 2, 7] }]);
    expect(frag.reactions[0]).toMatchObject({ do: 'ctrl', op: 'glide', who: 'pod', points: [[1, 2, 7], [4, 5, null]], names: ['pad', '1'], seconds: 3 });
    expect(() => readCastEffect('glide', { glide: { who: 'pod', to: [0, 0], seconds: 2, speed: 3 } }, 'cue')).toThrow(/not both/);
    expect(emissionSource()).not.toContain("registerBodyOwner('glide'");
    expect(emissionSource({ glide: true })).toContain("registerBodyOwner('glide'");
  });
});

describe('paced arrivals', () => {
  it.each([[1.2, 'walk'], [2.7, 'jog'], [5, 'sprint']])('matches travel of %s metres in a second to %s', (x, mode) => {
    const w = world(), e = w.byId.pod;
    const cue = { glide: { who: 'pod', to: [x, 0], seconds: 1, face: 180, walk: 'paced' } };
    const frag = { reactions: [] };
    lowerCastEffect(readCastEffect('glide', cue, 'cue'), 'go', frag);
    E.castOps(w, frag.reactions);
    const samples = [];
    run(w, 1, p => samples.push({ x: p.transform.pos[0], mode: p.locomotion, face: p.transform.heading }));
    expect(samples[29].mode).toBe(mode);
    const cruise = samples[29].x - samples[23].x;
    expect(samples[5].x).toBeLessThan(cruise);
    expect(x - samples[53].x).toBeLessThan(cruise);
    expect(Math.abs(samples[53].face)).toBeGreaterThan(0);
    expect(Math.abs(samples[53].face)).toBeLessThan(Math.PI);
    expect(e.transform.heading).toBeCloseTo(Math.PI);
    expect(e.transform.pos).toEqual([x, 0, 60]);
    expect(e.gaitPhase * 2).toBeCloseTo(Math.round(e.gaitPhase * 2));
    expect(e.moving).toBe(false);
  });

  it('requires a single mark, leaving ordinary multi-leg walks alone', () => {
    const cue = walk => readCastEffect('glide', { glide: { who: 'pod', to: [[1, 0], [2, 0]], walk } }, 'cue');
    expect(() => cue('paced')).toThrow(/single destination/);
    expect(cue(true).walk).toBe(true);
  });
});

it('skips a moving transformation onto the final mark without carrying momentum', () => {
  const w = E.createWorld({ entities: [{ id: 'pod', forms: {
    walker: { rule: { type: 'static' } }, folded: { rule: { type: 'static' } }
  }, transform: { pos: [0, 0, 60], heading: 0 } }] });
  const e = w.byId.pod;
  E.castOps(w, [{ op: 'glide', who: 'pod', points: [[10, 0, 60]], seconds: 3 }]);
  run(w, 1);
  expect(e.formVel[0]).toBeGreaterThan(0);
  E.castOps(w, [{ op: 'form', who: 'pod', to: 'folded' },
    { op: 'glide', who: 'pod', points: [[10, 20, -8]], seconds: 3 }, { op: 'finish' }]);
  run(w, 2);
  expect(e.form).toBe('folded');
  expect(e.transform.pos).toEqual([10, 20, -8]);
});

it('keeps the performance duration for nearly coincident marks', () => {
  const w = world();
  E.castOps(w, [{ op: 'glide', who: 'pod', points: [[0, 0, 60.0000001]], seconds: 2, clip: 'lookUp' }]);
  run(w, 1);
  expect(w.byId.pod.glide.phase).toBeCloseTo(.5);
});
