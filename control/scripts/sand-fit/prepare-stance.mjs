// Isolate recipe expansion from mesh compilation so the JS heaps never overlap.
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {serialize,deserialize} from 'node:v8';
import {registerMojuloLoader} from '../register-loader.mjs';
import {bodyBuffers} from './body-buffers.mjs';

const [out='lin-body.json',step,file]=process.argv.slice(2);
if(!step){
  const dir=mkdtempSync(join(tmpdir(),'lin-rig-'));
  try {
    for(const stage of ['expand','bind']){
      const child=spawnSync(process.execPath,[...process.execArgv,process.argv[1],out,stage,join(dir,'recipe')],{stdio:'inherit'});
      if(child.status!==0)throw child.error??Error(stage+' failed '+(child.signal||child.status));
    }
  } finally {rmSync(dir,{recursive:true,force:true});}
}else if(step==='expand'){
  await registerMojuloLoader();
  const {heroRecord,expandLayeredManifest}=await import('@/lib/mcp/tools/layered.js');
  const {stampHero,withDefaultForm}=await import('@/lib/graph/polygonizer/motion-stamp.js');
  const {withFigureDefaults}=await import('@/lib/graph/polygonizer/figure-defaults.js');
  const hero=heroRecord(stampHero(withFigureDefaults(withDefaultForm({cast:'female',form:'realistic',head:'landmark',
    motion:{walk:true},gesture:'relaxed',outfit:{type:'outfit',style:'casual',language:{head:false}}}))));
  console.log('Preparing',hero.physique);
  const {recipe}=expandLayeredManifest({kind:'layered',hero});
  writeFileSync(file,serialize({recipe,physique:hero.physique}));
}else if(step==='bind'){
  await registerMojuloLoader();
  const {compileLayered}=await import('@/lib/graph/polygonizer/station-loft.js');
  const {validateRig,bindLayered}=await import('@/lib/graph/polygonizer/station-loft-rig.js');
  const {recipe,physique}=deserialize(readFileSync(file));
  const mesh=compileLayered(recipe),skin=bindLayered(mesh,recipe,validateRig(recipe.rig));
  writeFileSync(out,JSON.stringify({physique,rig:recipe.rig,geometry:bodyBuffers(mesh,recipe,skin)}));
}else throw Error('Unknown stance build stage');
