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

it('directs sakuga inserts with one graphic tick and independently sampled pose holds', async () => {
  const { skeletalSmear } = await import('./sakuga.js');
  const before = { elbow: [0, 0, 1], hand: [-0.5, 0, 1] };
  const after = { elbow: [0, 0, 1.1], hand: [0.2, 0, 1.3] };
  const sweeps = skeletalSmear(before, after, [['elbow', 'hand']]).map((q) => q.corners);
  expect(sweeps).toEqual([[before.elbow, before.hand, after.hand, after.elbow]]);
  const input = { ...raw, fps: 24, cinema: { seed: 42, sakuga: true, events: [{ ...event, sweeps }] } };
  const { plan } = normalizeShoot(input);
  const frames = sampleProgram(plan);
  expect(frames).toEqual(sampleProgram(normalizeShoot(plan).plan));
  expect(frames.filter((f) => f.sakuga?.ink)).toHaveLength(1);
  expect(frames[24].sakuga.insert).toBe('impact');
  expect(frames[23].sakuga.smear).toBe(true);
  expect(frames[24].world_t).toBe(frames[25].world_t);
  expect(frames[24].camera_t).not.toEqual(frames[25].camera_t);
  expect(frames.at(-1).world_t).toBe(2);
  const png = await sharp({ create: { width: 100, height: 72, channels: 3, background: '#606090' } })
    .png()
    .toBuffer();
  const result = await finishCinema([png, png], [frames[24], { ...frames[24], sakuga: undefined }], plan.cinema);
  expect(result[0].equals(result[1])).toBe(false);
  expect(cinemaOverlay(plan.cinema, cam, 0.96, 100, 72, frames[23].sakuga).toString()).toContain('<polygon');
});

it('keeps close events monotone, honors authored grain and suppresses graphic frames on request', () => {
  for (const fps of [12, 24, 30, 60]) {
    const cinema = {
      seed: 5,
      sakuga: { impactFrames: false, cuts: false, smear: false },
      events: [0.1, 0.16, 0.6, 1.13, 1.93].map((at) => ({ ...event, at })),
    };
    const frames = sampleProgram(normalizeShoot({ ...raw, cinema, fps }).plan);
    expect(frames.every((f, i) => !i || frames[i - 1].world_t <= f.world_t)).toBe(true);
    expect(frames.every((f) => !f.sakuga?.ink && !f.sakuga?.insert && !f.sakuga?.smear)).toBe(true);
    const authored = { ...raw, fps, shots: raw.shots.map((s) => ({ ...s, grain: 2 })) };
    const times = (spec) => sampleProgram(normalizeShoot(spec).plan).map((f) => f.world_t);
    expect(times({ ...authored, cinema })).toEqual(times(authored));
  }
  expect(() => cinemaPlan({ ...cinema, sakuga: { intensity: 2 } })).toThrow();
  expect(() => cinemaPlan({ ...cinema, events: [{ ...event, sweeps: [[1]] }] })).toThrow();
});

it('keeps the PNG channel count constant across overlays for video encoders', async () => {
  const shot = cinemaPlan({ ...cinema, sakuga: true });
  const png = await sharp({ create: { width: 96, height: 54, channels: 3, background: '#123456' } })
    .png()
    .toBuffer();
  for (const t of [0, 1]) expect((await sharp(await cinemaPNG(png, shot, cam, t)).metadata()).channels).toBe(4);
});
