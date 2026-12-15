/**
 * head-relational-eye — the eye rig's concepts: a gaze target converges the eyes as it nears, words compose with
 * channels and a side's own, a spec is checked, and a shut lid leaves no opening; the brow's fold hangs from the
 * forehead's bridge by strings, a pulled string carries its arc, and the lid space closes at the arc's feet.
 */
import { describe, expect, it } from 'vitest';

import { lookAngles, resolveEye, eyeSpecErrors, eyeRig, browBridge, EYE_CHANNELS, GLOBE } from './head-relational-eye.js';

describe('the gaze target', () => {
  const L = { x: -0.13, y: 0, z: 0 }, R = { x: 0.13, y: 0, z: 0 };   // two globes' centres
  const at = (y) => ({ x: 0, y, z: 0 });
  it('aims each eye from its own centre: a near target converges them, a far one leaves them parallel', () => {
    const far = [lookAngles(L, at(100)), lookAngles(R, at(100))], near = [lookAngles(L, at(1)), lookAngles(R, at(1))];
    expect(Math.abs(far[0].gazeYaw)).toBeLessThan(0.1);
    expect(near[0].gazeYaw).toBeGreaterThan(5);    // the left eye turns right, toward the nose
    expect(near[1].gazeYaw).toBeLessThan(-5);      // the right eye turns left
    expect(lookAngles(L, { x: 0, y: 1, z: 1 }).gazePitch).toBeGreaterThan(40);
  });
});

describe('the channels', () => {
  it('a word, then channels over it, then a side\'s own; clamped to the range', () => {
    const c = resolveEye({ word: 'angry', open: 0.9, R: { open: 0.5 } }, 'R');
    expect(c.open).toBe(0.5);
    expect(c.upperShape).toBeLessThan(0);
    expect(resolveEye({ word: 'angry', open: 0.9, R: { open: 0.5 } }, 'L').open).toBe(0.9);
    expect(resolveEye({ gazeYaw: 90 }, 'L').gazeYaw).toBe(EYE_CHANNELS.gazeYaw[2]);
  });
  it('a spec is checked: words, channels, the target', () => {
    expect(eyeSpecErrors('happy')).toEqual([]);
    expect(eyeSpecErrors('grumpy')).toHaveLength(1);
    expect(eyeSpecErrors({ squint: 1 })).toHaveLength(1);
    expect(eyeSpecErrors({ look: { x: 0, y: 1 } })).toHaveLength(1);
    expect(eyeSpecErrors({ look: { x: 0, y: 1, z: 0 }, L: { open: 0.4 } })).toEqual([]);
  });
});

describe('the rig', () => {
  const P = { enR: { x: 0.05, y: 0.38, z: 0.5 }, exR: { x: 0.2, y: 0.34, z: 0.508 }, eyeR: { x: 0.125, y: 0.36, z: 0.5 } };
  it('an open eye has an opening and paints its pupil on the gaze axis; a shut one has none', () => {
    const open = eyeRig(P, 'R', resolveEye('neutral', 'R'), 0.045);
    expect(open.opening).not.toBeNull();
    expect(open.paint({ x: 0.125, y: 0.36, z: 0.5 })).toBe('pupil');
    expect(eyeRig(P, 'R', resolveEye('closed', 'R'), 0.045).opening).toBeNull();
  });
  it('arches the folded upper lid at rest and preserves the canthi, blink and wide gaze', () => {
    const rig = (open, foldContour) => eyeRig(P, 'R', resolveEye({ open }, 'R'), 0.038, undefined, 0.43,
      { seat: 2, wrap: true, relaxed: true, foldContour });
    const a = rig(1, 0), b = rig(1, 1);
    expect(b.margins.upper(0.5).c.z).toBeGreaterThan(a.margins.upper(0.5).c.z);
    expect(b.margins.lower(0.5).c).toEqual(a.margins.lower(0.5).c);
    for (const t of [0, 1]) expect(b.margins.upper(t).c).toEqual(a.margins.upper(t).c);
    for (const open of [0, 1.4]) {
      const base = rig(open, 0), folded = rig(open, 1);
      for (const t of [0.2, 0.5, 0.8]) expect(folded.margins.upper(t).c).toEqual(base.margins.upper(t).c);
      if (!open) expect(folded.opening).toBeNull();
    }
  });
  it('covers the inner corner with an epicanthic fold, and leaves the rims as they were without one', () => {
    const rest = eyeRig(P, 'R', resolveEye('neutral', 'R'), 0.045), fold = eyeRig(P, 'R', resolveEye({ epicanthus: 1 }, 'R'), 0.045);
    const corner = { x: 0.052, y: 0.392, z: 0.506 };   // just before the inner canthus
    expect(fold.rims(corner)).toBeLessThan(rest.rims(corner));
    expect(eyeRig(P, 'R', resolveEye({ epicanthus: 0, fullness: 0, creaseShape: 0, creaseHeight: 1 }, 'R'), 0.045).rims(corner)).toBe(rest.rims(corner));
  });
  it('keeps a nasal fold on the skin instead of bridging an empty socket', () => {
    const end = { x: 0.0382, y: 0.382, z: 0.492 };
    for (const open of [0, 1, 1.4]) {
      const rig = epicanthus => eyeRig(P, 'R', resolveEye({ epicanthus, open }, 'R'), 0.045);
      const fold = rig(0.3), bare = rig(0);
      expect(fold.rims(end)).toBeLessThan(0);
      expect(fold.rims(end, 0.02)).toBeGreaterThan(0);
      expect(fold.rims(end, -0.01)).toBe(fold.rims(end));
      expect(bare.rims(end, 0.02)).toBe(bare.rims(end));
    }
  });
  it('patterns the iris: fibres round it, a dark limbal ring at its edge, plain off it', () => {
    const rig = eyeRig(P, 'R', resolveEye('neutral', 'R'), 0.045);
    // a point on the cornea's front at radius r (V) from the gaze axis, angle a
    const on = (r, a) => { const x = 0.125 + r * Math.cos(a), z = 0.5 + r * Math.sin(a); return { x, y: 0.36 - GLOBE.cornea + Math.sqrt(GLOBE.cornea ** 2 - r * r), z }; };
    const mid = Array.from({ length: 48 }, (_, i) => rig.irisTone(on(0.016, (i / 48) * 2 * Math.PI)));
    expect(Math.max(...mid) - Math.min(...mid)).toBeGreaterThan(0.15);   // the fibres vary round it
    const edge = Array.from({ length: 48 }, (_, i) => rig.irisTone(on(0.0248, (i / 48) * 2 * Math.PI)));
    expect(edge.reduce((a, b) => a + b) / 48).toBeLessThan(mid.reduce((a, b) => a + b) / 48);   // the limbal ring
    expect(rig.irisTone({ x: 0.125, y: 0.5, z: 0.5 })).toBe(1);
    expect(rig.irisTone(on(0.016, 1))).toBe(eyeRig(P, 'R', resolveEye('neutral', 'R'), 0.045).irisTone(on(0.016, 1)));
  });
});

describe('the bridge and its strings', () => {
  const P = { enR: { x: 0.05, y: 0.38, z: 0.5 }, exR: { x: 0.2, y: 0.34, z: 0.508 }, eyeR: { x: 0.125, y: 0.36, z: 0.5 } };
  const mid = 0.125;
  it('hangs each arc between its strings\' feet, just past the canthi, peaked above the eye', () => {
    const { arcs, strings, bridge } = browBridge(P), A = arcs.R;
    expect(A.Fm.x).toBeLessThan(P.enR.x);
    expect(A.Fl.x).toBeGreaterThan(P.exR.x);
    expect(A.z(mid)).toBeGreaterThan(P.eyeR.z + 0.05);
    expect(A.z(A.Fl.x + 0.01)).toBeNull();
    for (const st of strings) expect(st[0].z).toBeGreaterThan(st.at(-1).z + 0.1);   // the top well above the foot
    expect(bridge[1].z).toBeGreaterThan(A.K.z);
  });
  it('a pulled string carries what hangs from it', () => {
    const rest = browBridge(P).arcs.R, up = browBridge(P, { med: { x: 0, z: 0.02 }, R: { x: 0, z: 0.02 } }).arcs.R;
    expect(up.z(mid) - rest.z(mid)).toBeCloseTo(0.02, 3);
  });
  it('cuts the lid space between the margin and the arc, and closes it past the arc\'s feet', () => {
    const rig = eyeRig(P, 'R', resolveEye('neutral', 'R'), 0.045);
    const A = browBridge(P).arcs.R;
    expect(rig.lidSpace({ x: mid, y: P.eyeR.y + 0.05, z: P.eyeR.z + 0.035 })).toBeLessThan(0);   // in front of the lid
    expect(rig.lidSpace({ x: mid, y: P.eyeR.y, z: A.z(mid) + 0.01 })).toBeGreaterThan(0);      // above the arc
    expect(rig.lidSpace({ x: A.Fl.x + 0.005, y: P.eyeR.y + 0.05, z: P.eyeR.z + 0.02 })).toBe(Infinity);
  });
});
