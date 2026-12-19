import {registerMojuloLoader} from '../register-loader.mjs';
import assert from 'node:assert/strict';
await registerMojuloLoader();
const {relationalHead}=await import('../../lib/graph/polygonizer/head-relational.js');
const {relationalHeadChart}=await import('../../lib/graph/epidermis/dermal-head.js');
const {readDermis}=await import('../../lib/graph/epidermis/dermal-map.js');
const {SCALP_STYLES,readScalp}=await import('../../lib/graph/epidermis/dermal-hair.js');
const {lockHair}=await import('../../lib/graph/epidermis/hair-locks.js');
const {groomGuides,looseFall}=await import('../../lib/graph/face-acting/sand/groom-guides.js');
const {guidedGroom}=await import('../../lib/graph/face-acting/sand/guide-groom.js');
const {shortGroom}=await import('../../lib/graph/face-acting/sand/short-groom.js');
function expand(M,S,locks){
 const n=M.vertices.length;
 const arrays={xyz:new Float32Array(M.vertices.flat()),uv:new Float32Array(n*3),normal:new Float32Array(n*3),
   color:new Uint8Array(n*4),weights:new Float32Array(n*4),bones:new Uint16Array(n*4)};
 for(let i=0;i<n;i++){arrays.uv[3*i+2]=4;arrays.weights[4*i]=1}
 const fit={bone:0,color:[61,39,29],seed:71,fall:looseFall(S),locks,k:1.8,ty:0,men:0,marks:{eyeR:{z:.061}},
   shell:locks?null:{length:S.length,coil:['curly','coily'].includes(S.type)}};
 const index=(locks?guidedGroom:shortGroom)(arrays,new Uint32Array(M.faces.flat()),fit);
 const count=arrays.xyz.length/3;
 assert.ok(count>n,S.style);
 assert.ok(index.every(i=>i<count));
 assert.ok(arrays.xyz.every(Number.isFinite)&&arrays.normal.every(Number.isFinite));
 assert.ok(arrays.weights.every((x,i)=>i%4!==0||x===1));
}
const chart=relationalHeadChart(relationalHead({sex:'female'}),{cells:42});
const D=readDermis({from:'female'});
for(const style of Object.keys(SCALP_STYLES)){
 const S=readScalp({style,spacing:.019});
 const {mesh,cap,counts}=lockHair(chart,D,S,{centre:[0,.015,.11],uv:true,flush:true});
 if(!mesh){if(cap)expand(cap,S,null);console.log(style,counts.class,cap?'shell':'clip');continue}
 const cardUV=Object.fromEntries(mesh.uv.map((v,i)=>['v'+i,v]));
 const locks=groomGuides({cardUV},mesh.vertices.map((_,i)=>i));
 assert.ok(locks.length,style);
 assert.equal(locks.reduce((n,x)=>n+x.ids.length+2,0),mesh.vertices.length);
 expand(mesh,S,locks);
 console.log(style,counts.class,locks.length);
}
