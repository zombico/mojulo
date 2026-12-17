process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';

import { describe, it, expect, beforeEach } from 'vitest';
import { closeDb } from '@/lib/db/index';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { runExperimentSweepHandler } from './research-sweep.js';
import { startResearchHandler, getResearchHandler, synthesizeAbstractHandler } from './research-mode.js';
import { experimentsToChartManifest } from '@/lib/sketch-derive';

beforeEach(() => {
  closeDb();
});

async function freshBook(title = 'range vs gravity') {
  const { research_ref } = await startResearchHandler({ title });
  return research_ref;
}

const BASE = { scenario: 'projectile', v0: 18, angle: 45 };
const GRAVITIES = [1.62, 9.8, 24.79];   // Moon, Earth, Jupiter

describe('run_experiment_sweep — the sweep as one call', () => {
  it('binds one experiment per value plus one figure, with provenance and outcomes', async () => {
    const research_ref = await freshBook();
    const out = await runExperimentSweepHandler({ research_ref, base: BASE, param: 'g', values: GRAVITIES, outcome: 'range' });
    expect(out.ok).toBe(true);
    expect(out.table).toHaveLength(3);

    const book = await getResearchHandler({ research_ref });
    const experiments = book.items.filter((it) => it.kind === 'experiment');
    const figures = book.items.filter((it) => it.kind === 'sketch');
    expect(experiments).toHaveLength(3);
    expect(figures).toHaveLength(1);
    // provenance rides every experiment: recipe pins the swept value, series orders the sweep
    experiments.forEach((it, i) => {
      expect(it.metadata.recipe.g).toBe(GRAVITIES[i]);
      expect(it.metadata.series).toMatchObject({ param: 'g', value: GRAVITIES[i], index: i });
      expect(it.metadata.stats.scenario).toBe('projectile');
    });
  });

  it('outcomes are real physics: range·g is constant at fixed v0 and angle', async () => {
    const research_ref = await freshBook();
    const out = await runExperimentSweepHandler({ research_ref, base: BASE, param: 'g', values: GRAVITIES });
    const products = out.table.map((row) => row.outcomes.range * row.value);
    // range = v0²·sin(2θ)/g → range·g = v0²·sin(2θ) = 324 for v0=18, θ=45°
    for (const p of products) expect(p).toBeCloseTo(324, 0);
    // and flight time falls as g rises
    const times = out.table.map((r) => r.outcomes.flightTime);
    expect(times[0]).toBeGreaterThan(times[1]);
    expect(times[1]).toBeGreaterThan(times[2]);
  });

  it('the auto-plot is a real minted chart: axes, polyline through every point, bound into the book', async () => {
    const research_ref = await freshBook();
    const out = await runExperimentSweepHandler({ research_ref, base: BASE, param: 'g', values: GRAVITIES, outcome: 'range' });
    const chart = SketchRepository.getByRef(out.chart.sketch_ref);
    expect(chart).toBeTruthy();
    const polyline = chart.manifest.marks.find((m) => m.kind === 'polyline');
    expect(polyline.points).toHaveLength(3);
    expect(chart.manifest.marks.filter((m) => m.kind === 'circle')).toHaveLength(3);
    expect(chart.title).toBe('projectile: range vs g');
  });

  it('a swept book reviews clean — every sweep point is a verifiable experiment', async () => {
    const research_ref = await freshBook();
    await runExperimentSweepHandler({ research_ref, base: BASE, param: 'g', values: GRAVITIES });
    const out = await synthesizeAbstractHandler({ research_ref, abstract: 'range ∝ 1/g', review: true });
    expect(out.review).toMatchObject({ items_checked: 3, consistent: true });
  });

  it('gates up front — nothing half-binds on a bad sweep', async () => {
    const research_ref = await freshBook();
    await expect(
      runExperimentSweepHandler({ research_ref, base: BASE, param: 'flywheelR', values: [1, 2] }),
    ).rejects.toThrow(/not sweepable/);
    await expect(
      runExperimentSweepHandler({ research_ref, base: { scenario: 'lever' }, param: 'g', values: [1, 2] }),
    ).rejects.toThrow(/no single-body dynamics rule/);
    await expect(
      runExperimentSweepHandler({ research_ref, base: BASE, param: 'g', values: [9.8] }),
    ).rejects.toThrow(/2–12/);
    await expect(
      runExperimentSweepHandler({ research_ref, base: { kind: 'orbit-view', scenario: 'system' }, param: 'g', values: [1, 2] }),
    ).rejects.toThrow(/mechanics-view or pulsar-view/);

    const book = await getResearchHandler({ research_ref });
    expect(book.items).toHaveLength(0);
  });
});

describe('run_experiment_sweep — a mechanics experiment without a research book', () => {
  it('lands the runs and their plot in one new folder, each run with its outcomes, and binds nothing', async () => {
    const r = await runExperimentSweepHandler({ base: BASE, param: 'g', values: GRAVITIES, outcome: 'range' });
    expect(r.ok).toBe(true);
    expect(r.research_ref).toBeUndefined();
    expect(r.folder_ref).toMatch(/^fld_/);
    expect(r.table).toHaveLength(GRAVITIES.length);
    for (const row of r.table) {
      expect(row.item_id).toBeUndefined();
      expect(SketchRepository.getByRef(row.ref).folderRef).toBe(r.folder_ref);
      expect(row.outcomes.range * row.value).toBeCloseTo(18 * 18, 0); // range·g = v0²·sin(2θ)
    }
    expect(SketchRepository.getByRef(r.chart.sketch_ref).folderRef).toBe(r.folder_ref);
    expect(r.chart.item_id).toBeUndefined();
  });

  it('gates before it makes a folder, and still refuses a book that does not exist', async () => {
    await expect(runExperimentSweepHandler({ base: BASE, param: 'flywheelR', values: [1, 2] })).rejects.toThrow(/not sweepable/);
    await expect(runExperimentSweepHandler({ base: { scenario: 'lever' }, param: 'g', values: [1, 2] })).rejects.toThrow(/no single-body dynamics rule/);
    await expect(runExperimentSweepHandler({ research_ref: 'rs_nope', base: BASE, param: 'g', values: [1, 2] })).rejects.toThrow(/not found/);
    const { SketchFolderRepository } = await import('@/lib/db/repositories/sketch-folders');
    expect(SketchFolderRepository.list()).toHaveLength(0);
  });
});

describe('run_experiment_sweep — experimental mathematics, zero new machinery', () => {
  // The pendulum's amplitude-dependence is a real result in classical analysis: the exact
  // period is an elliptic integral, T(θ₀) = 2π√(L/g)·(1 + θ₀²/16 + 11θ₀⁴/3072 + …). The
  // RK4 rule is honest about large angles, so sweeping the release angle materializes that
  // correction as data — a mathematical experiment run entirely through the notebook verb.
  it('pendulum period vs release angle traces the elliptic-integral correction', async () => {
    const research_ref = await freshBook('pendulum isochronism breakdown');
    const L = 12, g = 9.8;
    const ANGLES = [10, 25, 40, 55, 70];   // degrees
    const out = await runExperimentSweepHandler({
      research_ref, base: { scenario: 'pendulum', length: L, g }, param: 'angle', values: ANGLES,
    });

    const T0 = 2 * Math.PI * Math.sqrt(L / g);   // small-angle period
    out.table.forEach((row, i) => {
      const th = (ANGLES[i] * Math.PI) / 180;
      const series = T0 * (1 + (th * th) / 16 + (11 * th ** 4) / 3072);
      expect(row.outcomes.flightTime).toBeCloseTo(series, 1);
      expect(Math.abs(row.outcomes.flightTime - series) / series).toBeLessThan(0.005);
    });
    // and the qualitative shape: period grows monotonically with amplitude (isochronism fails)
    const periods = out.table.map((r) => r.outcomes.flightTime);
    for (let i = 1; i < periods.length; i++) expect(periods[i]).toBeGreaterThan(periods[i - 1]);
    // the measured correction at 70° is ~10% — far beyond sampling noise
    expect(periods.at(-1) / T0).toBeGreaterThan(1.08);
  });

  it('spring isochronism holds — the null result: period is flat across amplitude', async () => {
    const research_ref = await freshBook('spring isochronism');
    const out = await runExperimentSweepHandler({
      research_ref, base: { scenario: 'spring', k: 12, mass: 1 }, param: 'amplitude', values: [2, 6, 12, 24],
    });
    const T = 2 * Math.PI / Math.sqrt(12 / 1);
    for (const row of out.table) expect(row.outcomes.flightTime).toBeCloseTo(T, 6);
  });
});

describe('experimentsToChartManifest — the pure auto-plot derive', () => {
  it('is deterministic and sorts points by x', () => {
    const spec = { title: 't', param: 'g', outcome: 'range', points: [{ x: 9.8, y: 33 }, { x: 1.62, y: 200 }] };
    const a = experimentsToChartManifest(spec), b = experimentsToChartManifest(spec);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    const poly = a.marks.find((m) => m.kind === 'polyline');
    expect(poly.points[0][0]).toBeLessThan(poly.points[1][0]);   // left-to-right in x
  });

  it('refuses fewer than 2 points', () => {
    expect(() => experimentsToChartManifest({ param: 'g', outcome: 'range', points: [{ x: 1, y: 2 }] })).toThrow(/>= 2/);
  });
});

describe('run_experiment_sweep — variations of a stored recipe', () => {
  const diagram = (w) => ({ title: 'box', viewBox: { width: 320, height: 200 }, stations: [{ id: 's', kind: 'input', label: 'in', x: 40, y: 60, w, h: 80 }], edges: [] });
  async function stored() {
    const { createSketchHandler: create } = await import('./sketch-mint.js');
    return (await create({ title: 'box', manifest: diagram(240) })).ref;
  }

  it('one variant per value, each the stored recipe with that value set, in one new folder; the source unchanged', async () => {
    const ref = await stored();
    const out = await runExperimentSweepHandler({ ref, path: '/stations/0/w', values: [120, 180, 260] });
    expect(out).toMatchObject({ ok: true, from: ref, path: '/stations/0/w', was: 240 });
    expect(out.variants.map((v) => v.value)).toEqual([120, 180, 260]);
    out.variants.forEach((v) => {
      const row = SketchRepository.getByRef(v.ref);
      expect(row.manifest.stations[0].w).toBe(v.value);
      expect(row.folderRef ?? row.folder_ref).toBe(out.folder_ref);
    });
    expect(SketchRepository.getByRef(ref).manifest.stations[0].w).toBe(240);
  });

  it('refuses a path the recipe does not set, repeated values, and a count out of range, minting nothing', async () => {
    const ref = await stored();
    const before = SketchRepository.list?.().length;
    await expect(runExperimentSweepHandler({ ref, path: '/stations/0/depth', values: [1, 2] })).rejects.toThrow(/has nothing at '\/stations\/0\/depth'/);
    await expect(runExperimentSweepHandler({ ref, path: '/stations/0/w', values: [1, 1] })).rejects.toThrow(/values repeat/);
    await expect(runExperimentSweepHandler({ ref, path: '/stations/0/w', values: [1] })).rejects.toThrow(/2–12 values/);
    await expect(runExperimentSweepHandler({ ref, research_ref: 'r', path: '/x', values: [1, 2] })).rejects.toThrow(/Pass one form/);
    if (before !== undefined) expect(SketchRepository.list().length).toBe(before);
  });

  it('stops at the first variant its kind refuses and says what it minted', async () => {
    const ref = await stored();
    const out = await runExperimentSweepHandler({ ref, path: '/stations/0/kind', values: ['input', 'not-a-station-kind', 'input-2'] });
    expect(out.ok).toBe(false);
    expect(out.variants).toHaveLength(1);
    expect(out.refused.value).toBe('not-a-station-kind');
  });
});

describe('run_experiment_sweep — variations in words (a mangekyou order)', () => {
  const coloured = () => ({ title: 'swatch', viewBox: { width: 200, height: 100 }, marks: [
    { kind: 'rect', x: 10, y: 10, w: 80, h: 40, fill: '#3366aa', stroke: '#112233' }, { kind: 'circle', cx: 150, cy: 50, r: 20, fill: '#cc8844' }] });
  async function stored() {
    const { createSketchHandler: create } = await import('./sketch-mint.js');
    return (await create({ title: 'swatch', manifest: coloured() })).ref;
  }

  it('mints n variants into one folder, routed and rolled, the design unchanged', async () => {
    const ref = await stored();
    const before = SketchRepository.getByRef(ref).manifest;
    const out = await runExperimentSweepHandler({ ref, concept: 'faction liveries', n: 3 });
    expect(out.ok).toBe(true);
    expect(out.variants).toHaveLength(3);
    expect(out.order).toMatchObject({ by: 'user', n: 3, from: { ref, title: 'swatch' }, team: { keep: 'update_sketch' } });
    expect(Number.isInteger(out.order.roll)).toBe(true);
    for (const v of out.variants) {
      const row = SketchRepository.getByRef(v.ref);
      expect(row.folderRef ?? row.folder_ref).toBe(out.folder_ref);
      expect(v.patch.map((op) => op.path).filter((p) => !/fill|stroke/.test(p))).toEqual([]);
    }
    expect(SketchRepository.getByRef(ref).manifest).toEqual(before);
    expect(out.next).toMatch(/keep/);
  });

  it('answers patches alone with mint: false, and its roll replays the order', async () => {
    const ref = await stored();
    const a = await runExperimentSweepHandler({ ref, concept: 'darker', n: 2, mint: false, by: 'foes' });
    expect(a.folder_ref).toBeUndefined();
    expect(a.order.by).toBe('foes');
    const b = await runExperimentSweepHandler({ ref, concept: 'darker', n: 2, mint: false, roll: a.order.roll });
    expect(b.variants.map((v) => v.patch)).toEqual(a.variants.map((v) => v.patch));
  });

  it("files each order's variants under the design, and the next order looks away from them (a replay does not)", async () => {
    const ref = await stored();
    const first = await runExperimentSweepHandler({ ref, concept: 'colours', n: 2 });
    expect(first.folder_ref.startsWith(`mk-${ref}-`)).toBe(true);
    const second = await runExperimentSweepHandler({ ref, concept: 'colours', n: 2, mint: false });
    expect(second.order.pass.seen).toBe(2);
    const replay = await runExperimentSweepHandler({ ref, concept: 'colours', n: 2, mint: false, roll: first.order.roll });
    expect(replay.order.pass.seen).toBe(0);
    expect(replay.variants.map((v) => v.patch)).toEqual(first.variants.map((v) => v.patch));
  });

  it('takes a pass from kept and rejected variants', async () => {
    const ref = await stored();
    const first = await runExperimentSweepHandler({ ref, n: 3 });
    const next = await runExperimentSweepHandler({ ref, keep: [first.variants[0].ref], reject: [first.variants[1].ref], n: 2, mint: false });
    expect(next.order.pass).toMatchObject({ kept: 1, rejected: 1 });
    expect(next.order.keep).toEqual([first.variants[0].ref]);
  });

  it('reads the outlines of a made thing: each variant against the design and the pair most alike', async () => {
    const { mintSolidHandler } = await import('./mint-solid.js');
    const sofa = await mintSolidHandler({ kind: 'furniture', spec: { like: 'chesterfield' } });
    const out = await runExperimentSweepHandler({ ref: sofa.ref, concept: 'different shapes', n: 3, roll: 31 });
    expect(out.variants.length).toBeGreaterThan(1);
    expect(out.outlines).toMatchObject({ ceiling: 0.75 });
    expect(Object.keys(out.outlines.from).sort()).toEqual(out.variants.map((v) => v.id).sort());
    for (const iou of Object.values(out.outlines.from)) expect(iou).toBeGreaterThan(0);
    expect(typeof out.outlines.says).toBe('string');
    // a shape asked: picked again by the outline, from a pool drawn wider
    expect(out.outlines.steered).toBe(true);
    for (const iou of Object.values(out.outlines.from)) expect(iou).toBeLessThan(1);
  }, 180_000);

  it('refuses a mixed form and refs that do not exist', async () => {
    const ref = await stored();
    await expect(runExperimentSweepHandler({ ref, path: '/marks/0/w', values: [1, 2], concept: 'x' })).rejects.toThrow(/Pass one form/);
    await expect(runExperimentSweepHandler({ ref, keep: ['nope'] })).rejects.toThrow(/No sketch exists at ref 'nope'/);
  });
});

describe('pulsar observer experiment', () => {
  const sweep = { base: { kind: 'pulsar-view', scenario: 'oblique' }, param: 'inclination', values: [0, 35, 74, 88] };

  it('replays each chart point from a notebook reference, independent of sampling stride', async () => {
    const { getExhibitHandler } = await import('./create-exhibit.js');
    const { mintStashHandler, gatherHandler, getStashHandler } = await import('./stash-mode.js');
    const { stash_ref } = await mintStashHandler({ title: 'Observer angle' });
    const { table, chart, folder_ref } = await runExperimentSweepHandler(sweep);
    const refs = [...table.map(r => r.ref), chart.sketch_ref];
    for (const sketch_ref of refs) {
      await gatherHandler({ stash_ref, type: 'sketch', metadata: { sketch_ref, label: sketch_ref } });
    }
    const notebook = await getStashHandler({ stash_ref });
    expect(notebook.items.map(i => i.metadata.sketch_ref).sort()).toEqual([...refs].sort());
    expect(folder_ref).toBeTruthy();
    const points = [];
    for (const { value, ref, outcomes } of table) {
      const read = await getExhibitHandler({ ref, every: 90 });
      expect(read).toMatchObject({ inclination: value, tier: 'geometry', units: { alignment: 'dimensionless', phase: 'deg' } });
      const peak = read.series[0].samples[1];
      expect(peak.phase).toBe(90);
      expect(peak.alignment).toBeCloseTo(Math.cos(0.60 - value * Math.PI / 180), 12);
      expect(outcomes.peakAlignment).toBe(peak.alignment);
      expect((await getExhibitHandler({ ref, every: 7 })).peakAlignment).toBe(peak.alignment);
      points.push({ x: value, y: peak.alignment });
    }
    const saved = SketchRepository.getByRef(chart.sketch_ref).manifest;
    expect(saved.marks).toMatchObject(experimentsToChartManifest({ title: saved.title, param: 'inclination', outcome: 'peakAlignment', unitX: 'deg', unitY: 'dimensionless', points }).marks);
  });

  it('rejects unsupported outcomes and invalid angles before binding any runs', async () => {
    const research_ref = await freshBook('Pole geometry');
    for (const invalid of [{ values: [35, 89] }, { values: [35, 35] }, { values: [0, null] }, { outcome: 'flux' }, { param: 'spin' }]) {
      await expect(runExperimentSweepHandler({ ...sweep, research_ref, ...invalid })).rejects.toThrow(/pulsar/i);
    }
    expect((await getResearchHandler({ research_ref })).items).toHaveLength(0);
    await runExperimentSweepHandler({ ...sweep, research_ref });
    const { recomputeViewStats } = await import('./measure-view.js');
    const items = (await getResearchHandler({ research_ref })).items.filter(i => i.kind === 'experiment');
    expect(items).toHaveLength(4);
    const { review } = await synthesizeAbstractHandler({ research_ref, abstract: 'Observer geometry', review: true });
    expect(review).toMatchObject({ items_checked: 4, consistent: true });
    for (const { metadata } of items) expect(recomputeViewStats(metadata.recipe)).toEqual(metadata.stats);
  });
});

describe('two images of a single beacon', () => {
  const sweep = { base: { kind: 'relativistic-view', scenario: 'lens-pair' }, param: 'mass', values: [5, 11, 20] };
  it('replays separation at fixed physical radius and matches finer ray tracing', async () => {
    const { getExhibitHandler } = await import('./create-exhibit.js');
    const { lensPair } = await import('../../graph/science-worlds/relativistic/lens-pair.js');
    const { table, chart } = await runExperimentSweepHandler(sweep);
    let previous = 0;
    for (const { ref, value, outcomes } of table) {
      const result = await getExhibitHandler({ ref });
      const { model } = SketchRepository.getByRef(ref).manifest;
      expect(model.laws[0].mass).toBe(value + ' M☉');
      expect(model.laws[1].distance).toBe('900 km');
      expect(result.held).toBe(true);
      const pair = result.observed.imageSeparation;
      expect(pair.value).toBe(outcomes.imageSeparation);
      expect(pair.primary - pair.secondary).toBe(pair.value);
      expect(pair.value).toBeGreaterThan(previous);
      previous = pair.value;
      const D = 900000/result.rs;
      expect(Math.abs(pair.value - lensPair(D, 6, .008).imageSeparation)).toBeLessThan(.005);
      const ring = lensPair(D, 0);
      expect(ring.primary).toBe(-ring.secondary);
    }
    expect(SketchRepository.getByRef(chart.sketch_ref).manifest.marks.filter(m=>m.kind==='text').map(m=>m.value))
      .toEqual(expect.arrayContaining(['mass (M☉)', 'imageSeparation (deg)']));
  });
  it('rejects unsupported conditions before creating runs', async () => {
    for (const change of [{values:[5,21]}, {values:[5,5]}, {outcome:'flux'}, {param:'spin'}, {base:{...sweep.base, distance:'30 Rs'}}])
      await expect(runExperimentSweepHandler({...sweep,...change})).rejects.toThrow();
  });
});

describe('double-slit experiment', () => {
  const sweep = { base: { kind: 'quantum-view', scenario: 'double-slit' }, param: 'separation', values: [3, 6] };
  it('reproduces measured spacing and the same incident wavelength from both saved recipes', async () => {
    const { getExhibitHandler } = await import('./create-exhibit.js');
    const { table, chart } = await runExperimentSweepHandler(sweep);
    const read = [];
    for (const { ref, value, outcomes } of table) {
      const result = await getExhibitHandler({ ref });
      expect(result.held).toBe(true);
      expect(result.observed.fringes.spacing).toBe(outcomes.fringeSpacing);
      expect(result.observed.fringes['λ/d']).toBeCloseTo(result.wavelength * 1e9 / value, 4);
      expect(result.series.find(s=>s.name==='detections').count).toBe(2000);
      read.push(result);
    }
    expect(read[0].wavelength).toBe(read[1].wavelength);
    expect(read[0].observed.fringes.spacing / read[1].observed.fringes.spacing).toBeCloseTo(2, 1);
    expect(SketchRepository.getByRef(chart.sketch_ref).manifest.marks.map(m=>m.value)).toContain('fringeSpacing (Δ sin θ)');
  }, 90000);
  it('rejects geometry changes, wrong outcomes and unsupported separations before minting', async () => {
    for (const bad of [{ values:[3,7] }, { values:[4,4] }, { outcome:'flux' }, { base:{...sweep.base, energy:3} }])
      await expect(runExperimentSweepHandler({...sweep,...bad})).rejects.toThrow();
  });
});

describe('experiment designer', () => {
  const design = {lab:'projectile',values:[30,45,60],baseline:60,prediction:'The two outer angles will tie.'};
  it('lists instruments and previews fixed conditions without writing runs', async () => {
    const out = await runExperimentSweepHandler({design:{}});
    expect(out.plan.catalog.map(p=>p.lab)).toEqual(['pulsar','lensing','interference','projectile']);
    const preview = await runExperimentSweepHandler({design:{...design,preview:true}});
    expect(preview.plan).toMatchObject({base:{v0:18,g:9.8},outcome:'range',baseline:60});
    expect(preview.stash_ref).toBeUndefined();
  });
  it('rejects silently clamped angles, extra controls, mixed modes and missing baselines', async () => {
    for(const changes of [{values:[0,90]}, {g:1.6}, {values:[30,30]}, {baseline:70}, {lab:'constructor'}])
      await expect(runExperimentSweepHandler({design:{...design,...changes}})).rejects.toThrow();
    await expect(runExperimentSweepHandler({design,ref:'sk_example'})).rejects.toThrow(/alone/);
  });
  it('replays ranges against the analytic answer and saves the notebook through cook', async () => {
    const out = await runExperimentSweepHandler({design});
    expect(out.verified).toBe(true);
    expect(out.cook_ref).toBeTruthy();
    expect(out.archive).toBeUndefined();
    expect(out.rows[0].delta).toBe(0);
    expect(out.rows[1].delta).toBeGreaterThan(0);
    for(const row of out.rows) expect(row.measured).toBeCloseTo(18**2*Math.sin(2*row.value*Math.PI/180)/9.8,5);
    const {getStashHandler} = await import('./stash-mode.js');
    const book = await getStashHandler({stash_ref:out.stash_ref});
    expect(book.items.filter(i=>i.type==='sketch')).toHaveLength(4);
  });
  it('blocks publishing when a presenter changes saved evidence', async () => {
    const {buildNotebook} = await import('./experiment-notebook.js');
    await expect(buildNotebook(design,({runs})=>{
      runs[0].result.T = -1;
      return 'Invalid';
    })).rejects.toThrow(/Stale experiment/);
  });
});

describe('Biology Studio discovery and lesson publication',()=>{
 it('exposes the same catalog through life exhibits and the experiment designer',async()=>{
  const {getExhibitHandler}=await import('./create-exhibit.js');
  const {catalog}=await runExperimentSweepHandler({design:{lab:'biology'}});
  expect((await getExhibitHandler({hall:'life',detail:true})).biology).toEqual(catalog);
  expect(catalog.studies).toHaveLength(10);
  for(const {route,steps} of catalog.routes){
   const out=await runExperimentSweepHandler({design:{lab:'biology',route,preview:true}});
   expect(out.call.design.steps).toEqual(steps);
   expect(out.stash_ref).toBeUndefined();
   expect(out.plan.stops.every(s=>s.prompt&&s.limit&&s.type)).toBe(true);
  }
 });
 it('rejects ambiguous or unconnected designs before publishing',async()=>{
  for(const input of [{route:'unknown'},{route:'oxygen',steps:['plant','energy']},{route:'oxygen',preview:'no'},
   {route:'oxygen',minutes:9},{question:'Disconnected',steps:['plant','mirror'],minutes:15},{route:'oxygen',output:'here'},{route:'oxygen',lesson:{band:'oops'}}])
   await expect(runExperimentSweepHandler({design:{lab:'biology',...input}})).rejects.toThrow();
 });
 it('publishes a replayable lesson with a separate teacher key and printable learner copy',async()=>{
  const fs=await import('node:fs/promises'),{join}=await import('node:path'),{tmpdir}=await import('node:os');
  const prev=process.env.MOJULO_OUTCOMES_DIR,dir=await fs.mkdtemp(join(tmpdir(),'biology-publish-'));
  process.env.MOJULO_OUTCOMES_DIR=dir;
  try{
   const preview=await runExperimentSweepHandler({design:{lab:'biology',question:'CO₂ </script> & leaves?',steps:['plant','leaf'],lesson:{className:'Botany',minutes:18,objective:'Compare two apertures.'},preview:true}});
   const out=await runExperimentSweepHandler(preview.call);
   const read=name=>fs.readFile(join(out.outcome_dir,name),'utf8');
   const student=await read('student.html'),handout=await read('handout.html');
   expect(JSON.parse(await read('recipe.json'))).toEqual(preview.call);
   expect((await read('index.html'))).toContain('half and full aperture');
   expect(handout).toContain('Compare two apertures.');
   expect(handout).toContain('Botany');
   expect(handout).not.toContain('half and full aperture');
   expect(handout).not.toContain('href="index.html"');
   expect(student).not.toContain('CO₂ </script>');
   const data=page=>JSON.parse(page.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
   expect(Object.keys(data(student).assets)).toEqual(['plant','leaf']);
   expect(data(await read('studio.html')).studio).toBe(true);
   expect(JSON.parse(await read('manifest.json')).files).toEqual(expect.arrayContaining(Object.values(out.files)));
  }finally{
   if(prev===undefined)delete process.env.MOJULO_OUTCOMES_DIR;else process.env.MOJULO_OUTCOMES_DIR=prev;
   await fs.rm(dir,{recursive:true,force:true});
  }
 },120000);
});
