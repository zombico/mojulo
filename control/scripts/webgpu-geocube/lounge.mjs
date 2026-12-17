// Keep the original furniture footprints across style cards, as in Soft House.
import {registerMojuloLoader} from '../register-loader.mjs';
await registerMojuloLoader();
const {assembleInteriorWorldScene}=await import('../../lib/graph/interior/scene.js');
const {STYLE_CARDS}=await import('../../lib/graph/interior/styles.js');
const HOUSE = {
  kind: 'floorplan', title: 'three rooms', windows: true, furnish: true,
  rooms: [{ x: 0, y: 0, w: 18, h: 14, glyph: 'L' }, { x: 18, y: 0, w: 5, h: 14, glyph: 'H' }, { x: 23, y: 0, w: 12, h: 14, glyph: 'B' }],
  doors: [{ x: 18, y: 10, edge: 'W' }, { x: 23, y: 4, edge: 'E' }, { x: 20, y: 14, edge: 'S', entry: true }],
};
const m={kind:'interior',house:HOUSE,room:'lounge',style:'japandi'};
const scene=assembleInteriorWorldScene(m,HOUSE);
import {writeFileSync,mkdirSync} from 'node:fs';
const {colourHex}=await import('../../lib/graph/interior/palette.js');
const styles=[STYLE_CARDS.neodeco].map(({label,palette,floor,accentWall,timber,fabric,wood})=>({label,colors:Object.fromEntries(Object.entries(palette).map(([k,v])=>[k,colourHex(v)])),floor,accentWall,timber,fabric,wood}));
const {patternKey,patternTile}=await import('../../lib/graph/finishes/patterns.js');
const {fabricTile,resolveFabricTexture}=await import('../../lib/graph/construction/fabric.js');
const {surfaceTexture}=await import('../../lib/graph/landscape/surface-textures.js');
const tiles=[],ids=new Map();
function tile(key,make){
 if(!ids.has(key)){let uri=make(key);if(!uri)throw Error(key);ids.set(key,tiles.length);tiles.push(uri)}
 return ids.get(key);
}
for(const s of styles){
 const w=s.accentWall;
 s.cover=w?.pattern?tile(patternKey(w.pattern,w.colours.map(colourHex)),patternTile):-1;
 s.cloth=tile(fabricTile(s.fabric).key,resolveFabricTexture);
 s.plank=tile(patternKey(s.floor.pattern,s.floor.colours),patternTile);
 s.grain=tile('wood-'+({cherry:'cherry',walnut:'walnut',birch:'birch',pine:'panel-pine-a'}[s.timber]||'oak'),surfaceTexture);
}
const faces=scene.faces.map(f=>{
 const g=f.group||'',z=f.corners.reduce((a,p)=>a+p[2],0)/f.corners.length;
 let role=g==='floor:skin'?1:g.includes('rug')?2:g.includes('lamp')?(z>4.04?7:8):g.includes('tv')?9:g.includes('ceiling')?10:g.startsWith('item:')?6:g?5:f.fill.startsWith('rgba')?11:0;
 if(f.texture?.startsWith('fabric:'))role=g.includes('sofa')?3:4;
 if(role===0){
  const lengths=[0,1,2].map(j=>Math.max(...f.corners.map(p=>p[j]))-Math.min(...f.corners.map(p=>p[j]))).sort((a,b)=>a-b);
  if(lengths[1]<.55)role=12;
 }
 return [role,f.corners.map(p=>p.map(x=>+x.toFixed(5))),f.outNormal?.map(x=>+x.toFixed(5))];
});
import { join } from 'node:path';
import { geometry } from './lounge-shapes.mjs';
import { encodePng } from '../../lib/graph/landscape/surface-textures.js';
const {facesToGlb}=await import('../../lib/graph/scene/scene-gltf.js');
const out=process.argv[2];
if(!out) throw Error('Provide the handoff folder');
const card=styles[0], colors=card.colors, ft=0.3048;
const linear=hex=>hex.slice(1).match(/../g).map(s=>(parseInt(s,16)/255)**2.2);
const white='#ffffff', gold=colors.accent, velvet=colors.upholstery, cream=colors.rug;
const roles=['wall','floor','rug','sofa','chair','wood','decor','shade','brass','screen','ceiling','window','trim','curtain','print','plant','seat','chair-pad','cord','chair-cord','pillow','diamond','welt','throw','fringe'];
const paint=[white,white,white,velvet,gold,'#62504a',gold,'#ffe2ac',gold,'#202330',cream,'#ecfaff',colors.trim,'#16332b',white,'#416433',velvet,gold,velvet,gold,gold,white,cream,white,cream];
function motif(kind){
 const N=256, rgb=Buffer.alloc(3*N*N), ink=col=>col.slice(1).match(/../g).map(s=>parseInt(s,16));
 const a=ink(kind===21?'#a3998e':cream), b=ink(gold), c=ink(colors.trim);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=x/N,v=y/N;
  let hit=false;
  if(kind===21)hit=Math.abs(Math.abs(u-.5)+Math.abs(v-.5)-.39)<.045;
  if(kind===23)hit=Math.abs(u-.5)<.085;
  if(kind===2)hit=Math.cos(u*6.283)*Math.cos(v*6.283)>.86;
  if(kind===14)hit=Math.hypot(u-.38,(v-.32)*1.6)<.19||v>.65+.08*Math.sin(u*5);
  const tone=kind===14&&v>.76+.08*Math.cos(u*5)?c:hit?b:a;
  rgb.set(tone,3*(y*N+x));
 }
 return 'data:image/png;base64,'+encodePng(rgb,N,N).toString('base64');
}
const cloth=new Set([2,3,4,13,16,17,18,19,20,21,22,23,24]);
const textured=new Map([[0,tiles[card.cover]],[1,tiles[card.plank]],[5,tiles[card.grain]]]);
for(const k of [2,14,21,23])textured.set(k,motif(k));
// Retain the register's nap contrast independently of its built-in dye.
const sharp = (await import('sharp')).default;
const clothImage = sharp(Buffer.from(tiles[card.cloth].split(',')[1],'base64'));
const velvetTile = await clothImage.greyscale().linear(1.9,43).png().toBuffer();
for (const id of [3,4,13,16,17,18,19,20]) textured.set(id,'data:image/png;base64,'+velvetTile.toString('base64'));
const groups=new Map(), vertices=geometry({faces},2);
for(let i=0;i<vertices.length;i+=21){
 const k=vertices[i+6];
 const P=[0,7,14].map(j=>Array.from(vertices.slice(i+j,i+j+3)));
 const N=[0,7,14].map(j=>Array.from(vertices.slice(i+j+3,i+j+6)));
 const u=P[1].map((x,j)=>x-P[0][j]), v=P[2].map((x,j)=>x-P[0][j]);
 const cross=u.map((_,j)=>u[(j+1)%3]*v[(j+2)%3]-u[(j+2)%3]*v[(j+1)%3]);
 if(Math.hypot(...cross)<1e-9)continue;
 const winding=cross.reduce((d,x,j)=>d+x*N[0][j],0);
 const axis=cross.map(Math.abs).indexOf(Math.max(...cross.map(Math.abs)));
 if(!groups.has(k)) {
  const texture=textured.get(k);
  const family=cloth.has(k)?([2,21,22,23,24].includes(k)?'woven':'velvet'):'solid';
  groups.set(k,{...(cloth.has(k)?{fabric:family}:{}),...(k===7?{emissive:[1,.64,.21]}:{}),name:'stage:'+roles[k]+':'+family,positions:[],normals:[],uvs:[],color:linear(paint[k]),
   roughness:cloth.has(k)?.84:k===1?.36:k===8?.24:k===5?.39:.76,
   ...(k===11?{alpha:.12}:{}), ...(texture?{textures:{base:texture}}:{}),transforms:[{translation:[0,0,0]}]});
 }
 const set=groups.get(k);
 for(const j of winding<0?[0,2,1]:[0,1,2]){
  const [x,y,z]=P[j];
  set.positions.push(x*ft,y*ft,z*ft);set.normals.push(...N[j]);
  const uv=cloth.has(k)&&k!==2&&k!==21&&k!==23?[(axis===0?y:x)*.82,(axis===2?y:z)*.82]:k===1?[x*.171,y*.171]:k===2?[x*1.5,y*1.5]:k===21?[y*4,z*4]:k===23?[(y+.028*Math.sin((x+z)*6))*3.3,x+z]:k===14?[(x-9)/1.69+.5,(z-5.08)/2.73+.5]:[(axis===0?y:x)*.42,(axis===2?y:z)*.42];
  set.uvs.push(...uv);
 }
}
const instances=Array.from(groups.values());
for(const set of instances)for(const key of ['positions','normals','uvs'])set[key]=Float32Array.from(set[key]);
const markers=[
 ['lounge',[14.12,-6.33,3.56],[9.38,-4.46,1.96],.842],
 ['velvet',[11.93,-4.92,2.82],[9.14,-6.27,2.14],.56],
 ['wide',[16.98,-12.98,4.25],[8.5,-5.43,2.92],1.03],
 ['throw',[12.4,-3.92,2.85],[9.9,-2.42,1.8],.59]
].map(([name,at,look,yfov])=>({kind:'camera',name:'camera:'+name,at:at.map(v=>v*ft),look:look.map(v=>v*ft),yfov}));
const environment={ambient:[.46,.49,.55],background:'#daedff',sun:{direction:[.52,1,.59],color:[1,.91,.74],intensity:1.32}};
const lights=[[8.5,-8.97,4.55],[1.04,-3.1,4.55],[4,-1.2,5],[13,-1.2,5],[12,-7,7]].map((a,i)=>({name:'light'+i,position:a.map(v=>v*ft),color:i<2?[1,.63,.29]:[.84,.91,1],range:i<2?2.2:5,intensity:i<2?.70:i===4?2.35:4.1}));
const glb=facesToGlb({lights},{handoff:true,lit:true,instances,sceneExtras:{'moj:handoff':{markers,environment}}});
mkdirSync(out,{recursive:true});
writeFileSync(join(out,'level.glb'),glb.bytes);
writeFileSync(join(out,'handoff.json'),JSON.stringify({title:card.label}));
