// Run from control with an output directory. All references belong to this isolated notebook.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { registerMojuloLoader } from '../register-loader.mjs';

const dir = process.argv[2];
if (!dir) throw Error('Supply a notebook output directory');
mkdirSync(dir, { recursive: true });
process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';
await registerMojuloLoader();
const { solveQuantum } = await import('../../lib/graph/science-worlds/quantum/solve.js');
const { SHEET_RES, fringeSpacing } = await import('../../lib/graph/science-worlds/quantum/plane.js');
const { buildNotebook } = await import('../../lib/mcp/tools/experiment-notebook.js');
const samples = [];
const { archive, report_md } = await buildNotebook({
  lab:'interference', prediction:'doubling center separation approximately halves the gap in sin θ. Keep the same 2 eV electron packet, two 1 nm openings and seed 17.'
}, ({plan:{question:aim}, runs}) => {
  for (const { value:d, recipe, result } of runs) {
    const { spacing, 'λ/d': ideal } = result.observed.fringes;
    const spectrum = result.series.find(s=>s.name==='far field').samples;
    const shots = result.series.find(s=>s.name==='detections').samples.map(s=>s.theta);
    const { run, model } = solveQuantum({ model: recipe.model });
    const measured = fringeSpacing(spectrum.map(s=>s.theta), spectrum.map(s=>s.density), .7 * run.lambda / model.wall.width);
    assert.ok(Math.abs(measured - spacing) < .00005);
    assert.deepEqual(Array.from(run.shots), shots);
    const peak = Math.max(...run.frames.map(frame=>Math.max(...frame)));
    const sheet = Buffer.concat(run.frames.map(frame=>Buffer.from(Array.from(frame, p=>Math.round(255*Math.sqrt(p/peak))))));
    samples.push({d, spacing, ideal, shots, spectrum, size:SHEET_RES, frames:run.frames.length, sheet:sheet.toString('base64')});
    console.log(d, spacing, ideal);
  }
  const ratio = samples[4].spacing/samples[0].spacing;
  return [
    '# '+aim, '',
    'At 6 nm the mean gap is '+(100*ratio).toFixed(1)+'% of its value at 3 nm. Gaps are measured in sin θ in the central band.',
    'The 2 eV electron packet has a central wavelength of '+(runs[0].result.wavelength*1e9).toFixed(4)+' nm. Each aperture is 1 nm wide. The grid is 128 × 128 over 24 nm, with 13 fs of evolution.',
    '', '| Slit centers (nm) | Simulated spacing | Ideal λ/d | Recipe |', '|---|---|---|---|',
    ...samples.map(({d,spacing,ideal},i)=>'| '+d+' | '+spacing+' | '+ideal+' | '+runs[i].ref+' |'),
    '', 'The ideal estimate neglects the finite apertures and packet. The solver checks spacing against a thin screen with the grid apertures. The model values come from the far-field probability curve. The 2,000 seeded detection angles per run illustrate sampling.',
    'Every recipe was replayed and spacing was checked against the stored curve. References are local to this run.',
  ].join('\n');
});
writeFileSync(join(dir,'Notebook.json'),JSON.stringify(archive,null,2));
writeFileSync(join(dir,'Finding.md'),report_md);
writeFileSync(join(dir,'Interference.csv'),['slit_centers_nm,delta_sin_theta,ideal_lambda_over_d',...samples.map(s=>[s.d,s.spacing,s.ideal].join(','))].join('\n'));
const { publish } = await import('./interference-pages.mjs');
publish(samples,dir);
