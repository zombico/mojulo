import { describe, expect, it } from 'vitest';
import { composeLive } from './compose.js';

// A DIRECTED SHOT (rules-basic.js `shot`) on a subject bigger than a person (a frame, a tower lowered from a ship) is
// framed by its size, and as it cuts it finds a place whose line to its subject no other body stands in: the pilot's
// own frame never fills the lens.
const E = composeLive();
const flat = { ground: () => 0 };
const segDist = (a, b, c) => { const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2, u = Math.max(0, Math.min(1, ((c[0] - a[0]) * v[0] + (c[1] - a[1]) * v[1] + (c[2] - a[2]) * v[2]) / L2)); return Math.hypot(a[0] + v[0] * u - c[0], a[1] + v[1] * u - c[1], a[2] + v[2] * u - c[2]); };

describe('a shot on a big subject', () => {
  it('stands off it by its size and keeps the pilot\'s frame out of the line', () => {
    // (the tower faces +x; its plain framing would stand some 19 m out along +x, the pilot's frame halfway there)
    const tower = { id: 'tower', rule: { type: 'static' }, body: { type: 'box', size: [4, 4, 40], radius: 5.5 }, transform: { pos: [0, 0, 0], heading: 0 } };
    const pilot = { id: 'p', pilotable: true, rule: { type: 'static' }, body: { type: 'box', size: [5, 4, 10], radius: 4.2 }, transform: { pos: [9, 0, 0], heading: Math.PI } };
    const st = E.createWorld({ entities: [pilot, tower, { id: 'cam', isCamera: true, rule: { type: 'follow', target: 'p' }, transform: { pos: [20, 0, 5], heading: Math.PI } }], pilot: 'p', camera: 'cam' });
    E.castOps(st, [{ op: 'shot', shot: { frame: 'low', on: ['tower'] } }]);
    E.stepWorld(st, {}, 1 / 60, flat);
    const C = st.camera.transform.pos, look = st.camera.lookAt;
    expect(Math.hypot(C[0], C[1])).toBeGreaterThan(12);                         // (off it by its size, not a person's 3 m)
    expect(segDist(C, look, [9, 0, 4.2 * 0.8])).toBeGreaterThan(4.2);          // (the frame out of the line)
    // (and aimed under the tower's middle, so it rides above a scene's talk box)
    expect(look[2]).toBeLessThan(5.5);
  });

  it('a wide shot on big subjects far apart still looks at them: the aim under them no more than half their height', () => {
    const fr = (id, x) => ({ id, rule: { type: 'static' }, body: { type: 'box', size: [5, 4, 10], radius: 4.2, aimH: 6 }, transform: { pos: [x, 0, 0], heading: 0 } });
    const st = E.createWorld({ entities: [fr('a', -40), fr('b', 40), { id: 'cam', isCamera: true, rule: { type: 'follow', target: 'a' }, transform: { pos: [0, 50, 5], heading: 0 } }], pilot: 'a', camera: 'cam' });
    E.castOps(st, [{ op: 'shot', shot: { frame: 'wide', on: ['a', 'b'], move: 'push' } }]);
    E.stepWorld(st, {}, 1 / 60, flat);
    const C = st.camera.transform.pos, look = st.camera.lookAt;
    expect(Math.hypot(C[0], C[1])).toBeGreaterThan(100);                        // (far off, to hold them both)
    expect(look[2]).toBeGreaterThanOrEqual(6 - 3);                              // (at them: under their look point by half their height at most)
  });

  it('a shot told to keep a body away stands off its line: the body is out of the frame', () => {
    // (a candle set down, the pilot 30 m off it to the west; the plain framing would look past the pilot at it)
    const candle = { id: 'c', rule: { type: 'static' }, body: { type: 'box', size: [4, 4, 20], radius: 4 }, transform: { pos: [0, 0, 0], heading: 0 } };
    const pilot = { id: 'p', pilotable: true, rule: { type: 'static' }, body: { type: 'box', size: [5, 4, 10], radius: 4.2 }, transform: { pos: [-30, 0, 0], heading: 0 } };
    const outOfView = (away) => {
      const st = E.createWorld({ entities: [pilot, candle, { id: 'cam', isCamera: true, rule: { type: 'follow', target: 'p' }, transform: { pos: [-40, 0, 5], heading: 0 } }], pilot: 'p', camera: 'cam' });
      E.castOps(st, [{ op: 'shot', shot: { frame: 'low', on: ['c'], ...(away ? { away: 'p' } : {}) } }]);
      E.stepWorld(st, {}, 1 / 60, flat);
      const C = st.camera.transform.pos, L = st.camera.lookAt, a = [L[0] - C[0], L[1] - C[1]], b = [-30 - C[0], 0 - C[1]];
      return Math.acos((a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b)));
    };
    expect(outOfView(true)).toBeGreaterThan((50 / 2) * (Math.PI / 180) * 1.2);   // (past the edge of a 50° frame)
    expect(outOfView(false)).toBeLessThan((50 / 2) * (Math.PI / 180));           // (unasked, it stood in the frame)
  });

  it('a pulled shot opens out from its subjects over its time, eased; a pushed one closes in', () => {
    const W = { id: 'w', rule: { type: 'static' }, body: { type: 'box', size: [5, 4, 10], radius: 4.2 }, transform: { pos: [0, 0, 0], heading: 0 } };
    const far = (move) => {
      const st = E.createWorld({ entities: [W, { id: 'cam', isCamera: true, rule: { type: 'follow', target: 'w' }, transform: { pos: [20, 0, 5], heading: Math.PI } }], pilot: 'w', camera: 'cam' });
      E.castOps(st, [{ op: 'shot', shot: { frame: 'wide', on: ['w'], move, for: 4 } }]);
      const d = [];
      for (let i = 0; i <= 240; i++) { E.stepWorld(st, {}, 1 / 60, flat); if (i % 60 === 0) d.push(Math.hypot(...st.camera._shotAt.slice(0, 2))); }
      return d;
    };
    const P = far('pull'), Q = far('push');
    expect(P[4] / P[0]).toBeGreaterThan(2.2);                                     // (some two and a half times as far)
    expect(P.every((v, i) => !i || v >= P[i - 1])).toBe(true);
    expect(Q[4]).toBeLessThan(Q[0]);
  });

  it('a tracking shot looks again as its subject moves: a ridge come between them is gone round', () => {
    // (a walker on open ground, then past a ridge the line from the shot's first place would cross)
    let ridge = false;
    const ground = { ground: ([x, y]) => (ridge && x > 6 && x < 12 && Math.abs(y) < 4 ? 30 : 0) };
    const W = { id: 'w', rule: { type: 'static' }, body: { type: 'box', size: [5, 4, 10], radius: 4.2 }, transform: { pos: [0, 0, 0], heading: 0 } };
    const st = E.createWorld({ entities: [W, { id: 'cam', isCamera: true, rule: { type: 'follow', target: 'w' }, transform: { pos: [20, 0, 5], heading: Math.PI } }], pilot: 'w', camera: 'cam' });
    E.castOps(st, [{ op: 'shot', shot: { frame: 'wide', on: ['w'], move: 'track' } }]);
    E.stepWorld(st, {}, 1 / 60, ground);
    expect(st.camera._shotTry).toEqual([0, 0]);
    ridge = true;
    for (let i = 0; i < 80; i++) E.stepWorld(st, {}, 1 / 60, ground);
    expect(st.camera._shotTry).not.toEqual([0, 0]);                              // (looked again, and moved aside or up)
  });

  it('under a roof a shot stands on the floor it is on, not on the roof; inside a hill it is still lifted onto the hill', () => {
    // (a hall: its floor at 5 m, its roof at 17 m; a ground read from over the roof is the roof, from under it the floor)
    const hall = { ground: ([, , z]) => (z > 17 ? 17 : z >= 5 ? 5 : null) };
    const W = { id: 'w', rule: { type: 'static' }, body: { type: 'box', size: [0.6, 0.6, 1.8], radius: 0.4 }, transform: { pos: [0, 0, 5], heading: 0 } };
    const st = E.createWorld({ entities: [W, { id: 'cam', isCamera: true, rule: { type: 'follow', target: 'w' }, transform: { pos: [4, 0, 7], heading: Math.PI } }], pilot: 'w', camera: 'cam' });
    E.castOps(st, [{ op: 'shot', shot: { frame: 'close', on: ['w'] } }]);
    E.stepWorld(st, {}, 1 / 60, hall);
    const C = st.camera.transform.pos;
    expect(C[2]).toBeGreaterThan(5); expect(C[2]).toBeLessThan(9);              // (at a face's height over the floor, under the roof)
    // (a hill: a single sheet, nothing under it from inside; the framing that lands in it is lifted onto its top)
    const hill = { ground: ([x, , z]) => { const h = x > 1 ? 30 : 0; return z >= h ? h : null; } };
    const st2 = E.createWorld({ entities: [{ ...W, transform: { pos: [0, 0, 0], heading: 0 } }, { id: 'cam', isCamera: true, rule: { type: 'follow', target: 'w' }, transform: { pos: [4, 0, 2], heading: Math.PI } }], pilot: 'w', camera: 'cam' });
    E.castOps(st2, [{ op: 'shot', shot: { frame: 'close', on: ['w'] } }]);
    E.stepWorld(st2, {}, 1 / 60, hill);
    const C2 = st2.camera.transform.pos;
    expect(C2[0]).toBeGreaterThan(1); expect(C2[2]).toBeGreaterThanOrEqual(30.8);
  });

  it('a set camera (`from`) stands where it is put, turning with its subject as it walks off', () => {
    const W = { id: 'w', rule: { type: 'static' }, body: { type: 'box', size: [5, 4, 10], radius: 4.2, aimH: 8 }, transform: { pos: [0, 0, 0], heading: 0 } };
    const st = E.createWorld({ entities: [W, { id: 'cam', isCamera: true, rule: { type: 'follow', target: 'w' }, transform: { pos: [0, 50, 5], heading: 0 } }], pilot: 'w', camera: 'cam' });
    E.castOps(st, [{ op: 'shot', shot: { frame: 'corner', on: ['w'], from: [30, -10] } }]);
    E.stepWorld(st, {}, 1 / 60, flat);
    expect(st.camera.transform.pos).toEqual([30, -10, 1.6]);                    // (a person's eye over the ground there)
    expect(st.camera.lookAt[2]).toBeGreaterThan(0); expect(st.camera.lookAt[2]).toBeLessThan(8);   // (at its middle)
    W.transform.pos = [0, 20, 0]; st.byId.w.transform.pos = [0, 20, 0];
    E.stepWorld(st, {}, 1 / 60, flat);
    expect(st.camera.transform.pos).toEqual([30, -10, 1.6]);
    expect(st.camera.lookAt[1]).toBeCloseTo(20, 5);
  });

  it('a cut transfigure swaps one body for the next where it stands, with no transit: a machine run through its poses', () => {
    const fig = (id, extra = {}) => ({ id, rule: { type: 'static' }, body: { type: 'box', size: [2, 2, 2], radius: 1 }, transform: { pos: [0, 0, 0], heading: 0 }, ...extra });
    const st = E.createWorld({ entities: [fig('a', { transform: { pos: [5, 6, 1], heading: 1 } }), fig('b', { dormant: true }), { id: 'cam', isCamera: true, rule: { type: 'follow', target: 'a' }, transform: { pos: [0, 50, 5], heading: 0 } }], pilot: 'a', camera: 'cam' });
    E.castOps(st, [{ op: 'transfigure', who: 'a', into: 'b', with: 'cut' }]);
    expect(st.byId.b.dormant).toBeFalsy(); expect(st.byId.b.transform.pos).toEqual([5, 6, 1]);
    expect(st.byId.a.transit).toBeFalsy(); expect(st.byId.b.transit).toBeFalsy();
  });

  it('a glide that walks: an even pace, facing along its leg, the gait on a cycle a stride, its height kept', () => {
    const W = { id: 'w', rule: { type: 'static' }, body: { type: 'box', size: [2, 2, 2], radius: 1, stride: 4 }, transform: { pos: [0, 0, 5], heading: 0 } };
    const st = E.createWorld({ entities: [W, { id: 'cam', isCamera: true, rule: { type: 'follow', target: 'w' }, transform: { pos: [0, 50, 5], heading: 0 } }], pilot: 'w', camera: 'cam' });
    E.castOps(st, [{ op: 'glide', who: 'w', points: [[0, 8, 5]], speed: 2, walk: true }]);
    for (let i = 0; i < 60; i++) E.stepWorld(st, {}, 1 / 60, flat);
    const e = st.byId.w;
    expect(e.transform.pos[1]).toBeCloseTo(2, 1); expect(e.transform.pos[2]).toBe(5);    // (an even 2 m/s, its height carried)
    expect(e.transform.heading).toBeCloseTo(Math.PI / 2, 5); expect(e.locomotion).toBe('forward');
    expect(e.gaitPhase).toBeCloseTo(0.5, 1);                                            // (2 m of a 4 m stride)
  });

  it('a form op asks a body with forms for another; one without is untouched', () => {
    const fr = (id, extra = {}) => ({ id, rule: { type: 'static' }, body: { type: 'box', size: [2, 2, 2], radius: 1 }, transform: { pos: [0, 0, 0], heading: 0 }, ...extra });
    const st = E.createWorld({ entities: [fr('a', { forms: { walker: { rule: { type: 'static' } }, tank: { rule: { type: 'static' } } }, form: 'walker', transformDur: 0.5 }), fr('b'), { id: 'cam', isCamera: true, rule: { type: 'follow', target: 'a' }, transform: { pos: [0, 50, 5], heading: 0 } }], pilot: 'a', camera: 'cam' });
    E.castOps(st, [{ op: 'form', who: 'a', to: 'tank' }, { op: 'form', who: 'b', to: 'tank' }]);
    for (let i = 0; i < 45; i++) E.stepWorld(st, {}, 1 / 60, flat);
    expect(st.byId.a.form).toBe('tank'); expect(st.byId.b.form).toBeUndefined();
  });

  it('a corner stands high by an angle at any distance, and far stands it that many times as far off', () => {
    // (two places 60 m apart, framed from the corner: its height over the look point a share of its distance, never
    // the few metres that from a hundred off is level)
    const at = (far) => {
      const st = E.createWorld({ entities: [{ id: 'p', pilotable: true, rule: { type: 'static' }, body: { type: 'box', size: [2, 2, 4], radius: 1 }, transform: { pos: [0, -200, 0], heading: 0 } }, { id: 'cam', isCamera: true, rule: { type: 'follow', target: 'p' }, transform: { pos: [0, -210, 5], heading: 0 } }], pilot: 'p', camera: 'cam' });
      E.castOps(st, [{ op: 'shot', shot: { frame: 'corner', at: [[-30, 0, 0], [30, 0, 0]], ...(far ? { far } : {}) } }]);
      E.stepWorld(st, {}, 1 / 60, flat);
      const C = st.camera.transform.pos, L = st.camera.lookAt, run = Math.hypot(C[0] - L[0], C[1] - L[1]);
      return { run, up: Math.atan2(C[2] - L[2], run) * 180 / Math.PI };
    };
    const near = at(), far = at(2);
    expect(near.up).toBeGreaterThan(25);                                         // (high, not level)
    expect(far.run / near.run).toBeGreaterThan(1.9);                             // (twice as far off)
    expect(far.up).toBeGreaterThan(25);
  });

  it('a yaw stands the camera on that bearing from its subject: an authored shot in degrees, the rule\'s in radians', async () => {
    const { readScenes } = await import('../../playscape/ui/scenes.js');
    const [sc] = readScenes({ scenes: [{ id: 's', when: { start: true }, beats: [{ shot: { frame: 'low', on: ['tower'], yaw: 90 } }] }] });
    const shot = sc.beats[0].shot;
    expect(shot.yaw).toBeCloseTo(Math.PI / 2, 6);
    expect(() => readScenes({ scenes: [{ id: 's', when: { start: true }, beats: [{ shot: { frame: 'low', on: ['tower'], yaw: 'north' } }] }] })).toThrow(/yaw/);
    // (the camera north of the tower, looking south at it, whichever way the tower faces)
    const tower = { id: 'tower', rule: { type: 'static' }, body: { type: 'box', size: [4, 4, 40], radius: 5.5 }, transform: { pos: [0, 0, 0], heading: 0 } };
    const pilot = { id: 'p', pilotable: true, rule: { type: 'static' }, body: { type: 'box', size: [2, 2, 4], radius: 1 }, transform: { pos: [0, -200, 0], heading: 0 } };
    const st = E.createWorld({ entities: [pilot, tower, { id: 'cam', isCamera: true, rule: { type: 'follow', target: 'p' }, transform: { pos: [0, -220, 5], heading: Math.PI / 2 } }], pilot: 'p', camera: 'cam' });
    E.castOps(st, [{ op: 'shot', shot }]);
    E.stepWorld(st, {}, 1 / 60, flat);
    const C = st.camera.transform.pos;
    expect(C[1]).toBeGreaterThan(10);
    expect(Math.abs(C[0])).toBeLessThan(Math.abs(C[1]) * 0.2);
  });
});
