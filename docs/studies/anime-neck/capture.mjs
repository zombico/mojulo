import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {auditLayered,compileLayered} from '@/lib/graph/polygonizer/station-loft.js';
import {heroRecord,expandLayeredManifest} from '@/lib/mcp/tools/layered.js';
import {poseLayered} from '@/lib/graph/polygonizer/hero-gesture.js';
import {fit} from './neckfit.mjs';
import {joinNeck} from './bridge.mjs';
import {validateRig,bindLayered} from '@/lib/graph/polygonizer/station-loft-rig.js';
import {cervicalSplit} from '@/lib/graph/polygonizer/figure-vajra.js';
import {serialize} from 'node:v8';
import {mkdirSync} from 'node:fs';

// pitch, axial turn, lateral bend, shoulder turn (degrees)
const beats = [[0,0,0,0],[40,0,0,0],[0,0,0,0],[-30,0,0,0],
  [0,0,0,0],[10,52,6,-9],[0,0,0,0],[-6,-52,-10,9],[0,0,0,0]];
const dir = process.argv[2];
mkdirSync(dir,{recursive:true});
for (const cast of ['female','male']) {
  const hero = heroRecord({cast,head:'anime',animeStyle:'modern-anime',
    look:cast==='male'?'lead':'heroine',hair:'short',
    outfit:{type:'outfit',style:'casual',laws:20},palette:{Top:'#48718c'}});
  const {recipe} = expandLayeredManifest({kind:'layered',hero});
  fit(recipe.parts);
  const base = compileLayered(recipe);
  assert(Object.values(auditLayered(base)).every(a=>a.pass));
  const z = cast==='male'?1.51:1.4;
  const R = validateRig(recipe.rig), skin = bindLayered(base,recipe,R);
  assert(R.cervical);
  const {pointIds} = base;
  const roots = new Map(), frames = [];
  function sample(pitch,turn,yaw,shoulders) {
    const [neck,head] = cervicalSplit({head:{pitch,yaw}});
    const pose = {neck:{...neck,turn:turn*.34},head:{...head,turn:turn*.66},shoulders};
    const {mesh} = poseLayered(base,recipe,pose,{R,skin});
    return joinNeck(mesh,mesh.faces.map(()=>[]));
  }
  const neutral = sample(0,0,0,0);
  roots.set(0,neutral.vertices);
  for(let i=0;i<beats.length-1;i++) {
    for(let step=0;step<3;step++) {
      const args = beats[i].map((x,k)=>x+(beats[i+1][k]-x)*step/3);
      const s = args[3];
      if (!roots.has(s)) roots.set(s,sample(0,0,0,s).vertices);
      frames.push({s,vertices:args.every(x=>!x)?neutral.vertices:sample(...args).vertices});
    }
    console.log(cast,i);
  }
  const {faces,groups} = neutral;
  const {neckHub,headBase} = R.joints;
  writeFileSync(dir+'/'+cast,serialize({faces,groups,frames,roots,pointIds,z,neckHub,headBase,palette:recipe.palette}));
}
