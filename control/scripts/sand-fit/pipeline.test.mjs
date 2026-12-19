import assert from 'node:assert/strict';
import test from 'node:test';
import {surfaceRecipe} from '../../lib/graph/face-acting/sand/surface.js';
import {assemble,validateAssembly} from '../../lib/graph/jigsaw-sand/compile.js';
import {silhouette,hull} from '../../lib/graph/jigsaw-sand/field.js';

const view=(width,height,shape)=>{
 const data=Buffer.alloc(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(shape(x,y)){
   data.set([178,144,60,255],4*(y*width+x));
 }
 return {data,width,height};
};
const front=view(25,24,(x,y)=>Math.abs(x-12)+Math.abs(y-12)<12);
const side=view(17,24,(x,y)=>Math.abs(x-8)<(y<12?4:8));
const piece={material:'steel',size:[42,44,28],front:{file:'a'},side:{file:'b'}};
const mount=(id,part,parentId=null)=>({id,part,parentId,s:0,at:[0,0,0],offset:[0,0,0],apart:[10,0,0]});
const plan={version:1,title:'</script>',spacing:2,parts:{torso:piece,arm:{...piece,material:'leather'}},
 rig:[mount('root','torso'),mount('left','arm','root'),mount('right','arm','root')]};

test('versioned portrait settings preserve seed zero and reject unsupported inputs',()=>{
 const p=surfaceRecipe({seed:0,plate:'ren',grain:false,hair:'crop'});
 assert.equal(p.seed,0);assert.equal(p.grain,false);assert.equal(p.version,1);
 assert.deepEqual(p,surfaceRecipe(p));
 for(const bad of [{age:17},{plate:'../foo'},{version:2},{seed:NaN},{tint:'red'},{custom:{}},{hair:'unknown'}])
   assert.throws(()=>surfaceRecipe({...p,...bad}));
});

test('multiple projected masks constrain the same surface and preserve tags',()=>{
 const views={front:silhouette(front),side:silhouette(side),back:silhouette(front)};
 const {scores,bytes}=hull(piece,views,2);
 assert.equal(bytes.length%16,0);
 assert.ok(Object.values(scores).every(s=>s>.80&&s<=1));
 for(let i=0;i<bytes.length;i+=16){
   assert.equal(bytes[i+10],0);
   assert.ok(Math.abs(Math.hypot(...[12,13,14].map(k=>bytes.readInt8(i+k)))-127)<1);
 }
 assert.ok(!bytes.equals(hull(piece,{front:views.front},2).bytes));
 assert.throws(()=>silhouette(view(8,8,()=>false)),/Empty/);
 assert.throws(()=>hull({...piece,size:[1950,1950,1950]},views,1),/spacing/);
});

test('paired mounts share a block, re-tagging one preserves the other cache entry',async()=>{
 const cache=new Map(),options={cache,image:async ({file})=>file==='a'?front:side};
 const first=await assemble(plan,options),repeat=await assemble(plan,options);
 assert.equal(first.html,repeat.html);assert.equal(cache.size,2);
 assert.equal(repeat.report.grains-repeat.report.stored,repeat.report.parts.arm.grains);
 assert.ok(!first.html.includes('"title":"</script>'));
 const changed=structuredClone(plan);changed.parts.arm.material='bone';
 const next=await assemble(changed,options);
 assert.equal(next.report.parts.arm.hit,false);assert.equal(next.report.parts.torso.hit,true);
 assert.equal(next.report.parts.arm.labels.bone,next.report.parts.arm.grains);
 assert.equal(next.report.parts.torso.key,first.report.parts.torso.key);
 assert.equal(cache.size,3);
});

test('invalid hierarchy, block bytes and transforms fail before playback',async()=>{
 for(const node of [mount('root','arm','root'),mount('bad','arm','later'),mount('new','bad'),{...mount('test','arm'),at:[NaN,0,0]}])
   assert.throws(()=>validateAssembly({...plan,rig:[...plan.rig,node]}));
 await assert.rejects(assemble({...plan,parts:{...plan.parts,torso:{block:'bad'}}},{block:async()=>Buffer.alloc(16)}),/radius/);
});

test('registration checks the cheek sample area and detects corrupted local plates',async()=>{
 const {mkdtempSync,rmSync,writeFileSync}=await import('node:fs');
 const {join}=await import('node:path');
 const {tmpdir}=await import('node:os');
 const {registerPlate,loadPlate,validateLandmarks}=await import('../../lib/graph/face-acting/sand/registration.js');
 const home=process.env.MOJULO_HOME;
 const dir=mkdtempSync(join(tmpdir(),'sand-plate-'));
 process.env.MOJULO_HOME=dir;
 try{
   const spec={profile:'leela',ref:[262,208,63,289,264,341,53,421,35]};
   const pixels=view(48,48,()=>true);
   assert.throws(()=>validateLandmarks([260,492,60,498,280,505,53,510,35]),/coordinates/);
   const {plate,path}=await registerPlate(spec,pixels);
   assert.equal((await registerPlate(spec,pixels)).plate,plate);
   assert.deepEqual(loadPlate(plate).ref,spec.ref);
   assert.equal(surfaceRecipe({plate}).plate,plate);
   writeFileSync(path,'{}');
   assert.throws(()=>loadPlate(plate),/Damaged/);
 }finally{
   if(home===undefined)delete process.env.MOJULO_HOME;
   else process.env.MOJULO_HOME=home;
   rmSync(dir,{recursive:true,force:true});
 }
});

test('the ladder respects separate studies and a changed study leaves the finish reusable',async()=>{
 const {mkdtempSync,rmSync,writeFileSync,readFileSync}=await import('node:fs');
 const {join}=await import('node:path');
 const {tmpdir}=await import('node:os');
 const {execFileSync}=await import('node:child_process');
 const {fileURLToPath}=await import('node:url');
 const sharp=(await import('sharp')).default;
 const dir=mkdtempSync(join(tmpdir(),'sand-stages-'));
 try{
   for(const [name,v] of [['base',front],['detail',side]]){
     await sharp(v.data,{raw:{width:v.width,height:v.height,channels:4}}).png().toFile(join(dir,name+'.png'));
   }
   const p={...piece,front:{file:'detail.png'},side:{file:'base.png'},stages:{mass:{front:{file:'base.png'}}}};
   const build=()=>{
     writeFileSync(join(dir,'plan.json'),JSON.stringify({...plan,rig:[mount('main','main')],parts:{main:p}}));
     execFileSync(process.execPath,[fileURLToPath(new URL('../sand-build.mjs',import.meta.url)),'plan.json','out.html','--ladder'],{cwd:dir});
   };
   const result=suffix=>JSON.parse(readFileSync(join(dir,'out'+suffix+'.html.json'))).parts.main;
   build();
   assert.deepEqual(Object.keys(result('-mass').scores),['front']);
   assert.deepEqual(Object.keys(result('-structure').scores),['front','side']);
   p.stages.mass.front.file='detail.png';
   build();
   assert.equal(result('-mass').hit,false);
   assert.equal(result('-structure').hit,true);
   assert.equal(result('').hit,true);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
