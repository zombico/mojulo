// Local, read-only guidance. Rebuild once per process from the shipped Markdown.
// Keep caller-specific data and permission checks out of the shared index.
import Database from 'better-sqlite3';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { moduleDir } from '../../module-dir.js';
import { currentSpaceId } from '../../roles/scope.js';

const words = text => [...new Set((text.toLowerCase().match(/[a-z][a-z0-9]*/g) ?? [])
  .flatMap(w => /[^s]s$/.test(w) ? [w,w.slice(0,-1)] : [w]))];
const groups = ['subject','goal','keep','check'];
const marker = /\b(?:work_|(?:saved|retained|existing|revision|local|reopen|resume|work|edition|reference|checkpoint|continue|previous|stored)\b)/i;
let lookup;

export function parseRelation(id, text) {
  const block = text.match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
  if (!block) throw Error('Missing relationship metadata in '+id);
  const row = JSON.parse(block[1]);
  const body = block[2].trim();
  const validName = n => typeof n === 'string' && /^[a-z][a-z0-9_]*$/.test(n);
  if (!row || !validName(id) || !validName(row.owner) || row.field !== 'work' ||
      !body || body.length > 360 ||
      Object.keys(row).some(key => ![...groups,'owner','field','weak'].includes(key)) ||
      groups.some(k => !Array.isArray(row[k]) || !row[k].length || row[k].length > 32 ||
        new Set(row[k]).size !== row[k].length ||
        row[k].some(s => typeof s !== 'string' || !s.trim() || s.length > 48 ||
          (['subject','goal'].includes(k) && !/^[a-z][a-z0-9]*$/.test(s)))))
    throw Error('Invalid relationship guide '+id);
  if (row.weak !== undefined && (!Array.isArray(row.weak) ||
      row.weak.some(w => !row.subject.includes(w) && !row.goal.includes(w))))
    throw Error('Unknown weak term in '+id);
  return { ...row, id, body };
}

export function shippedRelations() {
  const dir = moduleDir(import.meta.url,'lib/mcp/relationships');
  return readdirSync(dir).filter(f=>f.endsWith('.md')).sort()
    .map(f => parseRelation(f.slice(0,-3),readFileSync(join(dir,f),'utf8')));
}

export function relationIndex(rows) {
  const db = new Database(':memory:');
  db.exec('CREATE TABLE terms (word TEXT, role TEXT, id TEXT, specific INTEGER, PRIMARY KEY(word,role,id)) WITHOUT ROWID');
  const add = db.prepare('INSERT INTO terms VALUES (?,?,?,?)');
  const byId = new Map();
  for (const row of rows) {
    if (byId.has(row.id)) throw Error('Duplicate guide '+row.id);
    byId.set(row.id,row);
    for (const role of ['subject','goal']) for (const word of row[role]) add.run(word,role,row.id,row.weak?.includes(word) ? 0 : 1);
  }
  // Require two distinct concepts, one naming the work and another its purpose.
  // Generic terms can support a stronger clue but cannot route by themselves.
  const match = db.prepare(`SELECT id, group_concat(DISTINCT word) AS hits
    FROM terms WHERE word IN (SELECT value FROM json_each(?))
    GROUP BY id HAVING count(DISTINCT role)=2 AND count(DISTINCT word)>=2 AND max(specific)=1 ORDER BY id`);
  return text => match.all(JSON.stringify(words(text))).map(({id,hits}) =>
    ({row:byId.get(id),matched:hits.split(',').sort().slice(0,6)}));
}

export function localWorkAllowed(context) {
  return (!context?.userRole || context.userRole==='admin') && !context?.userSpaceId && currentSpaceId()===null;
}

export function relatedWork(text, visible, context, find) {
  if (typeof text !== 'string' || !text.trim() || text.length > 2000 ||
      !localWorkAllowed(context) || !marker.test(text) ||
      /\b(?:not|no|without|except|never|avoid|instead|read.only|inspect only|report only|\w+n['’]t)\b/i.test(text))
    return null;
  const hits = (find ?? (lookup ??= relationIndex(shippedRelations())))(text);
  if (!hits.length) return null;
  const available = hits.flatMap(({row,matched}) => {
    const item = visible.find(t => t.face.name === row.owner);
    const note = item?.extra?.handoffs?.[row.field];
    if (!note || !Object.hasOwn(item.face.inputSchema.properties ?? {},row.field)) return [];
    return [{row,matched,item,note}];
  });
  if (!available.length) return null;
  if (available.length > 1) return {basis:'Several kinds of saved work match. Specify one kind and goal. No operation run.',
    choices:available.map(({row})=>row.id)};
  const [{row,matched,item,note}] = available;
  return {relation:row.id,matched,tool:row.owner,pack:item.pack,field:row.field,
    basis:'Guidance for local work only. Verify the reference in its original studio. No operation run.',
    inspect:{work:{from:'REFERENCE'}},instructions:{work:{from:'REFERENCE',read:'guide'}},
    guide:row.body,keep:row.keep,check:row.check,
    change:note.changes,preserve:note.preserve,verify:note.outcome,
    more:{tool:'forward_context',args:{manual:{tool:row.owner,field:row.field}}}};
}
