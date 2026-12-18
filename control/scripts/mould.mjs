import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { loadManifold } from '../lib/graph/scene/manifold-union.js';
import { compileMould, compilePowderDie } from '../lib/graph/tooling/mould-plan.js';
import { partsIndex } from '../lib/graph/tooling/parts.js';
import { readMaster, toolingStl } from '../lib/graph/tooling/mould-io.js';

const help = 'Usage: mojulo script mould PLAN.json NEW_OUTPUT_DIR [--layout mould|powder]\nVersion 1, mm, single-body STL masters. The mould layout makes two casting plates. The powder layout makes a compaction die, punches and core rods. With both in a plan, the mould layout is built unless --layout names the other. See lib/graph/tooling/README.md. Simulation only. Independent validation required.';
const args = process.argv.slice(2);
if (args.includes('--help')) { console.log(help); process.exit(0); }
const flag = args.indexOf('--layout');
const layout = flag < 0 ? undefined : args.splice(flag, 2)[1];
if (args.length !== 2 || (flag >= 0 && !['mould','powder'].includes(layout))) { console.error(help); process.exit(2); }
const cwd = process.env.MOJULO_INVOKE_CWD || process.cwd();
const [file, out] = args.map(p => resolve(cwd, p));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
try {
  const bytes = readFileSync(file);
  const design = JSON.parse(bytes.toString('utf8'));
  const { bom, definitions } = partsIndex(design);
  const wasm = await loadManifold();
  if (!wasm) throw Error('Install manifold-3d to build mould geometry');
  const bodies = new Map(), revisions = [];
  for (const {part} of bom) {
    const { source, sha256 } = definitions.get(part);
    if (typeof source !== 'string' || !/\.stl$/i.test(source)) throw Error('Expected STL source for '+part);
    const data = readFileSync(resolve(dirname(file),source));
    const digest = hash(data);
    if (sha256 !== undefined && sha256 !== digest) throw Error('Master revision mismatch for '+part);
    bodies.set(part,readMaster(wasm,data));
    revisions.push({part,source,sha256:digest,pinned:sha256!==undefined});
  }
  const powder = (layout ?? (design.layouts?.mould || !design.layouts?.powder ? 'mould' : 'powder')) === 'powder';
  const {tool,report} = (powder ? compilePowderDie : compileMould)(wasm.Manifold,design,bodies);
  const solids = powder
    ? [['die',tool.die],['compact',tool.compact],...[...tool.punches,...tool.cores].map(({file,body})=>[file,body])]
    : ['lower','upper','master','casting'].map(name=>[name,tool[name]]);
  const outputs = solids.map(([name,body])=>[name+'.stl',toolingStl(body)]);
  const guidance = powder
    ? ['The punches and core rods are drawn at the press position around compact.stl, the green compact at die size. Review the findings and the sampled punch lifts in report.json. Density, press capacity, tool strength, lubrication, ejection force and sintering are unverified.',...report.audit.findings]
    : ['Review the sampled release checks in report.json. The pre-trim model assumes flush stems. Draft, filling, shrinkage and ejection forces are unverified.'];
  const record = {...report,plan_sha256:hash(bytes),revisions,outputs:outputs.map(([name,data])=>({name,sha256:hash(data)}))};
  mkdirSync(out);
  for(const [name,data] of outputs) writeFileSync(resolve(out,name),data);
  writeFileSync(resolve(out,'report.json'),JSON.stringify(record,null,2)+'\n');
  writeFileSync(resolve(out,'READ-FIRST.txt'),[report.notice,report.status,...guidance].join('\n'));
  console.log(JSON.stringify({out,status:report.status,bom,notice:report.notice}));
} catch (error) {
  console.error('mould: '+error.message);
  process.exitCode = 1;
}
