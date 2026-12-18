// A surface sampling study, with the same wolf and sample set in both rooms.
import { deserialize } from 'node:v8';
import { readFileSync, writeFileSync } from 'node:fs';
import { newellNormal, hexToRgb } from '../../lib/graph/polygonizer/vexar.js';
const root = process.argv[2];
const { faces } = deserialize(readFileSync(root + '/pigment.data'));
const samples = new Map();
const yUp = ([x, y, z]) => [-x, z - 0.5, y];
for (const f of faces) {
  if (f.studio || !f.fill) continue;
  const rgb = hexToRgb(f.fill),
    [nx, ny, nz] = f.outNormal ?? newellNormal(f.corners);
  const [a, ...rest] = f.corners.map(yUp);
  for (let j = 1; j < rest.length; j++) {
    const b = rest[j - 1],
      c = rest[j];
    const d = (u, v) => Math.hypot(...u.map((x, k) => x - v[k]));
    const steps = Math.ceil(Math.max(d(a, b), d(a, c), d(b, c)) / 0.011);
    for (let u = 0; u <= steps; u++)
      for (let v = 0; v <= steps - u; v++) {
        const p = a.map((x, k) => x + ((b[k] - x) * u + (c[k] - x) * v) / steps);
        const id = p.map((x) => Math.round(x / 0.008)).join();
        if (samples.has(id)) continue;
        const row = Buffer.alloc(16);
        p.forEach((x, i) => row.writeInt16LE(Math.round(x * 32000), 2 * i));
        row.set(rgb, 6);
        row[9] = 88;
        row[10] = 3;
        row[11] = Math.round((rgb[0] + rgb[1] + rgb[2]) / 3);
        row.set(
          [-nx, nz, ny].map((x) => Math.round(x * 127)),
          12,
        );
        samples.set(id, row);
      }
  }
}
console.log(samples.size, 'samples');
writeFileSync(
  root + '/sand.html',
  `<style>*{margin:0}</style><canvas width="960" height="600"></canvas><script>window.grains='${Buffer.concat([...samples.values()]).toString('base64')}';</script><script>${readFileSync(root + '/sand.js', 'utf8').replaceAll('</script', '<\\/script')}</script>`,
);
