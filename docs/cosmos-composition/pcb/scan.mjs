// Run from the root of a clean, trusted Mojulo checkout. Never import MCP handlers.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const parser = require(process.env.PCB_BABEL || 'prettier/plugins/babel').parsers.babel;
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 32e6 }).trimEnd();
if (git('status', '--porcelain', '-uno')) throw Error('Tracked files must match HEAD');
const rev = git('rev-parse', 'HEAD'),
  files = git('ls-files', '-z').split('\0').filter(Boolean).sort();
const id = new Map(files.map((p, i) => [p, i])),
  edges = [],
  gaps = [],
  tiers = {},
  declarations = [],
  cards = [],
  external = {},
  seen = new Set();
const read = (p) => fs.readFileSync(p, 'utf8');
const modules = files.filter((p) => /\.[cm]?jsx?$/.test(p));
const line = (s, i) => s.slice(0, i).split('\n').length;
function edge(a, b, k, l, v = '') {
  if (!id.has(b) || !id.has(a)) {
    gaps.push([a, k, l, b]);
    return;
  }
  const x = [id.get(a), id.get(b), k, l, v],
    key = JSON.stringify(x);
  if (!seen.has(key)) {
    seen.add(key);
    edges.push(x);
  }
}
function dep(p, src, k, l) {
  if (!src) {
    gaps.push([p, 'computed ' + k, l]);
    return;
  }
  if (!/^(\.|@\/)/.test(src)) {
    external[src] = (external[src] || 0) + 1;
    return;
  }
  const base = src.startsWith('@/') ? 'control/' + src.slice(2) : path.posix.join(path.posix.dirname(p), src);
  const target = ['', '.js', '.jsx', '.mjs', '.cjs', '.json', '/index.js', '/index.jsx', '/index.mjs']
    .map((x) => base + x)
    .find((x) => id.has(x));
  edge(p, target || base, k, l, src);
}
function visit(x, p) {
  if (!x || typeof x !== 'object') return;
  const l = x.loc?.start.line;
  if (x.type === 'ImportDeclaration') dep(p, x.source.value, 'import', l);
  if (x.type?.startsWith('Export') && x.source) dep(p, x.source.value, 're-export', l);
  if (x.type === 'ImportExpression') dep(p, x.source.value, 'dynamic', l);
  if (x.type === 'CallExpression') {
    const name = x.callee.name;
    if (x.callee.type === 'Import' || name === 'require')
      dep(p, x.arguments[0]?.value, name === 'require' ? 'require' : 'dynamic', l);
    if (name === 'registerTool' && p.startsWith('control/lib/mcp/') && !p.includes('.test.')) {
      let o = x.arguments[0];
      while (o?.type === 'CallExpression') o = o.arguments[0];
      const v = o?.properties?.find((y) => y.key?.name === 'name')?.value;
      if (v?.type === 'StringLiteral') declarations.push([v.value, p, v.loc.start.line]);
      else gaps.push([p, 'computed registration', l]);
    }
  }
  if (
    x.type === 'ObjectProperty' &&
    x.key?.name === 'lowers' &&
    p.includes('/cosmos/facets/') &&
    x.value.type === 'StringLiteral'
  )
    edge(p, 'control/' + x.value.value, 'lowers', l, x.value.value);
  if (x.type === 'VariableDeclarator' && x.id?.name === 'TOOL_TIERS' && p.endsWith('/tool-tiers.js'))
    for (const t of x.init.arguments[0].properties) tiers[t.key.name || t.key.value] = t.value.value;
  for (const key of Object.keys(x)) {
    if (
      [
        'loc',
        'extra',
        'tokens',
        'comments',
        'leadingComments',
        'trailingComments',
        'innerComments',
        'errors',
      ].includes(key)
    )
      continue;
    const y = x[key];
    if (Array.isArray(y)) {
      for (const z of y) if (z?.type) visit(z, p);
    } else if (y?.type) visit(y, p);
  }
}
for (const p of modules) {
  const s = read(p);
  let ast;
  try {
    ast = parser.parse(s, {}).program;
  } catch (e) {
    gaps.push([p, 'parse', 0, e.message.slice(0, 100)]);
    continue;
  }
  visit(ast, p);
}
const tools = new Map();
for (const [name, p, l] of declarations) {
  if (!tools.has(name)) tools.set(name, []);
  tools.get(name).push([p, l]);
}
for (const p of files.filter((p) => /^control\/lib\/mcp\/(routing-cards|catalysts)\/.*\.md$/.test(p))) {
  const s = read(p),
    route = p.includes('/routing-cards/');
  let m;
  try {
    m = JSON.parse(s.split(/^---\s*$/m)[1]);
  } catch {
    gaps.push([p, 'metadata', 1]);
    continue;
  }
  cards.push([id.get(p), m.id, m.name, m.entry || '']);
  const targets = route
    ? [m.entry]
    : [...new Set(s.match(/\b[a-z][a-z0-9_]+\b/g) || [])].filter((n) => n.includes('_') && tools.has(n));
  for (const n of targets) {
    const loc = line(s, route ? s.indexOf('"entry"') : s.search(new RegExp('\\b' + n + '\\b')));
    if (!tools.has(n)) gaps.push([p, 'unmatched entry', loc, n]);
    for (const [q, t] of tools.get(n) || []) edge(p, q, route ? 'entry' : 'mentions', loc, n + ' L' + t);
  }
}
const load = (s) => import(pathToFileURL(path.resolve('control/scripts/' + s + '.mjs')));
const { TEXT_READERS } = await load('test-changed'),
  decl = read('control/scripts/test-changed.mjs');
for (const { by, reads, why } of TEXT_READERS)
  for (const f of files)
    if (f.startsWith('control/') && reads.test(f.slice(8)))
      for (const q of by) edge('control/' + q, f, 'reads', line(decl, decl.indexOf(String(reads))), String(reads));
const { importGraph } = await load('test-graph');
const old = importGraph(),
  ref = new Set(),
  ours = new Set();
for (const [f, ds] of old.deps) for (const d of ds) ref.add(f + '>' + d);
for (const [i, j, k] of edges)
  if (
    ['import', 'dynamic', 're-export', 'require'].includes(k) &&
    old.files.has(files[i].slice(8)) &&
    old.files.has(files[j].slice(8))
  )
    ours.add(files[i].slice(8) + '>' + files[j].slice(8));
const compare = {
  shared: [...ref].filter((x) => ours.has(x)).length,
  selectorOnly: [...ref].filter((x) => !ours.has(x)).sort(),
  parserOnly: [...ours].filter((x) => !ref.has(x)).sort(),
};
const graph = { rev, files, edges, modules: modules.length, tiers, declarations, cards, external, gaps, compare };
fs.writeFileSync(process.argv[2] || 'pcb.json', JSON.stringify(graph));
console.log(
  files.length,
  modules.length,
  declarations.length,
  Object.keys(tiers).length,
  cards.length,
  edges.length,
);
for (const a of [edges, gaps])
  console.log(
    Object.fromEntries(
      Object.entries(Object.groupBy(a, (x) => x[a === edges ? 2 : 1])).map(([k, v]) => [k, v.length]),
    ),
  );
console.log(compare.shared, compare.selectorOnly.length, compare.parserOnly.length);
