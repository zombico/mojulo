import { it, expect } from 'vitest';
import { filmOfOrder } from './order.js';
import { filmErrors, sceneStamp } from './film.js';
import { studioLooks, studioDirection, studioLook, blenderLook } from '../scene/studio-looks.js';
import { drawFilmFigure } from './drawing.js';
import { plan2D } from '../animation2d/studio.js';
import { frameLayers } from '../animation2d/composite.js';
import { drawCel } from '../animation2d/drawing.js';
import crossing from '../animation2d/crossing.json' with { type: 'json' };
import westwind from '../animation2d/westwind.json' with { type: 'json' };

it('invalidates only scenes whose effective drawing changed', () => {
  const f = filmOfOrder(
    {
      look: 'pigment',
      cast: { ada: 'sk_ada' },
      events: [
        { id: 'door', notes: 'Arrival', look: 'cels' },
        { id: 'exit', notes: 'Departure' },
      ],
    },
    { kindOf: () => 'hero' },
  );
  expect(filmErrors(f)).toEqual([]);
  const door = sceneStamp(f, 'door'),
    exit = sceneStamp(f, 'exit');
  f.look = 'sculpt';
  expect(sceneStamp(f, 'door')).toBe(door);
  expect(sceneStamp(f, 'exit')).not.toBe(exit);
  f.scenes[0].look = 'invalid';
  expect(filmErrors(f).join()).toContain('look');
});
it('directs each cut independently without changing exposure, lighting or acting', () => {
  const w = structuredClone(crossing),
    e = w.order.events[0];
  w.order.look = 'animation';
  e.look = 'cels';
  e.shots[1].look = 'film';
  e.shots[2].look = 'world';
  w.bible.places.valley.vexar = { depiction: 'pigment' };
  const p = plan2D(w),
    base = plan2D(crossing);
  expect(p.assets).toEqual(base.assets);
  const at = (f) => frameLayers(p, e.id, f);
  expect(at(50).vexar.depiction).toMatchObject({ cast: 'cels', room: 'anime' });
  expect(at(51).vexar).toBeUndefined();
  expect(at(108).vexar).toEqual(studioDirection('pigment'));
  for (const f of [50, 51, 108]) {
    const { look, vexar, ...play } = at(f);
    expect(play).toEqual(frameLayers(base, e.id, f));
  }
  e.shots[1].look = 'bad';
  expect(() => plan2D(w)).toThrow(/look/);
});
it('inherits the order on a held cel, preserving transparent pixels and coverage', () => {
  const w = structuredClone(westwind);
  w.order.look = 'imperfect-cel';
  const view = frameLayers(plan2D(w), w.order.events[0].id, 0);
  expect(view.look).toBe('cels');
  const pixels = { data: new Uint8ClampedArray([113, 85, 49, 180, 1, 2, 3, 0]) };
  const room = drawCel(structuredClone(pixels), view, 'room');
  drawCel(pixels, view);
  expect(pixels.data).not.toEqual(room.data);
  expect([...pixels.data.slice(3)]).toEqual([180, 1, 2, 3, 0]);
});
it('leaves the rig and its source colours reusable', () => {
  const col = Buffer.from([89, 74, 23]).toString('base64'),
    fig = { parts: [{ col }], clips: {} };
  expect(drawFilmFigure(fig, studioDirection('continuous'))).toBe(fig);
  const painted = drawFilmFigure(fig, studioDirection('cels'));
  expect(painted.parts[0].col).not.toBe(col);
  expect(fig.parts[0].col).toBe(col);
  expect(painted.clips).toBe(fig.clips);
});
it('resolves the catalogue and keeps legacy renderer choices', () => {
  for (const name of studioLooks) {
    expect(['anime', 'film']).toContain(blenderLook(name));
    studioDirection(name);
  }
  expect(studioDirection('anime')).toBeUndefined();
  expect(studioLook('imperfect-cel')).toBe('cels');
  expect(blenderLook('cels')).toBe('anime');
});
