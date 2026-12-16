import {registerMojuloLoader} from '../register-loader.mjs';
import {writeFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
await registerMojuloLoader();
const {heroRecord,expandLayeredManifest}=await import('@/lib/mcp/tools/layered.js');
const {compileLayered}=await import('@/lib/graph/polygonizer/station-loft.js');
const {validateRig,bindLayered,rigNodesAt,boneFrames}=await import('@/lib/graph/polygonizer/station-loft-rig.js');
const {GESTURE_PRESETS}=await import('@/lib/graph/polygonizer/hero-gesture.js');
const {actScene,placeOn}=await import('@/lib/graph/actor/scene.js');
const {actBody,poseAt}=await import('@/lib/graph/actor/body.js');
const {standOf}=await import('@/lib/graph/actor/gestures.js');
const {filmOfOrder}=await import('@/lib/graph/film/order.js');
const {sandPage}=await import('@/lib/graph/face-acting/sand.js');
const film=filmOfOrder({title:'First light',cast:{lin:'sk_lin'},events:[{id:'entry',notes:'Lin enters and finds the light.',script:'Lin crosses to window.\nLin turns to lens.\nLin waits 0.45 seconds.\nLIN (hopeful): Look up. The lights are back.\nLin waits 0.7 seconds.'}]});
const scene=film.scenes[0];
scene.marks={door:[-1.64,-2.1],window:[0,0],lens:[0,3]};
scene.cast.lin.mark='door';
const actor=actScene(scene).actors.lin;
const hero=heroRecord({cast:'female',head:'landmark',gesture:'relaxed',outfit:{type:'outfit',style:'casual',language:{head:false}}});
const {recipe}=expandLayeredManifest({kind:'layered',hero});
const mesh=compileLayered(recipe),R=validateRig(recipe.rig),skin=bindLayered(mesh,recipe,R);
const body=actBody(actor.read,{R,base:standOf(R,GESTURE_PRESETS.relaxed.female),walks:actor.walks,pole:'female'});
const {captionCues}=await import('@/lib/graph/persona/captions.js');
const {html}=sandPage({hero:{perform:{entry:{beats:actor.read.beats,seconds:actor.read.seconds,seed:1}}}},{portrait:'lin',take:'entry'});
const pack=a=>deflateSync(Buffer.from(a.buffer)).toString('base64');
const indices=[],colors=[],used=new Map(),pos=[],weights=[],joints=[];
for(let j=0;j<mesh.faces.length;j++){
 const face=mesh.faces[j],part=mesh.provenance[face[0]].part;
 const b=recipe.parts[part].bind, bone=typeof b==='string'?b:b?.bone;
 const group=mesh.groups[j];
 // This cast stores its old facial features as unbound details.
 if(!bone||bone==='head'||bone==='jaw')continue;
 const hex=({Skin:"#c08a71",Top:"#3a656b",TopFold:"#32565e",Bottom:"#353843"})[group]||recipe.palette[group]||recipe.parts[part].tint||'#999999';
 for(const i of face){
   const key=i+'/'+hex;
   if(!used.has(key)){
     used.set(key,used.size);
     pos.push(...mesh.vertices[i]);weights.push(...skin.weights[i]);joints.push(...skin.joints[i]);
     const c=parseInt(hex.slice(1),16);colors.push(c>>16,c>>8&255,c&255);
   }
   indices.push(used.get(key));
 }
}
const hz=24,keys=[],roots=[];
for(let j=0;j<=Math.ceil(actor.read.seconds*hz);j++){
 const t=Math.min(j/hz,actor.read.seconds),pose=poseAt(body,t);
 const {nodes}=rigNodesAt(R,pose),frames=boneFrames(R,R.joints,nodes);
 const root=placeOn(actor.root,t);
 roots.push([root.x,root.y,root.yaw,...nodes.headBase]);
 for(const f of frames)for(let k=0;k<3;k++){
   const row=f.m[k];
   keys.push(...row,f.head[k]-row.reduce((n,x,l)=>n+x*f.restHead[l],0));
 }
}
const data={hz,roots,bones:R.bones.length,pos:pack(new Float32Array(pos)),indices:pack(new Uint32Array(indices)),colors:pack(new Uint8Array(colors)),weights:pack(new Float32Array(weights)),joints:pack(new Uint16Array(joints)),keys:pack(new Float32Array(keys)),cues:captionCues(actor.read)};
const {rehearsalPage}=await import('./rehearsal-page.mjs');
writeFileSync(process.argv[2]||'Lin.html',rehearsalPage(html,data));
