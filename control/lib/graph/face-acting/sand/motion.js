import {bodyDermis} from '../../epidermis/dermal-body.js';
import {deflateSync} from 'node:zlib';
import {actBody,poseAt,WALK_BLEND} from '../../actor/body.js';
import {standOf} from '../../actor/gestures.js';
import {actScene,placeOn} from '../../actor/scene.js';
import {captionCues} from '../../persona/captions.js';
import {validateRig,rigNodesAt,boneFrames,bindLayered} from '../../polygonizer/station-loft-rig.js';
import {compileLayered} from '../../polygonizer/station-loft.js';
import {bodyBuffers} from './body-buffers.js';
import {listeningStand,settle} from './standing.js';
import {sandPerformance} from '../sand.js';

// Follow one named actor on the scene clock. Other lines never enter the page.
export function scenePerformance(scene,who){
  if(!scene?.cast || !Object.hasOwn(scene.cast,who))throw Error('Choose sand.actor from the scene cast');
  if(scene.voice || scene.time)throw Error('Sand accepts a silent scene at normal speed');
  const take=actScene(scene);
  if(take.time)throw Error('Sand cannot play a retimed scene');
  const actor=take.actors[who],read=actor.read;
  const entry={beats:read.beats,seconds:read.seconds,seed:scene.seed??1};
  const p=sandPerformance({hero:{perform:{scene:entry}}},{take:'scene'});
  return {...p,read,cues:captionCues(read),root:actor.root,walks:actor.walks,source:'scene'};
}

export function bindBody(recipe,dials,options){
  const mesh=compileLayered(recipe,dials),R=validateRig(recipe.rig);
  const skin=bindLayered(mesh,recipe,R);
  const dermis=bodyDermis(mesh,recipe,{sex:options.sex,sand:true,page:options.surface.quality==='preview'?512:1024});
  return {rig:recipe.rig,geometry:bodyBuffers(mesh,recipe,skin,{...options,dermis})};
}

export function animateBody({rig,geometry},performance,pole){
  const R=validateRig(rig),{track,walks=[],root}=performance;
  if(track.seconds>180)throw Error('Split a full body take into shots up to 180 seconds');
  const read=performance.read??{seconds:track.seconds,body:[]};
  const body=actBody(read,{R,base:listeningStand(R,standOf),walks,pole});
  const width=Math.abs(R.joints.hipR[0]-R.joints.hipL[0]);
  const keys=[],roots=[],hz=24;
  let settled=0,unreachable=0;
  for(let j=0;j<=Math.ceil(track.seconds*hz);j++){
    const t=Math.min(j/hz,track.seconds);
    let elapsed=t,fade=1;
    for(const w of walks){
      if(t<w.start-WALK_BLEND)fade=Math.min(fade,(w.start-WALK_BLEND-t)/.65);
      else elapsed=t-w.end-WALK_BLEND;
    }
    const pose=settle(poseAt(body,t),elapsed,width,fade);
    const {nodes,report}=rigNodesAt(R,pose);
    if(elapsed>0&&pose.support==='both'){
      settled++;
      if(!Object.values(report.legs).every(l=>l.planted&&l.reach==='ok'))unreachable++;
    }
    const place=root?placeOn(root,t):{x:0,y:0,yaw:0};
    roots.push([place.x,place.y,place.yaw,...nodes.headBase]);
    for(const f of boneFrames(R,R.joints,nodes))for(let k=0;k<3;k++){
      const row=f.m[k];
      keys.push(...row,f.head[k]-row.reduce((n,x,l)=>n+x*f.restHead[l],0));
    }
  }
  if(!keys.every(Number.isFinite)||!roots.flat().every(Number.isFinite))throw Error('Invalid rig sample');
  return {...geometry,hz,roots,bones:R.bones.length,settled,unreachable,
    keys:deflateSync(Buffer.from(new Float32Array(keys).buffer)).toString('base64')};
}
