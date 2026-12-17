/**
 * measure_solid — read a number back off a solid (cad-aid.plan.md C1, actioned by
 * continuous-guardrails.plan.md G2).
 *
 * Until now the agent could BUILD a thing but could not ask "how big is it, is it sealed,
 * what would it print at" before export_model — and export_model's answer arrived beside a
 * file. This tool is the same measuring probe, the same closure audit, the same scale
 * precedence, and (when manifold-3d resolves) the same Manifold volume, returned as numbers
 * with no file. The seams are SHARED with export_model (resolvePrintScale, auditStlClosure,
 * printAdvisories) so the two can never disagree: what measure says the print will be IS
 * what export ships.
 *
 * Posture: read-only, advisory. Nothing here refuses a shape; it reports one.
 */

import { ASKS, solidNext } from '@/lib/mcp/tools/solid-next';
import { registerTool } from '@/lib/mcp/server';
import { SketchRepository } from '@/lib/db/repositories/sketches';
import { resolveWorldScene } from '@/lib/graph/worlds/world-scene';
import { planWorkbench } from '@/lib/graph/worlds/workbench';
import { compileLayered } from '@/lib/graph/polygonizer/station-loft';
import { layeredStats } from '@/lib/graph/polygonizer/station-loft-faces';
import { layeredExposure } from '@/lib/graph/polygonizer/station-loft-exposure';
import { layeredLegibility } from '@/lib/graph/polygonizer/station-loft-legibility';
import { layeredClearance } from '@/lib/graph/polygonizer/station-loft-clearance';
import { strokesReadout } from '@/lib/mcp/tools/layered-strokes';
import { facesToStl } from '@/lib/graph/scene/scene-stl';
import { preparePrint } from '@/lib/graph/scene/prepare-print';
import { declaredUnits } from '@/lib/graph/scene/world-units';
import { printAdvisories, printsWhole, resolvePrinter } from '@/lib/graph/scene/print-advisory';
import { printSoup, measurePrintability, measureLine } from '@/lib/graph/scene/print-measure';
import { printProfileFor, auditStlClosure, resolvePrintScale } from '@/lib/mcp/tools/sketch-model-export';
import { measureScadMotion } from '@/lib/graph/scad/scad-render';
import { strengthReading } from '@/lib/graph/strength/index';
import { readingKey, lastReading, keepReading } from '@/lib/mcp/print-readings';

const r1 = (v) => Math.round(v * 10) / 10;
const r3 = (v) => Math.round(v * 1000) / 1000;

export async function measureSolidHandler(input, ctx = {}) {
  if (!input || typeof input !== 'object') throw new Error('measure_solid requires { ref }');
  const { ref, scale: scaleInput = null, target_mm: targetMm = null, printer: printerInput = null, union = false, volume: volumeInput, exposure: exposureInput = true, motion: motionArg, strength: strengthInput = null, full = false } = input;
  if (!ref || typeof ref !== 'string') throw new Error('`ref` is required (string)');
  if (scaleInput != null && (!Number.isFinite(scaleInput) || scaleInput <= 0)) throw new Error('`scale` must be a positive number if provided');
  if (targetMm != null && (!Number.isFinite(targetMm) || targetMm <= 0)) throw new Error('`target_mm` must be a positive number if provided');
  if (typeof union !== 'boolean') throw new Error('`union` must be a boolean if provided');
  if (volumeInput !== undefined && volumeInput !== true && volumeInput !== false) throw new Error('`volume` must be a boolean if provided');
  if (motionArg !== undefined && motionArg !== true && motionArg !== false) throw new Error('`motion` must be a boolean if provided');
  const printer = resolvePrinter(printerInput);

  const sketch = SketchRepository.getByRef(ref);
  if (!sketch) throw new Error(`No sketch exists at ref '${ref}'`);
  if (!sketch.manifest) throw new Error(`Sketch '${ref}' has no manifest`);

  // The size of the ask (solid-next.js) sets the readings left unnamed: a look skips the volume union, an engineered
  // part with a mechanism runs its motion. A reading passed in always wins; a row with no `ask` measures as before.
  const ask = ASKS.includes(sketch.manifest.ask) ? sketch.manifest.ask : null;
  const volume = volumeInput ?? ask !== 'look';
  const motionInput = motionArg ?? (ask === 'engineered' && sketch.manifest.kind === 'scad' && !!sketch.manifest.mechanism);

  // A repeat in the same session (same recipe, same params) names the reading the agent already has; `full: true`
  // measures again. Nothing is remembered without a session id (print-readings.js).
  const session = ctx?.mcpSessionId ?? null;
  const asked = readingKey(ref, sketch.manifest, { scale: scaleInput, target_mm: targetMm, printer, union, volume, exposure: exposureInput, motion: motionInput, strength: strengthInput });
  const before = full ? null : lastReading(session, asked);
  if (before) {
    return {
      ok: true, ref, same_as: { tool: before.tool, at: before.at }, size_mm: before.size_mm, scale: before.scale,
      closure: before.closure, print_advisories: before.advisories,
      note: `Unchanged since your ${before.tool} at ${before.at}: the same recipe, scale and printer, so those numbers stand (prints ${before.size_mm.join(' × ')} mm). full: true measures again.`,
    };
  }

  const { payload: source, kind } = await resolveWorldScene(sketch);
  const { payload, result } = await preparePrint(source, { union, volume });
  const probe = payload ? facesToStl(payload, { scale: 1 }) : null;
  if (!probe) {
    return {
      ok: false, eligible: false, ref, kind: kind ?? null,
      reason: 'This sketch has no printable World geometry to measure — measure_solid covers the kinds export_model covers (workbench/assembler studies, figures, carved solids, worlds). Flat diagrams and charts have no solid to measure.',
    };
  }

  const resolvedKind = kind ?? sketch.manifest.kind;
  const profile = printProfileFor(resolvedKind);
  const units = declaredUnits(sketch.manifest)?.units ?? null;
  const { scale, scaleNote } = resolvePrintScale({ payload, profile, units, scaleInput, targetMm });

  // The workbench kind carries a per-monomer readout (planWorkbench's stats.parts) — size, base,
  // top, and an `open` block per part. Other kinds have no monomer table; parts is null.
  let parts = null;
  let warnings;
  let cuts;
  let exposure, legibility, clearance, assembly, strokes;
  if (sketch.manifest.kind === 'workbench') {
    const { stats } = planWorkbench(sketch.manifest);
    parts = stats.parts;
    warnings = stats.warnings;
    cuts = stats.cuts;   // parts-booleans B2: what each cut consumed and what the grid rounded its edges to
  } else if (sketch.manifest.kind === 'layered') {
    // a layered solid measures its compiled parts (every closed part, whatever its shape)
    const m = sketch.manifest; const mesh = compileLayered(m.recipe, m.dials || {}, m.channels || {}); const stats = layeredStats(mesh, m.recipe, { units: m.units || 'm', seat: m.seat !== false });
    parts = stats.parts;
    warnings = stats.auditFailures.length ? stats.auditFailures.map((f) => `part not closed: ${f}`) : undefined;
    // the exposure ledger (station-loft-exposure.js): how much of each pinned detail a viewer sees from the named
    // azimuths; a buried detail is named here (advisory), and every pinned part carries its best view + flag
    if (exposureInput) {
      const e = layeredExposure(mesh); exposure = { views: e.views, flags: e.flags, buried: e.buried };
      for (const p of parts) { const L = e.parts[p.id]; if (L) p.exposure = { exposed: L.exposed, proud: L.proud, flag: L.flag }; }
      if (e.buried.length) warnings = [...(warnings || []), `buried detail (unseen from every view): ${e.buried.join(', ')}`];
      // legibility (station-loft-legibility.js): the character height from which each detail family reads, and which
      // only shimmer at 256 px; clearance (station-loft-clearance.js): worn parts (layer 3) against the body at every
      // dial extreme. Both advisory, both under the same switch as exposure.
      const L = layeredLegibility(mesh); legibility = { viewPx: L.viewPx, families: L.families, shimmers: L.shimmers };
      if (Object.values(m.recipe.parts).some((p) => (p.layer ?? 1) >= 3)) {
        const C = layeredClearance(m.recipe); clearance = { configs: C.configs, sinking: C.sinking, adornments: C.adornments };
        for (const id of C.sinking) { const w = C.adornments[id].worst; warnings = [...(warnings || []), `${id} sinks into ${(w.into || []).join(', ')} at ${w.dial ? `${w.dial} ${w.value}` : 'rest'} (${Math.round(w.share * 100)} % of its points)`]; }
      }
    }
    // strokes (layered-strokes.js): each drawn line re-resolved against this form; a silhouette says what the form
    // reaches now and where the residual sits; a solve that stopped on a bound is named as the grammar's edge
    strokes = strokesReadout(m, mesh);
    // closure is per part: a layered solid is closed parts that overlap where they meet, not one welded solid
    assembly = 'overlapping closed parts: every part closed, joined by overlap and pins, not one welded solid (the print union is measured below)';
  }

  // the motion leg (scad + mechanism): the cycle's numbers and a collision sweep across it, on request — the sweep
  // renders an intersection per pair, so it is not paid on every measure
  let motion;
  if (motionInput) {
    if (sketch.manifest.kind !== 'scad' || !sketch.manifest.mechanism) motion = { skipped: true, reason: 'motion measures a scad row with a `mechanism` (joints, couplings, a drive) — this row has none' };
    else {
      motion = await measureScadMotion(sketch.manifest);
      const hits = (motion.collisions?.pairs || []).filter((p) => p.clear === false);
      for (const h of hits) warnings = [...(warnings || []), `motion: '${h.a}' and '${h.b}' collide at ${h.steps_colliding} of ${h.of} steps, first at drive ${h.first_at}${motion.collisions.drive_unit}, worst ${h.worst.volume} ${units || 'units'}³ near [${(h.worst.at || []).join(', ')}]`];
      if (motion.lock) warnings = [...(warnings || []), `motion: the mechanism locks at drive ${motion.lock.drive}${motion.lock.unit}`];
      const dyn = motion.dynamics;
      const eff = dyn?.effort || motion.effort;   // with dynamics, the effort that counts inertia, gravity and friction
      if (eff?.margin && !eff.margin.ok) warnings = [...(warnings || []), `motion: the drive needs ${eff.margin.required} ${eff.unit} at its worst point (drive ${eff.at_drive}${eff.at_unit}${dyn?.startup ? ', start-up included' : ''}) and has ${eff.margin.rating}`];
      for (const f of dyn?.flags || []) if (['motor', 'wear', 'creep', 'back-driving'].includes(f.kind) && f.ok !== true) warnings = [...(warnings || []), `motion: ${f.note}`];
      const sw = dyn?.strength?.worst;
      if (sw && !sw.verdict.startsWith('meets')) warnings = [...(warnings || []), `motion: ${dyn.strength.line}`];
    }
  }

  const closure = profile === 'study'
    ? { audited: false, reason: `'${resolvedKind}' is a surface study — open shells by construction` }
    : auditStlClosure(payload);

  const vol = !volume ? { skipped: true, reason: 'volume: false' }
    : result.applied ? {
      applied: true, volume_units3: r3(result.volume),
      volume_mm3: Math.round(result.volume * scale * scale * scale * 100) / 100,
      genus: result.genus, unioned: result.unioned, components: result.components,
      non_manifold: result.non_manifold,
    } : result;

  const sizeMm = probe.bounds.size.map((v) => r1(v * scale));
  // Rung 2 (text-to-cad-seam T2): overhang / support / sampled walls over the mm soup the
  // export would write — the same numbers export_model stamps beside the file.
  const soup = printSoup(payload, { scale });
  const measure = soup ? measurePrintability({ positions: soup, printer }) : null;
  const advisories = printAdvisories({ manifest: sketch.manifest, scale, sizeMm, printer, measure });
  // the rigidity sensor: the material and the work the part has to do, read against the same mm soup. Passed in,
  // or stored on the row as `strength` (update_sketch) so the reading reproduces. Absent → no key at all.
  const strengthSpec = strengthInput ?? sketch.manifest.strength ?? null;
  const strength = strengthSpec && soup ? strengthReading(soup, strengthSpec, { scale }) : null;
  const closureLine = closure.audited
    ? (closure.closed ? 'closed' : `${closure.holes} open rim${closure.holes === 1 ? '' : 's'}, widest ≈${closure.widest}${units ? ` ${units}` : ' world units'}`)
    : `not audited (${closure.reason})`;
  // kept under the asked params and under the resolved ones a print export of the same recipe would use
  keepReading(session, [asked, readingKey(ref, sketch.manifest, { scale, printer, union: union && result.applied })], {
    tool: 'measure_solid', size_mm: sizeMm, scale, closure: closureLine, advisories: advisories.map((a) => `${a.kind} — ${a.detail}`),
  });
  return {
    ok: true,
    ref,
    kind: resolvedKind,
    print_profile: profile,
    units,
    ...(exposure ? { exposure } : {}),
    ...(legibility ? { legibility } : {}),
    ...(clearance ? { clearance } : {}),
    ...(assembly ? { assembly } : {}),
    ...(strokes ? { strokes } : {}),
    ...(motion ? { motion } : {}),
    scale,
    scale_note: scaleNote,
    bounds: { min: probe.bounds.min.map(r3), max: probe.bounds.max.map(r3), size: probe.bounds.size.map(r3) },
    size_mm: sizeMm,
    triangles: probe.triangleCount,
    parts,
    ...(cuts && cuts.length ? { cuts } : {}),
    closure,
    volume: vol,
    ...(union ? { union: result.applied
      ? { ...result, volume_mm3: Math.round(result.volume * scale * scale * scale * 100) / 100 }
      : result } : {}),
    printer,
    print_measure: measure,
    print_advisories: advisories,
    ...(warnings && warnings.length ? { warnings } : {}),
    ...(strength ? { strength } : {}),
    ...(ask ? { ask: askReadout(sketch.manifest, ask, { volume, motion: motionInput, strength: !!strength, whole: printsWhole({ advisories, sizeMm, printer }) }) } : {}),
    note: `${probe.bounds.size.map(r3).join(' × ')}${units ? ` ${units}` : ' world units'} → prints ${sizeMm.join(' × ')} mm at ×${r3(scale)} (${scaleNote}). Closure: ${closureLine}. `
      + (union ? (result.applied ? `Union geometry: ${result.components} connected surface component(s). ` : 'Using source geometry. ') : '')
      + (vol.applied ? `Volume ${vol.volume_mm3} mm³ (Manifold union of ${vol.unioned} shell${vol.unioned === 1 ? '' : 's'}, genus ${vol.genus}). ` : `Volume not measured: ${union && !result.applied ? result.reason : vol.reason}. `)
      + `${measureLine(measure)[0].toUpperCase()}${measureLine(measure).slice(1)}. `
      + (advisories.length ? `Print advisories (${advisories.length}): ${advisories.map((a) => `${a.kind} — ${a.detail}`).join('; ')}.` : 'Print advisories: none.')
      + (strength ? ` Strength (a sensor, not a guarantee): ${strength.line}` : '')
      + ` Advisory throughout — use export_model with the same scale, printer and union: ${union}.`,
  };
}

// What the ask's defaults ran, and the steps it still wants that only the recipe can add (the ladder's `add` steps).
// `prints_whole` is the size at which nothing the print advisories name falls under the floor (print-advisory.js).
function askReadout(manifest, ask, { volume, motion, strength, whole }) {
  const ran = ['size', 'closure', 'print', ...(volume ? ['volume'] : []), ...(motion ? ['motion'] : []), ...(strength ? ['strength'] : [])];
  const wants = (solidNext(manifest) || []).filter((s) => s.add);
  return { level: ask, ran, ...(wants.length ? { wants } : {}), ...(whole ? { prints_whole: whole } : {}) };
}

export function registerMeasureSolidTool() {
  registerTool({
    name: 'measure_solid',
    description:
      'Read numbers off a stored solid without exporting: bounds, printed mm size, '
      + 'per-monomer sizes, closure audit, Manifold '
      + 'volume + genus, measured overhang + sampled walls, print advisories.',
    inputSchema: {
      type: 'object',
      properties: {
        ref: { type: 'string', description: 'Solid / world sketch ref.' },
        scale: { type: 'number', description: 'World units → mm.' },
        target_mm: { type: 'number', description: 'Fit longest dimension to mm.' },
        printer: { type: 'object', description: '{ process?: fdm|sla|sls|mjf, nozzle_mm?, min_wall_mm?, bed_mm? }.' },
        union: { type: 'boolean', description: 'Measure export geometry after complete CSG union (default false). Partial union keeps all inputs.' },
        volume: { type: 'boolean', description: 'Manifold volume/genus (default true; a look row: false).' },
        full: { type: 'boolean', description: 'Re-measure a reading this session has.' },
        exposure: { type: 'boolean', description: 'layered: per-detail exposure ledger (default true).' },
        motion: { type: 'boolean', description: 'scad mechanism: cycle numbers + collision sweep. On by default for an engineered row.' },
        strength: { type: 'object', description: 'Rigidity sensor: { material, build?, checks:[{ element, … }] } → margin, confidence, weak spot. Defaults to the row\'s stored `strength`. get_solid_vocab scad.' },
      },
      required: ['ref'],
    },
    handler: measureSolidHandler,
  });
}
