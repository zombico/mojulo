// From control, run science-register.mjs first, then
// node scripts/webgpu-geocube/science-map.mjs /tmp/Science-Register.json /tmp/out
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { registerMojuloLoader } from '../register-loader.mjs';
import { capabilities } from '../../lib/graph/exhibit/rails/capabilities.js';
import { coverage, questions, resolveExperiment } from '../../lib/graph/exhibit/rails/routes.js';
const [input,out] = process.argv.slice(2);
if (!input || !out) throw Error('Supply a register JSON path and output directory');
await registerMojuloLoader();
const {bobProbe,skyProbe} = await import('../../lib/graph/exhibit/rails/probes.js');
const register = JSON.parse(readFileSync(input,'utf8'));
const cards = coverage(register.cards);
const keys = new Set(cards.flatMap(row=>row.capabilityIds));
const available = capabilities.filter(c=>keys.has(c.id));
const direct = available.flatMap(r=>r.outputs.map(p=>({change:r.change.quantity,observe:p.quantity,unit:p.unit})));
const routes = [...questions,...direct].filter((q,i,list)=>list.findIndex(p=>
  p.change===q.change && p.observe===q.observe && p.unit===q.unit)===i)
  .map(question=>({question,...resolveExperiment(question,available)}));
for (const route of routes) {
  if (route.recipe) route.create=JSON.parse(readFileSync(new URL('../../'+route.recipe,import.meta.url),'utf8'));
}
const probes = {};
if(keys.has('null-rays')) probes.sky = {
  setup:'Disk off. Observer at [30,0,0] in Schwarzschild radii. Initial direction and outgoing direction use the same Cartesian axes. Separation is the principal angle, not a winding count.',
  source:'lib/graph/science-worlds/relativistic/geodesic.js#traceRay',
  samples:[0,3,5,6,7,8,9,10,12,15,20,25].map(skyProbe)
};
if(keys.has('rod-period')) probes.bob = {
  setup:'Fixed pivot, gravity and initial position. Read the x-axis period over six seconds.',
  source:'lib/graph/science-worlds/classical/solve.js#solveClassical',
  samples:[1,4].map(bobProbe)
};
const report = {
  version:1, humanReview:'pending', notes:register.notes, folded:register.folded,
  counts:{cards:cards.length,traced:cards.filter(r=>r.review==='source-traced').length,
    exported:cards.filter(r=>r.status==='webgpu-exported').length},
  cards, capabilities:available, routes, probes
};
const data = JSON.stringify(report,null,2);
const template = readFileSync(new URL('science-map.html',import.meta.url),'utf8');
mkdirSync(out,{recursive:true});
writeFileSync(join(out,'Science-Map.json'),data+'\n');
writeFileSync(join(out,'Science-Map.html'),template.replace('/*REPORT*/',()=>data.replaceAll('<','\\u003c')));
console.log(report.counts);
