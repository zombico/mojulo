import {blacken} from "../../lib/graph/jigsaw-sand/compile.js";
import {stances,attacks} from './performance.mjs';
import {eye,fingerMounts} from './extremities.mjs';
import {fitHarness} from '../../lib/graph/jigsaw-sand/harness.js';
import {fitBlock} from '../../lib/graph/jigsaw-sand/surface-mold.js';
import {frame} from './harness.mjs';
// Svothrir presentation study. Units in mm, +Z forward. Keep the weapon in the left hand.
import {writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {trimmings} from './trimmings.mjs';
const dir=resolve(process.argv[2]||'.');
const recipe=process.argv[3]?JSON.parse(readFileSync(process.argv[3])):{};
const weapon=recipe.weapon??'flail';
if(!['flail','baton','kit'].includes(weapon))throw Error('Unknown weapon');
const parts={},cards=[],rig=[];
function plate(id,subject,size,spacing,material='steel'){
  parts[id]={size,spacing,material,gilded:material!=='velvet'};
  cards.push({id,subject});
}
plate('hood','Black velvet hood and cowl, two small burning amber eyes and a pitch-black void inside',[359,417,370],2.2,'velvet');
plate('breast','Broad silver cuirass, five curved bands with an embossed gold crescent',[667,558,455],3);
plate('bell','Single silver bell pauldron with three vicious iron spikes',[439,461,420],2.8);
plate('sleeve','Single upper arm in segmented plate with black mail',[227,400,245],3.4);
plate('guard','Long fluted silver vambrace with gold edges',[238,362,255],3);
plate('fist','One heavy closed gauntlet, knuckles forward',[214,261,238],2.9);
plate('fangs','Broad black belt with gold buckle and hanging gold teeth',[553,198,442],3,'leather');
plate('greave','Steel greave with articulated knee guard',[247,620,297],3.3);
plate('sabatons','One armored foot, steel toe',[243,245,398],3.4);
parts.hood.ember=true;
parts.hood.rearTone=[39,25,47];
parts.bell.roundLobes=true;
parts.fangs.roundLobes=true;
const zero=[0,0,0];
function mount(id,part,parentId,at,offset,role,s=0,rotate=zero,apart=zero,extra={}){
  rig.push({id,part,parentId,at,offset,role,s,rotate,apart,layer:1,...extra});
}
const F=frame;
function body(id,part,parent,at,role,s=0,rotate=zero,extra={}){
 mount(id,part,parent,at,zero,role,s,rotate,zero,{...extra,layer:0});
}
body('waist','pelvis',null,zero,'pelvis');
body('trunk','ribs','waist',[0,75,0],'torso');
body('head','coif','trunk',F.neck,'head',0,[4,0,0],{coveredAt:2});
mount('belt','fangs','waist',zero,[0,-7,20],undefined,0,zero,[0,0,213]);
mount('bands','fauld','waist',zero,zero,undefined,0,zero,[0,0,90]);
mount('cuirass','breast','trunk',zero,[0,307,10],undefined,0,zero,[0,0,291]);
mount('collar','gorget','trunk',zero,zero,undefined,0,zero,[0,92,0]);
mount('helm','hood','head',zero,[0,157,55],undefined,0,zero,[0,260,0],{layer:2});
for(const s of [-1,1]){
 const k=s===1?'L':'R',side=([x,y,z])=>[s*x,y,z];
 body('arm'+k,'bicep','trunk',side(F.shoulder),'upperArm',s,[s>0?9:-11,0,s>0?4:-2]);
 body('wrist'+k,'radius','arm'+k,[0,-F.upper,0],'forearm',s,[s>0?-22:-23,0,s>0?-4:17]);
 const held=s>0||!!recipe.closedRight,hand=held?'closed':'free';
 body('grip'+k,hand+'Glove','wrist'+k,[0,-F.lower,0],'hand',s,s>0?[-12,65,-6]:[13,38,0],{coveredAt:1});
 mount('sleeve'+k,'sleeve','arm'+k,zero,[0,-156,0],undefined,s,zero,[140*s,0,0]);
 mount('cap'+k,'bell','trunk',side(F.shoulder),[46*s,26,14],'shoulder',s,[0,0,-5*s],[190*s,160,0]);
 mount('brace'+k,'guard','wrist'+k,zero,[0,-141,0],undefined,s,zero,[110*s,-60,0]);
 mount('fist'+k,hand+'Steel','grip'+k,zero,zero,undefined,s,zero,[0,-108,0]);
 rig.push(...fingerMounts(s,false,held),...fingerMounts(s,true,held));
 body('leg'+k,'cuisse','waist',side(F.hip),'thigh',s,[s>0?-14:4,0,4*s]);
 body('calf'+k,'tibia','leg'+k,[0,-F.thigh,0],'shin',s,[s>0?13:14,0,-9*s],{coveredAt:1});
 body('foot'+k,'shoe','calf'+k,[0,-F.shin,0],'foot',s,[s>0?4:-28,0,0],{sole:122,coveredAt:1,plant:true});
 mount('lame'+k,'tasset','leg'+k,zero,[8*s,0,0],undefined,s,[0,12*s,0],[0,0,158]);
 mount('greave'+k,'greave','calf'+k,zero,[0,-170,0],undefined,s,zero,[95*s,0,92]);
 mount('toe'+k,'platedBoot','foot'+k,zero,zero,undefined,s,zero,[0,-118,0]);
}
mount('mantle','mantle','trunk',[0,519,0],[0,-800,0],undefined,0,zero,[0,0,-390],{drop:{top:863,length:1490}});
mount('skirt','skirt','waist',[0,-12,186],zero,undefined,0,zero,[0,0,260]);
if(weapon!=='kit')mount(weapon,'haft','gripL',zero,zero,undefined,0,zero,[150,0,0]);
if(weapon==='flail'){
const drag={eye,links:20,slack:1.35,radius:183,sparks:14};
for(let i=0;i<=drag.links;i++)mount('drag'+i,i===drag.links?'weight':'link','flail',eye,zero,undefined,0,zero,zero,{layer:2});
for(let i=0;i<drag.sparks;i++)mount('spark'+i,'spark','flail',eye,zero,undefined,0,zero,zero,{layer:2});
rig.find(n=>n.id==='flail').drag=drag;
}
for(const node of rig)if(['mantle','skirt','haft'].includes(node.part))node.layer=2;
const regalia=recipe.regalia;
if(regalia && (weapon==='kit'||!Array.isArray(regalia.sheetParts??[])))throw Error('Use regalia with a baton or flail and a sheetParts list');
const blocks=trimmings(recipe.tubes,regalia ? regalia.sheetParts??[] : undefined,regalia?.style);
for(const id of recipe.darken??[])blocks[id]=blacken(blocks[id]);
if(weapon==='baton')for(const id of ['link','weight','spark'])delete blocks[id];
for(const name of Object.keys(blocks))parts[name]={...(parts[name]??{}),block:name+'.sand'};
if(regalia){
 for(const [name,motif] of Object.entries(regalia.motifs??{})){
  if(!Object.hasOwn(parts,name))throw Error('Unknown ornament carrier '+name);
  parts[name].adorn={motif,stylize:regalia.stylize};
 }
 parts.hood.lights=[[.385,.46,.047,.014],[.615,.46,.047,.014]];
}
const reference={performanceRig:{stances,attacks},finish:'ebon',version:1,title:'Svothrir · The First Praetor',height:2510,center:[164,1080,0],origin:[0,1100,0],motion:'biped',parts,rig,
 sheets:[{file:'armor.png',columns:3,rows:3,pixels:418,gutter:3,style:'Weathered pale silver, old gold and coal-black velvet. Gothic eclipse knight.',cards}]};
if(weapon==='baton')reference.center[0]=0;
if(regalia?.style==="reed")reference.finish="armory";
if(recipe.title)reference.title=recipe.title;
if(weapon==='kit'){
 delete reference.sheets;
 reference.finish=recipe.finish;
 reference.center=recipe.center;
 reference.height=recipe.height;
 reference.performanceRig={authoredOnly:true,stances:recipe.stances,attacks:recipe.attacks??{}};
 for(const [id,part,parent,at,offset,angles] of recipe.mounts)
  mount(id,part,parent,at,offset,undefined,0,angles,[0,0,260],{layer:2});
 // Reuse a mold for each distinct length, with pivots along the belt ellipse.
 if(recipe.fringe){
  const {radii:[rx,rz],lengths,width,crop,spacing}=recipe.fringe;
  for(let i=0;i<2*lengths.length;i++){
   const angle=i*Math.PI/lengths.length,x=Math.sin(angle),z=Math.cos(angle);
   const length=lengths[i%lengths.length],part='tab'+length;
   recipe.plates[part]=[crop,[width,length,15],spacing,'leather'];
   mount('strip'+i,part,'waist',[rx*x,-28,rz*z],[0,-length/2,0],undefined,0,
    [-4-9*x*x,angle*180/Math.PI,0],[200*x,0,200*z],{layer:2,hem:{width,clearance:recipe.fringe.clearance}});
  }
 }
 reference.rig=rig.filter(n=>!recipe.omit.includes(n.id));
 for(const n of reference.rig)Object.assign(n,recipe.adjust[n.id]);
 for(const [id,[crop,size,spacing,material,rearTone]] of Object.entries(recipe.plates)){
  parts[id]={front:{file:recipe.sources?.[id]??recipe.atlas,crop},size,spacing,material,rearTone,gilded:material!=='velvet',ember:id==='hood'};
  if(recipe.reverse?.[id])parts[id].back={file:recipe.atlas,crop:recipe.reverse[id]};
  if(recipe.lights?.[id])parts[id].lights=recipe.lights[id];
  if(recipe.profiles?.[id])parts[id].side={file:recipe.profiles[id]};
 }
 const active=new Set(reference.rig.map(n=>n.part));
 for(const id of Object.keys(parts))if(!active.has(id)){delete parts[id];delete blocks[id]}
}
const {plan,scales}=fitHarness(reference,recipe.body);
for(const [id,bytes] of Object.entries(blocks)){
 writeFileSync(resolve(dir,parts[id].block),fitBlock(bytes,scales.get(id)??[1,1,1]));
}
writeFileSync(resolve(dir,'first.json'),JSON.stringify(plan,null,2));
