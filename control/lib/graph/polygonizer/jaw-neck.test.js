import { it, expect } from 'vitest';
import { fitJawNeck } from './hero-relational-head.js';

it('tapers a broad column at the jaw, preserving its base, nape and mirror symmetry', () => {
  const neck = { slots: ['a','b','c','d'], stations: [0, 0.02, 0.04, 0.06, 0.08, 0.16].map((z) => ({
    points: { a: [-0.05, 0, z], b: [0, 0.055, z], c: [0.05, 0, z], d: [0, -0.04, z] },
  })) };
  const old = structuredClone(neck);
  fitJawNeck(neck, 2, [0.04, 0.018, 0.08], [0, 0.08, 0.04]);
  expect(neck.stations[0]).toEqual(old.stations[0]);
  expect(neck.stations.at(-1)).toEqual(old.stations.at(-1));
  const { a, b, c, d } = neck.stations[4].points;
  expect(c[0]).toBeLessThan(0.04);
  expect(c[0]).toBeGreaterThan(0.034);
  expect(a[0]).toBe(-c[0]);
  expect(b[1]).toBeLessThan(0.045);
  expect(d).toEqual(old.stations[4].points.d);
  const slim = structuredClone(old);
  fitJawNeck(slim, 2, [0.06, 0.04, 0.08], [0, 0.09, 0.04]);
  expect(slim).toEqual(old);
});

it('carries paired relief diagonally up the neck while holding its root and jaw', () => {
  const slots = Array.from({ length: 32 }, (_, i) => String(i));
  const neck = { slots, stations: Array.from({ length: 9 }, (_, j) => ({
    points: Object.fromEntries(slots.map((s) => {
      const angle = Number(s) * Math.PI / 16;
      return [s, [0.05 * Math.sin(angle), 0.05 * Math.cos(angle), j * 0.015]];
    })),
  })) };
  const old = structuredClone(neck), go = [0.04, 0.018, 0.105], chin = [0, 0.08, 0.06];
  fitJawNeck(old, 4, go, chin);
  fitJawNeck(neck, 4, go, chin, true);
  for (const i of [0, 1, 7, 8]) expect(neck.stations[i]).toEqual(old.stations[i]);
  const at = (i, j) => neck.stations[i].points[j];
  for (const i of [2, 3, 4, 5, 6]) for (let j = 1; j < 16; j++) {
    const [x, y, z] = at(i, j);
    expect(at(i, 32 - j)).toEqual([-x, y, z]);
    expect(z).toBeCloseTo(i * 0.015);
  }
  expect(at(4, 8)[0]).toBeLessThan(old.stations[4].points[8][0]);
  expect(at(4, 5)[1]).toBeGreaterThan(old.stations[4].points[5][1]);
});

it('varies neck definition while keeping the jaw attachment and root fixed across physique settings', () => {
  const make = (definition) => {
    const slots = Array.from({ length: 32 }, (_, i) => String(i));
    const stations = Array.from({ length: 8 }, (_, i) => ({
      points: Object.fromEntries(slots.map((s) => {
        const angle = Number(s) * Math.PI / 16;
        return [s, [0.05 * Math.sin(angle), 0.05 * Math.cos(angle), i * 0.015]];
      })),
    }));
    fitJawNeck({ slots, stations }, 4, [0.045, 0.018, 0.105], [0, 0.08, 0.06], definition);
    return stations;
  };
  const soft = make(0.5), strong = make(1.5);
  for (const i of [0, 1, 7]) expect(soft[i]).toEqual(strong[i]);
  expect(strong[4].points[5][0]).toBeGreaterThan(soft[4].points[5][0]);
  expect(strong[4].points[27][0]).toBe(-strong[4].points[5][0]);
});

it('carries the paired muscle above the jaw and fades at the ear and collar', () => {
  const slots = Array.from({ length: 32 }, (_, i) => String(i));
  function build(strength, path) {
    const stations = Array.from({ length: 12 }, (_, i) => ({
      points: Object.fromEntries(slots.map(s => {
        const a = Number(s) * Math.PI / 16;
        return [s, [0.05 * Math.sin(a), 0.05 * Math.cos(a), i * 0.015]];
      })),
    }));
    fitJawNeck({ slots, stations }, 4, [0.045, 0.018, 0.105], [0, 0.08, 0.06], strength, path ? [0.07, 0, 0.15] : null);
    return stations;
  }
  const original = build(1, false), current = build(1, true), soft = build(0.5, true);
  for (const i of [0, 1, 10, 11]) expect(current[i]).toEqual(original[i]);
  expect(current[8].points[8][0]).toBeGreaterThan(soft[8].points[8][0]);
  expect(soft[8].points[8][0]).toBeGreaterThan(original[8].points[8][0]);
  for (let i = 2; i < 10; i++) {
    expect(current[i].points[8][0]).toBe(-current[i].points[24][0]);
    expect(current[i].points[8][2]).toBe(original[i].points[8][2]);
  }
});
