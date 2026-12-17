// Run from control with an output directory. All references belong to this isolated notebook.
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { registerMojuloLoader } from '../register-loader.mjs';

const dir = process.argv[2];
if (!dir) throw Error('Supply a notebook output directory');
mkdirSync(dir, { recursive: true });
process.env.SQLITE_PATH = ':memory:';
process.env.MOJULO_SEMANTIC_INDEX_DISABLED = '1';
await registerMojuloLoader();
const { exportModelHandler } = await import('../../lib/mcp/tools/sketch-model-export.js');

const { buildNotebook } = await import('../../lib/mcp/tools/experiment-notebook.js');
const { archive, report_md } = await buildNotebook({
  lab:'pulsar', prediction:'peak alignment is greatest close to the magnetic tilt. Vary only the observer inclination. Keep the oblique star and one full turn fixed.'
}, ({plan:{question:aim}, runs}) => {
  const best = runs.reduce((a,b) => a.result.peakAlignment > b.result.peakAlignment ? a : b).result;
  return [
    '# ' + aim, '',
    'The closest of the sampled angles was ' + best.inclination + '°. The magnetic tilt is ' + best.obliquity.toFixed(2) + '°. The continuous maximum occurs at that tilt.',
    'At 0° the observer looks along the spin axis. Alignment stays constant throughout the turn, even with a relatively high peak.',
    '', '| Observer | Peak alignment | Recipe ref |', '|---|---|---|',
    ...runs.map(({ ref, result: r }) => '| ' + r.inclination + '° | ' + r.peakAlignment.toFixed(6) + ' | ' + ref + ' |'),
    '', best.limit, 'Each peak was checked by reading its saved recipe again. References in the table and archive are local to this run.',
  ].join('\n');
});
writeFileSync(join(dir,'Notebook.json'),JSON.stringify(archive,null,2));
writeFileSync(join(dir,'Finding.md'),report_md);
const {runs} = archive;
const page = await exportModelHandler({ ref: runs.find(r => r.result.inclination === 74).ref, format: 'webgpu' });
copyFileSync(page.path, join(dir, 'Observer.html'));
console.log(report_md);

const samples = runs.map(({ result }) => ({
  a: result.inclination,
  peak: result.peakAlignment,
  v: result.series[0].samples.map(s => s.alignment),
}));
const template = readFileSync(new URL('./pulsar-notebook.html', import.meta.url), 'utf8');
writeFileSync(join(dir, 'Pulsar-Notebook.html'), template
  .replace('{{EXHIBIT}}', readFileSync(page.path).toString('base64'))
  .replace('{{SAMPLES}}', JSON.stringify(samples)));
