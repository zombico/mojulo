// node scripts/webgpu-geocube/encounter.mjs <packed.actor.json> <output.html> [work directory]
import { registerMojuloLoader } from '../register-loader.mjs';
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
await registerMojuloLoader();
const { heroFigure } = await import('../../lib/graph/worlds/world-scene.js');
const { resolveHandoff } = await import('../../lib/graph/scene/handoff.js');
const { handoffUnrealFiles } = await import('../../lib/graph/scene/handoff-unreal.js');
const { bakePack } = await import('./pack.mjs');
const { writePage } = await import('./page.mjs');
const [source,out,work] = process.argv.slice(2);
if (!source || !out) throw Error('Provide a packed Jigsaw actor and output HTML');
const root=work??mkdtempSync(join(tmpdir(),'encounter-'));
const dir=join(root,'mojulo');
try {
  if(!existsSync(join(dir,'handoff.json'))){
   const hero=await heroFigure('hero',{jumps:['shield'],hero:{cast:'male',register:'lowpoly'}},{lit:true,pilot:true});
   const sketch={ref:'sk_solstice',title:'Solstice Pass',manifest:{kind:'geocube',cube:'valley-morning',show:'path',seed:41,walk:false}};
   const level=await resolveHandoff(sketch,{preferField:true,copies:'list',extraFigures:{hero}});
   for(const {file,data} of handoffUnrealFiles(level,{title:sketch.title})){
     if(!file.startsWith('mojulo/field/')&&!['mojulo/level.glb','mojulo/handoff.json','mojulo/copies.bin'].includes(file))continue;
     const path=join(root,file);mkdirSync(dirname(path),{recursive:true});writeFileSync(path,data);
   }
  }
  const actor=JSON.parse(readFileSync(source));
  const cast={
    title:'Solstice Pass',duration:5,omit:['dummy'],
    marks:[[0,'Ready'],[1.68,'Wind-up'],[2.26,'Contact'],[3.55,'Recover']],
    mesh:{hero:{clip:'shield',at:[16.28,4.47,-1.105],yaw:-Math.PI/2,
      cues:[[0,.28],[.65,.4],[1.85,1],[2.52,1],[3.1,.79],[4.7,.28],[5,.28]]}},
    sand:[{actor,cell:14,at:[17.90,4.4,-1.105],yaw:Math.PI/2,action:'Gravefall'}],
    shadowBounds:{min:[8,-5,-3],max:[26,14,9]},
    views:[
      {name:'Duel',at:[16.35,-.23,.35],look:[17.08,4.5,.01],yfov:.82},
      {name:'Guard',at:[15.97,1.94,.47],look:[17.9,4.4,.12],yfov:.86},
      {name:'Hero',at:[18.07,2.3,.19],look:[16.28,4.47,-.14],yfov:.81}
    ]
  };
  console.log(await bakePack(dir,'Pass',root,{cast}));
  writePage(root,'Pass',out);
} finally {
  if (!work) rmSync(root,{recursive:true,force:true});
}
