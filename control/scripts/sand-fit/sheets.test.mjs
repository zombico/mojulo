import assert from 'node:assert/strict';
import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {compileSheet,planSheets,fitCuts} from '../../lib/graph/jigsaw-sand/sheets.js';
import {motionRig,validateAssembly} from '../../lib/graph/jigsaw-sand/compile.js';

const mount=(id,part)=>({id,part,at:[0,0,0],offset:[0,0,0],apart:[0,0,0],s:0});
const sheet={file:'test.png',pixels:64,gutter:4,cards:[{id:'bud',subject:'Tulip'},{id:'leaf',subject:'Green leaf'}]};
const piece={size:[40,40,15],material:'velvet'};
const plan={version:1,sheets:[sheet],parts:{bud:piece,leaf:{...piece,material:'gold'}},
 rig:[mount('bloom','bud'),mount('left','leaf'),mount('right','leaf')]};

test('one prompt serves repeated mounts and ignores already packed parts',()=>{
 const a=structuredClone(plan);
 a.parts.stalk={block:'stem.sand'};
 a.rig.push(mount('stem','stalk'));
 const {sheets,recipe}=planSheets(a);
 assert.equal(sheets.length,1);
 assert.equal(sheets[0].prompt.match(/Green leaf/g).length,1);
 assert.deepEqual(recipe.parts.leaf.front.crop,[64,0,64,64]);
 assert.equal(a.parts.leaf.front,undefined);
 assert.equal(recipe.parts.stalk.front,undefined);
 assert.equal(planSheets({...plan,parts:{bud:{block:'bud.sand'},leaf:{block:'leaf.sand'}}}).sheets.length,0);
});

test('validate dimensions and bindings before asking for artwork',()=>{
 assert.throws(()=>compileSheet({...sheet,columns:1,rows:1}),/geometry/);
 assert.throws(()=>compileSheet({...sheet,cards:Array(17).fill(sheet.cards[0])}),/16/);
 assert.throws(()=>planSheets({...plan,sheets:[]}),/Missing/);
 assert.throws(()=>planSheets({...plan,sheets:[sheet,{...sheet,file:'other.png'}]}),/Duplicate/);
 assert.throws(()=>planSheets({...plan,parts:{...plan.parts,bud:{...piece,size:[0,1,2]}}}),/dimensions/);
 const views=planSheets({...plan,parts:{...plan.parts,bud:{...piece,side:{slot:'leaf',flip:true}}}});
 assert.equal(views.recipe.parts.bud.side.flip,true);
});

test('a biped role travels independently of the name of a block',()=>{
 const rig=[{...mount('crest','bud'),role:'head'}];
 const p={...plan,rig,motion:'biped',origin:[0,40,0]};
 validateAssembly(p);
 assert.equal(motionRig(p).rig[0].role,'head');
 assert.deepEqual(motionRig(p).origin,p.origin);
 assert.equal(motionRig({motion:'warden',rig:[mount('footA','boot')]}).rig[0].sole,79);
 assert.throws(()=>validateAssembly({...p,rig:[{...rig[0],role:'fiction'}]}),/role/);
});

function atlas(from=74){
 const pixels=Buffer.alloc(128*64*4);
 for(let y=10;y<54;y++)for(let x=10;x<118;x++)
   if(x<50||x>=from)pixels.set([138,103,68,255],4*(128*y+x));
 return pixels;
}
test('recover a shifted cut only through a clear gutter',()=>{
 const [a,b]=fitCuts(compileSheet(sheet),atlas(62));
 assert.equal(a[2],58);
 assert.equal(b[0],58);
 assert.equal(b[0]+b[2],128);
 assert.equal(fitCuts(compileSheet(sheet),atlas(45))[0][2],64);
});

test('CLI checks returned cells and reuses the neighbour after a single repair',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'sand-queue-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const cli=fileURLToPath(new URL('../sand-build.mjs',import.meta.url));
 const call=(...args)=>execFileSync(process.execPath,[cli,...args],{cwd:dir,stdio:'pipe'});
 const build=()=>call('plan.json','out.html');
 const save=p=>writeFileSync(join(dir,'plan.json'),JSON.stringify(p));
 const image=(data,width=128)=>sharp(data,{raw:{width,height:64,channels:4}}).png().toFile(join(dir,'test.png'));
 save(plan);
 assert.equal(JSON.parse(call('sheet','plan.json')).length,1);
 await image(atlas(),64);
 assert.throws(build,/expected 128x64/);
 await image(atlas(45));
 assert.throws(build,/Repair these slots.*bud, leaf/);
 await image(atlas());
 build();
 const report=()=>JSON.parse(readFileSync(join(dir,'out.html.json')));
 assert.equal(report().cells.length,2);
 const withRepair={...plan,parts:{...plan.parts,bud:{...piece,front:{file:'new.png'}}}};
 await sharp(atlas(),{raw:{width:128,height:64,channels:4}}).extract({left:0,top:0,width:64,height:64}).negate({alpha:false}).png().toFile(join(dir,'new.png'));
 save(withRepair);
 build();
 assert.equal(report().parts.leaf.hit,true);
 assert.equal(report().parts.bud.hit,false);
 assert.equal(report().cells.length,1);
});
