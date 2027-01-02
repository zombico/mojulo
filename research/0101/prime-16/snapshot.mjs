// Run in a disposable process. Inspect the current manual without invoking its listed work.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const output=resolve(process.argv[3]);
const root = resolve(process.argv[2] ?? 'control');
const load = file => import(pathToFileURL(resolve(root,file)));
const home = mkdtempSync(resolve(tmpdir(),'prime-16-'));
process.on('exit',()=>rmSync(home,{recursive:true,force:true}));
process.chdir(root);
for(const k of Object.keys(process.env)) if(k.startsWith('MOJULO_')) delete process.env[k];
Object.assign(process.env,{HOME:home,SQLITE_PATH:':memory:',MOJULO_HOME:home,MOJULO_DATA_DIR:home,
  MOJULO_PACKS:'creative',MOJULO_KEPT:'off',MOJULO_SEMANTIC_INDEX_DISABLED:'1',MOJULO_UI_NO_FETCH:'1'});
(await load('scripts/mojulo-paths.mjs')).resolveMojuloPaths();
await (await load('scripts/register-loader.mjs')).registerMojuloLoader();
const server = await load('lib/mcp/server.js');
await server.ensureToolsRegistered();
const {publicFaculties,operatingManual}=await load('lib/mcp/operating-manual.js');
const {getRoutingCardCatalog}=await load('lib/mcp/routing-cards/loader.js');
const {shippedRelations}=await load('lib/mcp/relationships/index.js');
const {writeFileSync}=await import('node:fs');
const {FOLDED}=await load('lib/mcp/packs.js');
process.env.MOJULO_TOOL_PACKS='on';
const profiles={};
function profile(label,context={}) {
  const tools=publicFaculties(context);
  const start=operatingManual({},context);
  const manual=req=>operatingManual({...req,digest:start.digest},context);
  const names=tools.map(t=>t.face.name);
  const pages=[];
  for(let offset=0;offset!==null;){
    const page=manual({offset});
    pages.push(...page.entries.map(r=>r.name));
    offset=page.next;
  }
  assert.deepEqual(names,pages);
  assert.equal(start.total,new Set(names).size);
  profiles[label]={digest:start.digest,names};
  return tools.map(({face,extra,handler,pack})=>{
    const name=face.name;
    const entry=manual({tool:name,audit:true}).entry;
    assert.equal(entry.audit.capability,name);
    assert.deepEqual(entry.fields,Object.keys(face.inputSchema.properties));
    assert.deepEqual(entry.requires,face.inputSchema.required??[]);
    assert.deepEqual(entry.outputs,face.outputSchema?Object.keys(face.outputSchema.properties??{}):null);
    assert.deepEqual(entry.pack,pack);
    if(label!=='creative')return;
    for(const path of Object.keys(extra?.handoffs??{})){
      assert.equal(manual({tool:name,field:path}).entry.field,path);
      const a=entry.audit;
      for(const notes of [a.knowledge,a.changes.byMode,a.preserve,a.outcome.check,a.inherit])assert(notes?.[path]);
    }
    return {face,extra,pack:pack??(FOLDED.includes(name)?'flat':'direct'),id:handler.name,
      body:Function.prototype.toString.call(handler),manual:entry};
  });
}
const study=profile('creative');
const cards=[...getRoutingCardCatalog().values()];
const relations=shippedRelations();
// Reviewed read-only catalogs. Each row identifies a reader, never a creator.
// Query only these trusted package loaders. Never execute a function named in a document.
const catalogs=[];
for(const [folder,kind,reader] of [
  ['sketch-vocab','Sketch','get_sketch_vocab'],['solid-vocab','Solid','get_solid_vocab'],
  ['motion-vocab','Motion','get_motion_vocab'],['views/view-vocab','View','get_view_vocab'],
  ['beats/beats-vocab','Beats','get_beats_vocab'],
  ...['slice','mechanic','kit','glyph','sfx','hud','idiom'].map((k,i)=>[
    'game/'+k+'-cards',['Game','Mechanic','Kit','Glyph','Sfx','Hud','Idiom'][i],'get_game_vocab'])
]){
  assert(study.find(t=>t.face.name===reader)?.face.inputSchema.properties.id);
  const loader=await load('lib/graph/'+folder+'/loader.js');
  const cards=loader['get'+kind+'VocabCatalog']();
  for(const [id,card] of cards){
    catalogs.push({folder,reader,id,title:card.name,entry:card.entry,summary:card.summary,when:card.when});
  }
}
// A consistency check using the card author's wording. Only the read-only
// dependency lookup runs. No proposed change or downstream tool is invoked.
const {explainDependencies}=await load('lib/mcp/dependencies.js');
for(const card of catalogs){
  if(!profiles.creative.names.includes(card.entry))continue;
  const answer=await explainDependencies({intent:card.when},{});
  card.selected=answer.tool??null;
  card.choices=(answer.choices??[]).map(c=>c.tool).filter(Boolean);
  assert(!card.selected||profiles.creative.names.includes(card.selected));
}
process.env.MOJULO_DISTRIBUTION='claude-plugin';
profile('plugin');
assert(operatingManual({digest:profiles.creative.digest},{}).stale);
delete process.env.MOJULO_DISTRIBUTION;
process.env.MOJULO_PACKS='recall';
profile('recall');
process.env.MOJULO_PACKS='creative';
process.env.MOJULO_ROLES='enabled';
profile('game',{userRole:'privileged',userGrants:['pack_game'],userFlags:{}});
assert(!profiles.game.names.includes('prime_world'));
assert(!profiles.recall.names.includes('design_game'));
assert(!profiles.plugin.names.includes('create_voice'));
writeFileSync(output,JSON.stringify({study,cards,relations,profiles,catalogs}));
console.log(Object.fromEntries(Object.entries(profiles).map(([k,p])=>[k,p.names.length])));
process.exit(0);
