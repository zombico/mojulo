import { it, expect } from 'vitest';
import { ankleRelief, heelBlend, footProfile } from './body-relational-feet.js';

const joints = { kneeR: [0, 0, 0.43], ankleR: [0, 0, 0], toeBaseR: [0, 0.085, 0], toeTipR: [0, 0.166, 0] };
const points = {
  tread: [0.04, -0.03, -0.045], toe: [0.04, 0.085, 0], calf: [0.03, -0.04, 0.18],
  heel: [0.05, -0.025, 0.006], tendon: [0, -0.04, 0.072], groove: [0.021, -0.04, 0.072],
  outside: [0.04, -0.006, 0.029], inside: [-0.04, -0.006, 0.029],
};
function part() {
  return { slots: Object.keys(points), stations: [{ points: structuredClone(points) }] };
}

it('keeps the ankle overlap coincident, with a narrow heel and staggered ankle bones', () => {
  const foot = part(), shank = part();
  ankleRelief(joints, -0.045, shank, foot);
  const p = foot.stations[0].points;
  expect(shank.stations[0].points).toEqual(p);
  expect(p.heel[0]).toBeLessThan(points.heel[0]);
  expect(p.tendon[1]).toBeLessThan(p.groove[1]);
  expect(p.outside[0]).toBeGreaterThan(-p.inside[0]);
  for (const k of ['calf', 'tread', 'toe']) expect(p[k]).toEqual(points[k]);
  for (const k of foot.slots) expect(p[k][2]).toEqual(points[k][2]);
});

it('rounds the heel rim and lifts the inner arch between grounded contact pads', () => {
  const foot = { slots: ['heel', 'rim', 'inner', 'outer', 'ball'], stations: [{ points: {
    heel: [0, -0.03, -0.045], rim: [0.04, -0.01, -0.042],
    inner: [-0.023, 0.029, -0.045], outer: [0.023, 0.029, -0.045], ball: [0, 0.085, -0.045],
  } }] };
  const shank = part(), toes = { slots: ['overlap', 'tip'], stations: [{ points: {
    overlap: [0.03, 0.05, 0.01], tip: [0, 0.166, -0.02],
  } }] };
  heelBlend(joints, -0.045, shank, foot, toes);
  const { heel, rim, inner, outer, ball } = foot.stations[0].points;
  expect(heel[2]).toBe(-0.045);
  expect(heel[1]).toBeLessThan(-0.02);
  expect(ball).toEqual([0, 0.085, -0.045]);
  expect(rim[0]).toBeLessThan(0.04);
  expect(inner[2] - outer[2]).toBeGreaterThan(0.008);
  expect(outer[2]).toBeGreaterThan(-0.045);
  expect(toes.stations[0].points.overlap[2]).toBeLessThan(0.01);
  expect(toes.stations[0].points.tip).toEqual([0, 0.166, -0.02]);
});

it('tapers the outer ball and rounds the tips without lifting the contact pads', () => {
  const p = {
    outer: [0.05, 0.085, -0.03], inner: [-0.05, 0.085, -0.03],
    arch: [0, 0.074, 0.004], heel: [0, -0.04, -0.045], ball: [0, 0.085, -0.045],
    second: [-0.007, 0.153, -0.035], big: [-0.032, 0.17, -0.032], shin: [0.035, 0, 0.08],
  };
  const make = () => ({ slots: Object.keys(p), stations: [{ points: structuredClone(p) }] });
  const foot = make(), toes = make();
  footProfile(joints, -0.045, foot, toes);
  const q = foot.stations[0].points;
  expect(q).toEqual(toes.stations[0].points);
  expect(q.outer[0]).toBeLessThan(-q.inner[0]);
  expect(q.arch[2]).toBeGreaterThan(p.arch[2]);
  expect(q.second[1]).toBeGreaterThan(p.second[1]);
  expect(q.second[1]).toBeLessThan(q.big[1]);
  expect(q.big[2]).toBeGreaterThan(p.big[2]);
  expect(q.shin).toEqual(p.shin);
  for (const k of ['heel', 'ball']) expect(q[k][2]).toBe(-0.045);
});
