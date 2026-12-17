// Run from control with node scripts/webgpu-geocube/science-register.mjs <output.json>.
// Mint in a private workspace so verification never changes the user's sketchbook.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { registerMojuloLoader } from '../register-loader.mjs';
if (!process.argv[2]) throw Error('Supply an output JSON path');
const home = mkdtempSync(join(tmpdir(),'science-register-'));
Object.assign(process.env,{SQLITE_PATH:':memory:',MOJULO_HOME:home,MOJULO_OUTCOMES_DIR:home,MOJULO_SEMANTIC_INDEX_DISABLED:'1'});
await registerMojuloLoader();
const {createExhibitHandler, exhibitCards} = await import('../../lib/mcp/tools/create-exhibit.js');
const {exportModelHandler} = await import('../../lib/mcp/tools/sketch-model-export.js');
const {VIEW_KINDS,resolveKindEntry} = await import('../../lib/mcp/tools/create-view.js');
const {ensureBookLoaded}=await import('../../lib/graph/views/recipe-book/loader.js');
await ensureBookLoaded();
async function scenarios(kind){
  const key=kind.toUpperCase().replaceAll('-','_')+'_SCENARIOS';
  for(const dir of ['views/science','views/math','views/bio','landscape']){
    const file=new URL('../../lib/graph/'+dir+'/'+kind+'-view.js',import.meta.url);
    if(!existsSync(file))continue;
    const values=(await import(file.href))[key];
    if(values)return Array.isArray(values)?values:Object.keys(values);
  }
}
const read = file => JSON.parse(readFileSync(new URL(file,import.meta.url)));
const examples = [read('black-hole-recipe.json'),...read('stellar-recipes.json'),...read('sky-recipes.json')];
const inputs = {
  'life/molecule': {library:'water'},
  'science/classical': {model:{bodies:[{id:'bob',mass:1,radius:.05,at:[.866,0,.5]}],
    laws:[{law:'gravity-uniform'},{law:'rod',between:['bob',[0,0,1]]}],duration:6}},
  'science/microscopic': {model:{box:{size:['20 µm','10 µm','10 µm']},
    species:[{id:'water',radius:'0.14 nm',count:60,where:'left'},{id:'sugar',radius:'0.5 nm',count:60,where:'left'}],
    laws:[{law:'brownian'},{law:'membrane',permeability:{water:'100 µm/s'}}],duration:'0.3 s'}},
  'science/quantum': {model:{system:'atom',laws:[{law:'hydrogen'}],state:{orbitals:[{n:2,l:0,m:0}]},samples:400}},
  'science/ladder': {rungs:[{id:'drop',label:'Dropped steel ball',simulated:{kind:'classical',model:{
    bodies:[{id:'ball',matter:'steel',radius:'5 cm',at:[0,0,1]}],laws:[{law:'gravity-uniform'},{law:'plane'}],duration:1}}},
    {below:{rung:'drop',body:'ball'}}]}
};
const cards=[];
try {
  for(const [id,c] of exhibitCards()){
    const hall=id.split('/')[0];
    if(!['science','space','earth','life','math'].includes(hall))continue;
    const kind=c.recipe?.kind??c.kind??c.id;
    const row={id,hall,name:c.name,family:c.family,kind,source:c.source??'core',declaredScenarios:await scenarios(kind)};
    cards.push(row);
    if(!resolveKindEntry(kind)){row.status='reference';row.read={id};continue;}
    const sample=examples.find(s=>s.id===id);
    row.create=sample??{id,params:inputs[id]??c.recipe?.params??{}};
    try{
      const made=await createExhibitHandler(row.create);
      if(!made.ok||!made.ref)throw Error('Missing sketch');
      row.manifest=made.recipe?.kind;
      row.status='minted';
      if(sample||kind==='black-hole'){
        const page=await exportModelHandler({ref:made.ref,format:'webgpu',write:false});
        row.status='webgpu-exported';
        row.webgpuPresets=page.stats.scenarios;
        row.layer=page.stats.layer;
      }
    }catch(err){row.error=err.message;row.status='failed';process.exitCode=1;console.error(id,err.message);}
  }
  cards.sort((a,b)=>a.id.localeCompare(b.id));
  const counts={};
  for(const row of cards)counts[row.status]=(counts[row.status]||0)+1;
  const folded=Object.keys(VIEW_KINDS).filter(k=>VIEW_KINDS[k].listed===false);
  const report={counts,folded,notes:'Use create with create_exhibit. Use read with get_exhibit. Minted means creation only. WebGPU-exported means the listed example also passed export_model in memory. Declared scenarios are planner options, not separate verified exports. Folded kinds are not separate public cards.',cards};
  writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');
  console.log(counts);
} finally {
  rmSync(home,{recursive:true,force:true});
}
