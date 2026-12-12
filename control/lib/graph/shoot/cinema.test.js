import { it, expect } from 'vitest';
import sharp from 'sharp';
import { cinemaPlan, cinemaCamera, cinemaTiming } from './cinema.js';
import { cinemaPNG, cinemaOverlay, finishCinema } from '../../motion/cinema-pass.js';
import { normalizeShoot } from './plan.js';
import { programOf, sampleProgram } from './sample.js';
import { scoutShots, scoutPreview } from './scout.js';

const event = {
  at: 1,
  point: [0, 0, 1],
  trails: [
    [-1, 0, 2],
    [1, 0, 2],
  ],
};
const cinema = { seed: 93, events: [event] };
const cam = { pos: [0, -4, 1], look: [0, 0, 1], hfov: 48, roll: 0 };
const raw = {
  cameras: [{ id: 'main', keys: [{ t: 0, pos: cam.pos, poi: cam.look }] }],
  shots: [{ camera: 'main', span: [0, 2] }],
};
it('persists the resolved treatment and applies a bounded impulse and ramp', () => {
  const { plan } = normalizeShoot({ ...raw, cinema });
  expect(plan.cinema.style).toBe('anime');
  expect(normalizeShoot(plan).plan).toEqual(plan);
  expect(programOf(plan).total).toBeGreaterThan(2);
  expect(programOf(normalizeShoot(raw).plan).total).toBe(2);
  expect(cinemaCamera(cam, 1.04, plan.cinema).hfov).toBeLessThan(cam.hfov);
  expect(cinemaCamera(cam, 1.5, plan.cinema)).toBe(cam);
  const times = sampleProgram(plan).map((f) => f.world_t);
  expect(times).toEqual(times.slice().sort((a, b) => a - b));
});
it('does not overwrite authored timing or overlap neighbouring ramps', () => {
  const timed = { ...raw.shots[0], time: [{ at: 1, hold: 0.2 }] };
  const c = cinemaPlan({ ...cinema, events: [{ ...event, at: 1.035 }, event] });
  expect(cinemaTiming(timed, c)).toBe(timed);
  const [a, b] = cinemaTiming(raw.shots[0], c).time;
  expect(a.span[1]).toBeLessThanOrEqual(b.span[0]);
});
it('replays particles, clips behind the eye and preserves untreated frames', async () => {
  const png = await sharp({ create: { width: 200, height: 120, channels: 3, background: '#344861' } })
    .png()
    .toBuffer();
  const config = cinemaPlan(cinema);
  const run = () => cinemaPNG(png, config, cam, 1.05);
  const out = await run();
  expect(out.equals(await run())).toBe(true);
  expect(out.equals(png)).toBe(false);
  expect(cinemaOverlay(config, { ...cam, look: [0, -10, 1] }, 1, 200, 120)).toBeNull();
  expect(await cinemaPNG(png, null, cam, 1)).toBe(png);
  const frames = sampleProgram(normalizeShoot({ ...raw, cinema }).plan);
  const [baked] = await finishCinema([png], [frames[0]], config);
  expect(baked.equals(png)).toBe(false);
});
it('accepts a single subject and returns a reusable preview on a seeded event', async () => {
  const ctx = {
    subjects: new Map([['a', { id: 'a', kind: 'walker', box: { hgt: 1.75 }, at: () => ({ pos: [0, 0, 0], heading: 0 }) }]]),
    aspect: 16 / 9,
  };
  const opts = { on: 'a', seed: 92, cinema: { events: [event] } };
  const r = scoutShots(opts, ctx);
  expect(r.plan.cinema.style).toBe('fantasy');
  expect((await scoutPreview(r, opts, ctx)).png.length).toBeGreaterThan(300);
});
it('validates marks and rejects unknown treatments', () => {
  for (const bad of [
    { events: [] },
    { style: 'typo' },
    { seed: -1 },
    { events: [{ at: 0, point: [1, 2] }] },
    { events: [{ ...event, trails: [[1]] }] },
  ])
    expect(() => cinemaPlan({ ...cinema, ...bad })).toThrow();
});
