import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { loadManifold } from '../lib/graph/scene/manifold-union.js';
import { compileMould } from '../lib/graph/tooling/mould-plan.js';
import { partsIndex } from '../lib/graph/tooling/parts.js';
import { readMaster, toolingStl } from '../lib/graph/tooling/mould-io.js';

const help = 'Usage: mojulo script mould PLAN.json NEW_OUTPUT_DIR\nVersion 1, mm, single-body STL masters. See lib/graph/tooling/README.md. Simulation only. Independent validation required.';
const args = process.argv.slice(2);
if (args.includes('--help')) { console.log(help); process.exit(0); }
if (args.length !== 2) { console.error(help); process.exit(2); }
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
  const {tool,report} = compileMould(wasm.Manifold,design,bodies);
  const outputs = ['lower','upper','master','casting'].map(name=>[name+'.stl',toolingStl(tool[name])]);
  const record = {...report,plan_sha256:hash(bytes),revisions,outputs:outputs.map(([name,data])=>({name,sha256:hash(data)}))};
  mkdirSync(out);
  for(const [name,data] of outputs) writeFileSync(resolve(out,name),data);
  writeFileSync(resolve(out,'report.json'),JSON.stringify(record,null,2)+'\n');
  writeFileSync(resolve(out,'READ-FIRST.txt'),[report.notice,report.status,'Review the sampled release checks in report.json. The pre-trim model assumes flush stems. Draft, filling, shrinkage and ejection forces are unverified.'].join('\n'));
  console.log(JSON.stringify({out,status:report.status,bom,notice:report.notice}));
} catch (error) {
  console.error('mould: '+error.message);
  process.exitCode = 1;
}
