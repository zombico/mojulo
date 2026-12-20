import fs from 'node:fs';
import assert from 'node:assert/strict';
const [src = 'observed.json', dst = 'Mojulo-PCB.html'] = process.argv.slice(2);
const graph = JSON.parse(fs.readFileSync(src));
assert(graph.runs?.length && /^[a-f0-9]{40}$/.test(graph.rev));
for (const [a, b, k, l] of graph.edges) assert(graph.files[a] && graph.files[b] && k && l > 0);
const tpl = fs.readFileSync(new URL('./board.html', import.meta.url), 'utf8');
fs.writeFileSync(
  dst,
  tpl.replace('__GRAPH__', () => JSON.stringify(graph).replaceAll('<', '\\u003c')),
);
