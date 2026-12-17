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
const { comparisonPage } = await import('../../lib/graph/science-worlds/relativistic/sky-comparison.js');
const { lightSettings } = await import('../../lib/graph/science-worlds/relativistic/black-hole-page.js');
const { lensPair } = await import('../../lib/graph/science-worlds/relativistic/lens-pair.js');
const { buildNotebook } = await import('../../lib/mcp/tools/experiment-notebook.js');
const samples = [];
const { archive, report_md } = await buildNotebook({
  lab:'lensing', prediction:'a heavier lens spreads the two direct images farther apart. Fix the observer radius at 900 km and a distant beacon at 6° from the axis. Vary only the mass.'
}, ({plan:{question:aim}, runs}) => {
  for (const row of runs) {
    const { value:mass, recipe, result } = row;
    const { distance, pair } = lightSettings(recipe);
    assert.ok(result.held);
    assert.deepEqual(pair, result.observed.imageSeparation);
    const fine = lensPair(distance, pair.sourceDeg, .008);
    assert.ok(Math.abs(fine.imageSeparation - pair.value) < .005);
    row.fine = fine;
    samples.push({ mass, distance, pair });
  }
  return [
    '# ' + aim, '',
    'The pair widened at every sampled mass. Increasing mass fourfold approximately doubled the angular gap in this setup.',
    'The Schwarzschild radius grows with mass. Keeping the observer at a fixed multiple of that radius would preserve the angular pattern. Here its coordinate radius stays at 900 km.',
    '', '| Solar masses | First image | Second image | Angular gap | Recipe |', '|---|---|---|---|---|',
    ...samples.map(({ mass, pair: p },i) => '| '+mass+' | '+p.primary.toFixed(2)+'° | '+p.secondary.toFixed(2)+'° | '+p.value.toFixed(2)+'° | '+runs[i].ref+' |'),
    '', 'Model predictions for a static observer and a distant point source 6° off axis. One nonrotating mass, no disk. Only the first image on either side is included. Angles are signed from the lens center. The panorama is illustrative.',
    'Every stored reading was replayed. Reducing the ray integration step fivefold changed the gap by less than 0.005° at all six masses. Recipe references are local to this run.',
  ].join('\n');
});
writeFileSync(join(dir,'Notebook.json'),JSON.stringify(archive,null,2));
writeFileSync(join(dir,'Finding.md'),report_md);
const {runs} = archive;
const manifest = runs[0].recipe;
const page = comparisonPage({ manifest, title:'One source, two images' }, { ...lightSettings(manifest), runs:samples });
let exhibit = page.bytes.toString();
if (process.argv[3]) {
  const { execFileSync } = await import('node:child_process');
  const { fileURLToPath } = await import('node:url');
  const { mkdtempSync, rmSync } = await import('node:fs');
  const tmp = mkdtempSync(join(dir, 'art-'));
  try {
    writeFileSync(join(tmp, 'base.html'), exhibit);
    execFileSync(process.execPath, [fileURLToPath(new URL('./pack-sky.mjs', import.meta.url)), join(tmp, 'base.html'), process.argv[3], join(tmp, 'packed.html')]);
    exhibit = readFileSync(join(tmp, 'packed.html'), 'utf8');
  } finally { rmSync(tmp, { recursive: true }); }
}
const template = readFileSync(new URL('./lensing-notebook.html', import.meta.url), 'utf8');
writeFileSync(join(dir,'Lensing-Notebook.html'),template
  .replace('{{SAMPLES}}', JSON.stringify(samples))
  .replace('{{EXHIBIT}}', Buffer.from(exhibit).toString('base64')));
writeFileSync(join(dir,'Lensing-Exhibit.html'),exhibit);
console.log(report_md);
