import { it, expect } from 'vitest';
import { composeDrama, reflowFilm } from './dramaturgy.js';
import { filmOfOrder, orderErrors } from './order.js';
import { filmErrors, sceneStamp } from './film.js';
import { actScene } from '../actor/scene.js';
import { coverScene } from '../actor/coverage.js';
import { nativeShots } from './native.js';
import { direct } from '../shoot/director.js';
const cast = { ana: {}, ben: {} };
const events = [
  { id: 'intent', notes: 'Ana notices a light.', moment: { opens: 'source' } },
  { id: 'anticipation', notes: 'She watches.', moment: { delays: 'source' } },
  { id: 'release', notes: 'The light breaks free.' },
  { id: 'reveal', notes: 'Ben appears.', moment: { resolves: 'source', importance: 1 } },
  { id: 'reaction', notes: 'Ana nods.' },
];
const make = (arc = 'suspense', seed = 22, options = {}) =>
  filmOfOrder({ cast, events, dramaturgy: { arc, seed, duration: 15, ...options } });
const read = (F) => composeDrama(F.order.dramaturgy, F.order.events);
it('tracks unresolved questions and rejects impossible timing, malformed moments and reversed dependencies', () => {
  expect(read(make()).beats.map((b) => b.pending)).toEqual([['source'], ['source'], ['source'], [], []]);
  expect(() => make('comedy', 1, { duration: 9 })).toThrow(/duration/);
  expect(() => make('comedy', 1, { blocking: true })).toThrow(/duration/);
  expect(() => make('unknown')).toThrow(/arc/);
  expect(orderErrors({ cast, events }).join()).toMatch(/moment/);
  expect(() => filmOfOrder({ cast, events: events.slice(1), dramaturgy: {} })).toThrow(/unopened/);
  expect(read(filmOfOrder({ cast, events: events.slice(0, 2), dramaturgy: {} })).advice[0].id).toBe('open-question');
});
it('replays each arc, varies with seed and reserves the ink frame for one peak', () => {
  for (const arc of ['explosive', 'heroic', 'comedy', 'suspense', 'sakuga', 'escalation']) {
    const F = make(arc),
      plan = read(F);
    expect(F).toEqual(make(arc));
    expect(filmErrors(F)).toEqual([]);
    expect(plan.beats.reduce((s, b) => s + b.emphasis, 0)).toBe(100);
    expect(plan.duration).toBe(15);
    expect(plan.beats.filter((b) => b.major)).toHaveLength(1);
    let ink = 0;
    for (const s of F.scenes) {
      const S = actScene(s),
        N = nativeShots(S, coverScene(S, s));
      expect(S.seconds).toBeCloseTo(s.cinematic.duration, 2);
      ink += N.editorial?.filter((f) => f.sakuga?.ink).length ?? 0;
    }
    expect(ink).toBe(arc === 'sakuga' ? 1 : 0);
  }
  expect(read(make()).beats.map((b) => b.cinematic.treatment)).not.toEqual(
    read(make('suspense', 87)).beats.map((b) => b.cinematic.treatment),
  );
  expect(read(make()).beats[1].seconds).toBeGreaterThan(read(make('explosive')).beats[1].seconds);
});
it('retains authored scenes and only invalidates the revised board for a local withholding change', () => {
  const F = make(),
    G = structuredClone(F);
  G.order.events[1].moment.withhold = true;
  const H = reflowFilm(G, F);
  expect(H.scenes.filter((s) => sceneStamp(F, s.id) !== sceneStamp(H, s.id)).map((s) => s.id)).toEqual(['anticipation']);
  expect(direct(H.scenes[1].cinematic, Object.keys(cast)).every((x) => x.shot.on.join() === 'ana')).toBe(true);
  const J = structuredClone(H);
  J.scenes[0].script = 'ANA: Wait.';
  J.order.dramaturgy.arc = 'heroic';
  expect(reflowFilm(J, H).scenes[0]).toEqual(J.scenes[0]);
  const K = filmOfOrder({
    cast,
    events: [
      { ...events[0], script: 'ANA: Hello.' },
      { ...events[1], cinematic: { event: 'victory' } },
    ],
    dramaturgy: {},
  });
  expect(K.scenes[0].cinematic).toBeUndefined();
  expect(K.scenes[1].cinematic).toEqual({ event: 'victory' });
});
it('plays blocked scenes and supports a peak without ink', () => {
  const F = make('sakuga', 55, { blocking: true, duration: 23, impactFrames: false });
  for (const s of F.scenes) {
    expect(s.marks.arrival).toBeDefined();
    const S = actScene(s),
      N = nativeShots(S, coverScene(S, s));
    expect(S.seconds).toBeCloseTo(s.cinematic.duration, 2);
    if (s.cinematic.accent) {
      expect(N.editorial.some((f) => f.sakuga?.ink)).toBe(false);
      expect(N.editorial.some((f) => f.sakuga?.phase === 'hold')).toBe(true);
    }
  }
});
it('keeps the pair together at contact, with positive shot lengths even at minimum duration', () => {
  const F = make('explosive', 11, { duration: 10 });
  const scene = F.scenes[3];
  const beats = direct({ ...scene.cinematic, event: 'transformation' }, Object.keys(cast));
  expect(beats[1].shot.on).toEqual(['ana', 'ben']);
  expect(beats.every((b) => b.for > 0)).toBe(true);
  expect(beats.reduce((n, b) => n + b.for, 0)).toBeCloseTo(2, 3);
  expect(() => direct({ event: 'victory', duration: 2 }, Object.keys(cast))).toThrow(/4–60/);
  expect(() => make('sakuga', 1, { duration: 301 })).toThrow(/duration/);
  expect(read(make('heroic', 1, { duration: 299.999 })).duration).toBe(299.999);
});
it('places the film cue on the feature and the actual sakuga accent', () => {
  const F = make('sakuga', 55);
  for (const b of read(F).beats) {
    const scene = F.scenes.find(s => s.id === b.id);
    const C = coverScene(actScene(scene), scene);
    const [lo, hi] = C.shots[1].span;
    expect(Math.abs(b.cue - b.at - (lo + hi) / 2)).toBeLessThan(.001);
    if (b.major) expect(Math.abs(C.cinema.events[0].at - b.cue + b.at)).toBeLessThan(.001);
  }
});
