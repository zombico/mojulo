import { describe, expect, it } from 'vitest';
import { plan2D } from './studio.js';
import { book2D } from './book.js';
import westwind from './westwind.json' with { type: 'json' };

const root = 'courier/v1/turned',
  lip = root + '/mouth/open';
const at = (e, f) => e.exposures.find((x) => x.start <= f && x.end > f).layers;
describe('2D production orders', () => {
  it('shares drawings across Westwind takes and preserves independent eye and mouth exposures', () => {
    const plan = plan2D(westwind),
      [a, b] = plan.events;
    expect(plan.counts).toEqual({ reuse: 8, generate: 0, render: 0, review: 0 });
    expect(plan.assetsReady).toBe(true);
    expect(at(a, 40)).toEqual(['courier/v1/profile']);
    expect(at(a, 41)).toEqual([root]);
    expect(at(a, 134)).toEqual([root, root + '/eyes/shut', lip]);
    expect(at(b, 127)).toEqual(at(a, 134));
    expect(at(b, 134)).toEqual([root]);
    expect(plan2D(JSON.parse(JSON.stringify(westwind)))).toEqual(plan);
  });
  it('commissions a missing cel once, waits for review and reuses after approval', () => {
    const w = structuredClone(westwind),
      inv = w.bible.inventory;
    delete inv[lip];
    const p = plan2D(w);
    expect(p.counts.generate).toBe(1);
    expect(p.assets.find((a) => a.key === lip)).toMatchObject({
      events: ['relief', 'hesitation'],
      dependency: root,
      action: 'generate',
    });
    expect(p.events.map((e) => e.waiting)).toEqual([[lip], [lip]]);
    inv[lip] = { ref: 'new.png', status: 'review' };
    expect(plan2D(w).counts).toMatchObject({ generate: 0, review: 1 });
    inv[lip].status = 'approved';
    expect(plan2D(w).assetsReady).toBe(true);
  });
  it('isolates model revisions and keeps location artwork', () => {
    const w = structuredClone(westwind);
    w.bible.cast.courier.revision = 'v2';
    expect(plan2D(w).counts).toMatchObject({ generate: 7, reuse: 1 });
  });
  it('shares one set pass until the camera changes', () => {
    const w = structuredClone(westwind);
    Object.assign(w.bible.places.valley, { mode: '3d', ref: 'sk_valley' });
    expect(plan2D(w).counts).toMatchObject({ reuse: 7, render: 1 });
    w.order.events[1].camera = 'wide';
    expect(plan2D(w).counts.render).toBe(2);
  });
  it('leaves notes waiting for layout and accepts deliberate empty sets', () => {
    const w = structuredClone(westwind);
    delete w.order.events[0].tracks;
    expect(plan2D(w).events[0].waiting).toEqual(['layout']);
    w.order.events[0].backgroundOnly = true;
    expect(plan2D(w).events[0].assetsReady).toBe(true);
  });
  it('rejects incompatible angles, overlapping times and duplicate ids', () => {
    const w = structuredClone(westwind),
      [a, b] = w.order.events;
    a.tracks.courier = [[0, 'profile', 'shut']];
    expect(() => plan2D(w)).toThrow(/Unsupported/);
    a.tracks.courier = [
      [0, 'profile'],
      [0, 'turned'],
    ];
    expect(() => plan2D(w)).toThrow(/cue time/);
    a.tracks.courier.pop();
    b.id = a.id;
    expect(() => plan2D(w)).toThrow(/unique/);
  });
  it('escapes client text in the production bible', () => {
    const w = structuredClone(westwind);
    w.order.title = '<script>bad()</script>';
    expect(book2D(w)).toContain('&lt;script&gt;').not.toContain('<script>');
  });
});

it('groups five missing patches on one sheet after the base pose is approved', () => {
  const w = structuredClone(westwind),
    inv = w.bible.inventory;
  for (const k of Object.keys(inv)) if (k.startsWith(root + '/')) delete inv[k];
  const p = plan2D(w);
  expect(p.commissions).toHaveLength(1);
  expect(p.commissions[0].items).toHaveLength(5);
  expect(p.commissions[0].reference).toBe('portrait-02.png');
  inv[root].status = 'review';
  expect(plan2D(w).commissions[0]).toMatchObject({ waitingFor: root, reference: null });
});
