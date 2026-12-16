import {registerMojuloLoader} from '../register-loader.mjs';
import {listeningStand,settle} from './standing.mjs';
import {bodyBuffers} from './body-buffers.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
await registerMojuloLoader();
const {compileLayered}=await import('@/lib/graph/polygonizer/station-loft.js');
const {validateRig,bindLayered,rigNodesAt,boneFrames}=await import('@/lib/graph/polygonizer/station-loft-rig.js');
const {GESTURE_PRESETS}=await import('@/lib/graph/polygonizer/hero-gesture.js');
const {actScene,placeOn}=await import('@/lib/graph/actor/scene.js');
const {actBody,poseAt,WALK_BLEND}=await import('@/lib/graph/actor/body.js');
const {standOf}=await import('@/lib/graph/actor/gestures.js');
const {filmOfOrder}=await import('@/lib/graph/film/order.js');
const {sandPage}=await import('@/lib/graph/face-acting/sand.js');
const film=filmOfOrder({title:'First light',cast:{lin:'sk_lin'},events:[{id:'entry',notes:'Lin enters and finds the light.',script:'Lin crosses to window.\nLin turns to lens.\nLin waits 0.45 seconds.\nLIN (hopeful): Look up. The lights are back.\nLin waits 0.7 seconds.'}]});
const scene=film.scenes[0];
scene.marks={door:[-1.64,-2.1],window:[0,0],lens:[0,3]};
scene.cast.lin.mark='door';
const actor=actScene(scene).actors.lin;
const file=process.argv[3];
function prepared(){
  const {rig,geometry,physique}=JSON.parse(readFileSync(file,'utf8'));
  return {R:validateRig(rig),geometry,physique};
}
async function lofted(){
  const {heroRecord,expandLayeredManifest}=await import('@/lib/mcp/tools/layered.js');
  const hero=heroRecord({cast:'female',head:'landmark',gesture:'relaxed',outfit:{type:'outfit',style:'casual',language:{head:false}}});
  const {recipe}=expandLayeredManifest({kind:'layered',hero});
  const mesh=compileLayered(recipe),R=validateRig(recipe.rig),skin=bindLayered(mesh,recipe,R);
  return {R,geometry:bodyBuffers(mesh,recipe,skin)};
}
const {R,geometry,physique}=file?prepared():await lofted();
const {captionCues}=await import('@/lib/graph/persona/captions.js');
const {html}=sandPage({hero:{perform:{entry:{beats:actor.read.beats,seconds:actor.read.seconds,seed:1}}}},{portrait:'lin',take:'entry'});
const pack=a=>deflateSync(Buffer.from(a.buffer)).toString('base64');
const hz=24;
function sample(base,living=false){
  const stop=Math.max(0,...actor.walks.map(w=>w.end))+WALK_BLEND;
  const width=Math.abs(R.joints.hipR[0]-R.joints.hipL[0]);
  const body=actBody(actor.read,{R,base,walks:actor.walks,pole:'female'});
  const keys=[],roots=[];
  let planted=0,curled=0;
  for(let j=0;j<=Math.ceil(actor.read.seconds*hz);j++){
   const t=Math.min(j/hz,actor.read.seconds),acted=poseAt(body,t);
   const pose=living?settle(acted,t-stop,width):acted;
   const {nodes,report}=rigNodesAt(R,pose),frames=boneFrames(R,R.joints,nodes);
   if(living && t>stop){
     if(!Object.values(report.legs).every(leg=>leg.planted && leg.reach==='ok'))
       throw Error('Lost foot contact at '+t);
     planted++;
     if(pose.fingersL?.little>0 && pose.fingersR?.little>0)curled++;
   }
   const root=placeOn(actor.root,t);
   roots.push([root.x,root.y,root.yaw,...nodes.headBase]);
   for(const f of frames)for(let k=0;k<3;k++){
     const row=f.m[k];
     keys.push(...row,f.head[k]-row.reduce((n,x,l)=>n+x*f.restHead[l],0));
   }
  }
  if(living && !curled)throw Error("No resting hand samples");
  if(living)console.log({physique,stop,planted,curled});
  return {roots,keys:pack(new Float32Array(keys))};
}
const original=sample(standOf(R,GESTURE_PRESETS.relaxed.female));
const data={physique,hz,bones:R.bones.length,...geometry,...original,cues:captionCues(actor.read)};
if(file) Object.assign(data,sample(listeningStand(R,standOf),true),{
  originalRoots:original.roots,originalKeys:original.keys
});
const {rehearsalPage}=await import('./rehearsal-page.mjs');
writeFileSync(process.argv[2]||'Lin.html',rehearsalPage(html,data));
