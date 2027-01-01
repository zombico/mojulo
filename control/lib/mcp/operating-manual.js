// Read public contracts, never run handlers. Compiled on demand for this caller.
// The same expanded surface backs the PCB manual and Prime World's inventory.
import { createHash } from 'node:crypto';
import { FOLDED, homePackForTool } from './packs.js';
import { authNotice } from '../roles/enforce.js';
import { currentSpaceId } from '../roles/scope.js';
import { getRegisteredTool, listTools } from './server.js';

const hash = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
const short = (s, limit) => s?.length > limit ? s.slice(0, limit-1)+'…' : s;
const pageSize = 10;

export function publicFaculties(context) {
  return listTools({context, expandPacks:true}).flatMap(face => {
    const tool = getRegisteredTool(face.name);
    if (typeof tool?.handler !== 'function' || authNotice(face.name, context)) return [];
    if (face.name === 'prime_world' && ((context?.userRole && context.userRole !== 'admin') ||
        context?.userSpaceId || currentSpaceId() !== null || Number(process.versions.node.split('.')[0]) < 24)) return [];
    const pack = homePackForTool(face.name)?.id ?? null;
    // Supplemental schemas belong to the validator that consumes them. A profile
    // with a reduced schema only gets the properties on its public face.
    const extra = face.inputSchema === tool.inputSchema ? tool.manual : undefined;
    return [{face, pack, extra, handler:tool.handler}];
  }).sort((a,b) => a.face.name < b.face.name ? -1 : a.face.name === b.face.name ? 0 : 1);
}

function validate(request) {
  if (!request || typeof request !== 'object' || Array.isArray(request) ||
      Object.keys(request).some(k => !['pack','query','tool','field','offset','digest'].includes(k)))
    throw Error('Use manual {} or supply pack, query, tool, field, offset or digest.');
  for (const k of ['pack','query','tool','field','digest']) {
    const v = request[k];
    if (v !== undefined && (typeof v !== 'string' || !v.trim() || v.length > 160))
      throw Error('Use a nonempty string up to 160 characters for '+k+'.');
  }
  if (request.tool && (request.pack || request.query || request.offset !== undefined))
    throw Error('Inspect a tool separately from a search or pack.');
  if (request.field && !request.tool) throw Error('Choose a tool before a field.');
  if (request.offset !== undefined && (!Number.isSafeInteger(request.offset) || request.offset < 0))
    throw Error('Use a nonnegative integer offset.');
}

function row({face,pack}) {
  return {name:face.name,title:face.title,pack,...(FOLDED.includes(face.name)?{flatOnly:true}:{}),requires:face.inputSchema.required ?? []};
}

function group(item) {
  return item.pack || (FOLDED.includes(item.face.name) ? 'flat' : 'direct');
}

function properties({face,extra}) {
  const fields = {...face.inputSchema.properties};
  for (const [key,value] of Object.entries(extra?.fields ?? {}))
    if (Object.hasOwn(fields,key)) fields[key] = value;
  return fields;
}

// Keep the result shallow. Read a nested property or array item on demand.
function guideFor(link,items) {
  const target = link && items.find(t => t.face.name === link.tool);
  return target && {pack:target.pack, tool:link.tool, args:link.args};
}

function describe(schema,itemsAvailable) {
  const {description,properties,items,anyOf,oneOf,allOf,guide,...constraints} = schema;
  return {...constraints,guide:guideFor(guide,itemsAvailable),description:short(description,480),
    fields:properties && Object.keys(properties), items:items ? 'Append .[] for item details.' : undefined,
    alternatives:(anyOf ?? oneOf ?? allOf)?.map(v => v.type ?? v.required ?? v.enum ?? 'see full schema')};
}

function detail(item,field,items) {
  const {face,pack,extra} = item;
  const fields = properties(item);
  const help = pack ? {pack,manual:face.name} : 'mojulo help '+face.name;
  if (field) {
    let schema = {properties:fields};
    for (const part of field.split('.')) {
      if (part === '[]' && schema.items) schema = schema.items;
      else if (Object.hasOwn(schema.properties ?? {},part)) schema = schema.properties[part];
      else throw Error('Unknown field. Read the tool or its parent field first.');
    }
    return {tool:face.name,field,...describe(schema,items),help};
  }
  const choices = {};
  for (const [key,schema] of Object.entries(fields)) {
    if (schema.enum) choices[key] = schema.enum.length <= 32 ? schema.enum : {count:schema.enum.length};
    if (schema.properties) for (const [child,value] of Object.entries(schema.properties))
      if (value.enum && value.enum.length <= 32) choices[key+'.'+child] = value.enum;
  }
  return {...row(item),purpose:short(face.description,420),fields:Object.keys(fields),choices,
    operations:extra?.operations,outputs:face.outputSchema ? Object.keys(face.outputSchema.properties ?? {}) : null,
    hints:face.annotations,help,
    read:'Use field for details. Requires covers unconditional top-level inputs only. Null outputs are undeclared.'};
}

// Literal search across names and published schemas. A match points back to the
// declaring field. No model, external index or inference about author intent.
function match(item,words,items) {
  const {face} = item;
  const fields = properties(item);
  const links = new Map();
  const candidates = [[face.name,8],[face.title,5],[group(item),2],[face.description,1]];
  function visit(obj,prefix) {
    for (const [k,v] of Object.entries(obj)) {
      const path = prefix+k;
      candidates.push([path,6,path],[v.description,3,path],[v.enum?.join(' '),4,path]);
      const guide = guideFor(v.guide,items);
      if (guide) {
        links.set(path,guide);
        candidates.push([guide.args.id,7,path]);
      }
      if (v.properties) visit(v.properties,path+'.');
      if (v.items?.properties) visit(v.items.properties,path+'.[].');
    }
  }
  visit(fields,'');
  let score = 0, best = 0, field;
  for (const word of words) {
    let weight = 0;
    for (const [text,n,path] of candidates) {
      if (!text?.toLowerCase().includes(word)) continue;
      weight = Math.max(weight,n);
      if (path && n > best) { best = n; field = path; }
    }
    if (!weight) return null;
    score += weight;
  }
  return {score,entry:{...row(item),field,guide:links.get(field)}};
}

export function operatingManual(request,context) {
  validate(request);
  const items = publicFaculties(context);
  const digest = hash(items.map(({face,pack,extra,handler}) =>
    [face.name,pack,face.title,face.description,face.inputSchema,face.outputSchema,
      face.annotations,extra,Function.prototype.toString.call(handler)]));
  const header = {digest,total:items.length};
  if (request.digest !== undefined && request.digest !== digest)
    return {...header,stale:true,restart:{manual:{}}};
  if (request.tool) {
    const target = items.find(t => t.face.name === request.tool);
    return {...header,entry:target ? detail(target,request.field,items) : null};
  }
  if (!request.pack && !request.query && request.offset === undefined) {
    const packs = {};
    for (const item of items) packs[group(item)] = (packs[group(item)] ?? 0)+1;
    return {...header,packs,declaredOutputs:items.filter(t => t.face.outputSchema).length,
      basis:'Public installed handlers for this caller. Workers and actual outcomes untested. No tools executed.',
      browse:'Use forward_context with manual {pack}, {query} for literal keywords, or {offset:0} for all. Pass digest with next offset to detect drift.',
      inspect:'Use manual {tool} then {tool,field}. CLI uses mojulo call NAME --json ARGS. Packed MCP uses PACK({tool:NAME,args:ARGS}). Direct tools take ARGS. Flat-only tools need CLI or flat MCP.'};
  }
  const words = request.query?.toLowerCase().trim().split(/\s+/);
  const pool = items.filter(t => !request.pack || group(t) === request.pack);
  const results = words ? pool.map(t => match(t,words,items)).filter(Boolean)
    .sort((a,b) => b.score-a.score).map(r => r.entry) : pool.map(row);
  const start = request.offset ?? 0;
  if (start > results.length) throw Error('Offset exceeds result count.');
  return {...header,matches:results.length,entries:results.slice(start,start+pageSize),
    next:start+pageSize < results.length ? start+pageSize : null};
}
