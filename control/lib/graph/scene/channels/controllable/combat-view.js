import {mountWake} from '../../../rupa/wake.js';
import {vayoEnvelope} from '../../../rupa/vayo.js';
import {deckWake} from './deck-wake.js';
import {mountFeedback,contactSound,contactFeedback} from '../../../rupa/contact-feedback.js';
import {contactMatter, contactResponse, sampleContact} from '../../../rupa/contact.js';
import { actionSample } from './pilot-action.js';
import { bindTails, stepTails, poseTails, mountTails } from './tail-motion.js';
import { mountStride, strideSample } from './pilot-motion.js';
import { mountVisor } from '../../../headgear/orbit.js';
import { mountSparks, bladeContact, sparkFan } from './spark-view.js';
import { mountImpact } from './impact-view.js';
import { mountPower } from './power-view.js';

// Presentation only. Timings follow the simulation clock, including hitstop.
// Render after the rig writes fresh local matrices, before blade sampling.
export function combatPose(e, now) {
  const shot = e.rule.buster && e.lastShot;
  const age = shot ? now - shot.t : Infinity;
  const pulse = (delay, span) => {
    const t = (age - delay) / span;
    return t >= 0 && t < 1 ? Math.sin(Math.PI * Math.sqrt(t)) * (1-t) : 0;
  };
  const gain = shot?.charged ? 1 : .38;
  const cut = e.mvMove && e.swingT != null ? e.swingT : 0;
  const weight = e.mvRole === 'finisher' ? 1.45 : 1;
  const swing = cut < .24 ? -.065*Math.sin(Math.PI*cut/.24) : .115*Math.sin(Math.PI*(cut-.24)/.76);
  const dash = e.dashT > 0 && e.dashLen > 0 ? Math.sin(Math.PI*e.dashT/e.dashLen) : 0;
  const hit = now - (e.hitFlash ?? -1);
  return {
    kick: gain*pulse(0,.16),
    lean: gain*.15*pulse(.025,.22) - weight*swing - .17*dash +
      (hit >= 0 && hit < .18 ? .14*Math.sin(hit*Math.PI/.18) : 0),
  };
}

// Other enemy rigs keep their own art direction.
export function robotRim(e) {
  return e.team==='foes' && /^(foe-(patrol|gunner|spring|rammer|bulldozer|bunker|wasp|gnat)|mini-bulwark|boss-drake)$/.test(e.body?.figure);
}

export function mountCombat(THREE, scene, world, pose, makeSparks, contact, fan, visor, stride, tails, power, isRobot, feedback, wake, matter, solve, sample) {
  const pilots = new Map(), machines=new Set();
  for (const e of world.entities) {
    if (isRobot(e)) machines.add(e.body.figure);
    const r = e.pilotRule || e.rule;
    if (!e.pilotable || !e.body?.figure || !(r.buster || r.moveset && r.strikeFx)) continue;
    pilots.set(e.body.figure, r.buster ? (r.crush ? 0xbaa6ff : 0x78ffb8) : (r.starSaber ? 0xed95ff : 0x69fff7));
  }
  // Use the existing cel normals, including the rig's smoothed armour edges.
  // Preserve charge, held-object discard, face tones and Galaxy Gear shading.
  function light(mesh, figure) {
    const m = mesh.material, metal=machines.has(figure), color = metal ? 0x9cdcff : pilots.get(figure);
    if (!m.userData.cel || !color) return false;
    const prev=m.onBeforeCompile, key=m.customProgramCacheKey;
    m.onBeforeCompile=function(shader, renderer) {
      prev.call(this,shader,renderer);
      shader.uniforms.uEdgeTint={value:new THREE.Color(color)};
      shader.fragmentShader='uniform vec3 uEdgeTint;\n'+shader.fragmentShader.replace(
        'if (uToonCharge.a > 0.0)', `
        float edge = 1.0-abs(dot(toonN,normalize(cameraPosition-vToonW)));
        float sky = smoothstep(-0.55,0.8,toonN.z);
        ${metal ? `
        float bevel = smoothstep(0.46,0.98,edge);
        vec3 reflection = mix(vec3(0.064,0.024,0.012),uEdgeTint*0.41,sky);
        diffuseColor.rgb += reflection*bevel + vec3(0.032,0.048,0.073)*sky*sky*toonLit*edge;` : `
        diffuseColor.rgb *= 1.13;
        diffuseColor.rgb += (uEdgeTint * (0.24 + sky * 0.67) + vec3(0.14*sky))
          * smoothstep(0.24,0.92,edge) * (1.0-0.85*vToonFace);`}
        if (uToonCharge.a > 0.0)`);
    };
    m.customProgramCacheKey=function(){ return key.call(this)+(metal?'|robot-rim':'|arcade-rim'); };
    return true;
  }

  const bend=new THREE.Matrix4(), pivot=new THREE.Matrix4(), push=new THREE.Matrix4();
  function applyPose(e,rig) {
    const {kick,lean}=pose(e,world.time);
    if (!kick && !lean) return;
    const waist=(rig.fig.figH || 1.67)*.52;
    bend.makeTranslation(0,0,waist).multiply(pivot.makeRotationX(lean)).multiply(push.makeTranslation(0,0,-waist));
    for (let i=0;i<rig.boneMeshes.length;i++) {
      const part=rig.boneMeshes[i], id=rig.fig.bones[i].id;
      if (!part || /^(pelvis|thigh|hip|knee|shank|foot|toes)/.test(id)) continue;
      part.matrix.premultiply(bend);
      if (kick && id.endsWith('R')) {
        const travel=/^(clavicle|shoulder|upperArm)/.test(id) ? .035 : .105;
        part.matrix.elements[13]-=travel*kick;
      }
      part.matrixWorldNeedsUpdate=true;
    }
  }

  // Two frozen poses. Share the rig's geometry and never copy its children,
  // outline hulls or anchors. Exclude the hand's sheathed blade triangles.
  // A blended hip has a transform-only bone in boneMeshes. Freeze its
  // actual vertices at dash cadence so the afterimage keeps both legs.
  const ghosts=[], vertex=new THREE.Vector3();
  let lastEcho=-1, actor=null;
  function echo(e,m,rig,color) {
    const now=world.time;
    if (actor!==m) {
      for (const g of ghosts) { scene.remove(g.root); g.mat.dispose();
        for (const [src,copy] of g.pairs) if (copy.geometry!==src.geometry) copy.geometry.dispose(); }
      ghosts.length=0; actor=m; lastEcho=-1;
    }
    if (e.dashT>0 && now-lastEcho>=.066-.0001) {
      let g=ghosts.length===2 ? ghosts.shift() : null;
      if (!g) {
        const root=new THREE.Group();
        const mat=new THREE.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:THREE.DoubleSide});
        const pairs=[];
        for (const [i,src] of rig.boneMeshes.entries()) {
          if (!src?.isMesh || /^(thumb|index|middle|ring|little|pinky)/.test(rig.fig.bones[i].id)) continue;
          const moving=rig.fig.tailLocks && rig.fig.bones[i].id==='head';
          const geo=moving ? new THREE.BufferGeometry() : src.geometry;
          if (moving) geo.setAttribute('position',src.geometry.attributes.position.clone());
          const copy=new THREE.Mesh(geo,mat);
          copy.matrixAutoUpdate=false; copy.raycast=()=>{};
          pairs.push([src,copy,!!rig.fig.parts[i]?.heldM]); root.add(copy);
        }
        for (const src of m.children) {
          if (!src.isSkinnedMesh) continue;
          const geo=new THREE.BufferGeometry();
          geo.setAttribute('position',src.geometry.attributes.position.clone());
          if (src.geometry.index) geo.setIndex(src.geometry.index.clone());
          const copy=new THREE.Mesh(geo,mat);
          copy.matrixAutoUpdate=false; copy.frustumCulled=false; copy.raycast=()=>{};
          pairs.push([src,copy,false]); root.add(copy);
        }
        scene.add(root); g={root,mat,pairs};
      }
      m.updateMatrixWorld(true);
      for (const [src,copy,held] of g.pairs) {
        if (src.isSkinnedMesh) {
          const dst=copy.geometry.attributes.position;
          for (let i=0;i<dst.count;i++) {
            vertex.fromBufferAttribute(src.geometry.attributes.position,i);
            src.applyBoneTransform(i,vertex);
            dst.setXYZ(i,vertex.x,vertex.y,vertex.z);
          }
          dst.needsUpdate=true;
        }
        if (!src.isSkinnedMesh && copy.geometry!==src.geometry) {
          const [lo,hi]=rig.fig.parts[rig.fig.bones.findIndex(b=>b.id==='head')].ranges.hair;
          const dst=copy.geometry.attributes.position;
          dst.array.set(src.geometry.attributes.position.array.subarray(lo*9,hi*9),lo*9);
          dst.needsUpdate=true;
        }
        copy.visible=src.visible && !(held && !e.saberOut);
        copy.matrix.copy(src.matrixWorld); copy.matrixWorldNeedsUpdate=true;
      }
      g.born=lastEcho=now;
      ghosts.push(g);
    }
    for (const g of ghosts) {
      const t=(now-g.born)/.17;
      g.root.visible=t<1 && m.visible && !e.gone && !e.downed;
      g.mat.opacity=.31*Math.max(0,1-t);
    }
  }

  // A single dynamic batch for all wakes, impact rays and debris. The bright
  // centre and tinted outside retain their colour over a light sky.
  const geometry=new THREE.BufferGeometry(), capacity=4096;
  const pos=new THREE.BufferAttribute(new Float32Array(capacity*3),3);
  const rgb=new THREE.BufferAttribute(new Float32Array(capacity*3),3);
  geometry.setAttribute('position',pos); geometry.setAttribute('color',rgb);
  const fx=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true,depthWrite:false,transparent:true}));
  fx.renderOrder=5; fx.frustumCulled=false; fx.raycast=()=>{}; fx.visible=false; scene.add(fx);
  let count=0;
  const tint=new THREE.Color();
  function streak(x,y,z,dy,dz,r,color) {
    if (count+6>capacity) return;
    const k=r/(Math.hypot(dy,dz)||1), a=-dz*k, b=dy*k;
    tint.setHex(color);
    for (const sign of [-1,1]) {
      pos.setXYZ(count,x,y,z); pos.setXYZ(count+1,x,y+dy*.34+a*sign,z+dz*.34+b*sign);
      pos.setXYZ(count+2,x,y+dy,z+dz);
      rgb.setXYZ(count++,1,1,.96);
      for (let j=0;j<2;j++) rgb.setXYZ(count++,tint.r,tint.g,tint.b);
    }
  }
  const sparks=makeSparks(world,streak,contact,fan,{table:matter,solve,sample,accept(hit){
    feedback.accept(hit);
    wake.pulse([.35,hit.y+.05*hit.ny,hit.z+.05*hit.nz],hit.response.intensity);
  }});
  // Damage is local to each articulated plate. A shared uniform per rig
  // drives the brief rim flash, then cools to scorched seams as HP falls.
  const heat=new WeakMap();
  function armour(rig,health,age) {
    if (!rig) return;
    let state=heat.get(rig);
    if (!state) {
      state={value:new THREE.Vector2()};
      heat.set(rig,state);
      for (const part of rig.boneMeshes) {
        const m=part?.material;
        if (!m?.isMeshBasicMaterial) continue;
        const prev=m.onBeforeCompile, key=m.customProgramCacheKey;
        m.onBeforeCompile=function(sh,r) {
          prev.call(this,sh,r);
          sh.uniforms.uDamage=state;
          sh.vertexShader='varying vec3 vPlate;\n'+sh.vertexShader.replace(
            '#include <begin_vertex>', '#include <begin_vertex>\nvPlate=position;');
          sh.fragmentShader='varying vec3 vPlate; uniform vec2 uDamage;\n'+sh.fragmentShader.replace(
            '#include <opaque_fragment>', `
            if (uDamage.x>0.0) {
              vec2 p=vec2(vPlate.x+vPlate.y,vPlate.z);
              float seam=abs(fract(2.4*p.y+1.28*p.x+0.19*abs(fract(8.0*p.x)-0.5)+0.14)-0.5);
              float burn=1.0-smoothstep(0.02,0.17,seam);
              float ember=1.0-smoothstep(0.008,0.038,seam);
              outgoingLight=outgoingLight*(1.0-uDamage.x*(0.18+0.76*burn))
                +uDamage.x*vec3(1.35,0.16,0.008)*ember;
            }
            outgoingLight=mix(outgoingLight,vec3(1.0,0.54,0.2),uDamage.y);
            #include <opaque_fragment>`);
        };
        m.customProgramCacheKey=function(){return key.call(this)+'|plate-heat';};
        m.needsUpdate=true;
      }
    }
    state.value.set(Math.min(1,Math.max(0,(.85-health)*1.65)),age>=0 ? .64*Math.max(0,1-age/.125) : 0);
  }
  const hits=new WeakMap(), bursts=[];
  const shoes=new WeakMap();
  // Contacts use the same streak budget as deck wiring and blade scrapes.
  function footwork(e,now) {
    const [x,y,z]=e.transform.pos;
    let s=shoes.get(e);
    if (!s || now-s.t>.2 || now<s.t || Math.abs(y-s.y)>2) {
      s={y,t:now,v:0,next:now};
      shoes.set(e,s);
    }
    if (now>s.t) {
      const v=(y-s.y)/(now-s.t);
      const wall=e.cling && !e.grounded;
      if(e.grounded && s.vz < -4) wake.pulse([x,y,z+.05],-s.vz/13);
      const kick=e.kickT>0 && !s.kicking;
      const skid=e.grounded && !e.dashT && Math.abs(s.v)>3 && Math.abs(v)<3;
      if (kick || skid || (wall && now>=s.next)) {
        const sign=skid ? -Math.sign(s.v) : Math.sign(e.wallN?.[1] || e.cling?.[1] || 1);
        if (skid) sparks.burst(x+.3,y-sign*.14,z+.035,0,1,0,-s.v);
        else sparks.burst(x+.3,y-sign*(e.rule.collideRadius || .3),z+.24,sign,0,
          kick ? Math.abs(v) : 0,-sign*(e.vel?.[2] || 0),'steel',kick?'kick':'slide');
        s.next=now+.105;
      }
      Object.assign(s,{v,t:now,y,vz:e.vel?.[2],kicking:e.kickT>0});
    }
  }
  function tick(bodies) {
    const now=world.time, e=world.byId[world.pilotId], m=e && bodies[e.id];
    const rig=m?.userData.rigFig, color=pilots.get(e?.body?.figure);
    count=0; fx.visible=false;
    if (power) power(e);
    if (!rig || !color) { for (const g of ghosts) g.root.visible=false; return; }
    if (rig.fig.flightVisor && !rig.visor) visor(THREE,rig);
    if (!e.downed && !e.gone) {
      if (rig.fig.hipSkin) footwork(e,now);
      stride(e,rig,now,feedback.read()); applyPose(e,rig);
    }
    if (e.crush?.on) {
      const u=e.crush.t/(e.rule.crush.seconds || 1.6);
      m.position.z+=.38*Math.sin(Math.PI*u);
    }
    tails(rig,e,now);
    echo(e,m,rig,color);
    if (e.dashT > 0 && !e.gone && !e.downed) {
      const [x,y,z]=e.transform.pos;
      const dir=Math.sign(e.vel[1]), k=Math.min(1,Math.abs(e.vel[1])/9);
      for (let i=0;i<3;i++) {
        const phase=(now*5+i*.31)%1;
        streak(x-.18,y-dir*(.16+.45*phase),z+.24+i*.44,-dir*k*(1.8-phase),0,.027*k,color);
      }
    }
    for (const p of world.projectiles || []) {
      if (p.owner!==e.id || p.busterLv==null) continue;
      const [x,y,z]=p.pos, r=p.fxScale, dir=Math.sign(p.vel[1]);
      const len=Math.min((now-p.born)*Math.abs(p.vel[1]),.54+r*3.4);
      if (len<=0) continue;
      for (const sign of [-1,1]) {
        const wave=sign*r*.8*Math.cos((now-p.born)*32);
        streak(x+r,y,z+wave,-len*dir,-wave*1.6,.017+r*.12,p.galaxy ? 0xbb83ff : p.fxColor);
      }
    }
    const shot=e.rule.buster && e.lastShot;
    if (shot?.from && now-shot.t<.095) {
      const [x,y,z]=shot.from, k=(1-(now-shot.t)/.095)*(shot.charged ? .55 : .26);
      for (let j=0;j<6;j++) streak(x+.15,y,z,k*Math.cos(j*1.047),k*Math.sin(j*1.047),k*.16,color);
    }
    for (const target of world.entities) {
      if (target.team!=='foes' && target!==e) continue;
      const stamp=target.hitFlash, hp=target.body.hp;
      const [x,y,z]=target.transform.pos, mid=z+(target.body.egg?.cz || .8);
      const side=target===e ? 1 : Math.sign(e.transform.pos[1]-y) || -1;
      const heavy=target.downed || hp<=0;
      if (target!==e && target.hpMax>0 && !target.gone && bodies[target.id]?.visible)
        armour(bodies[target.id].userData.rigFig,hp/target.hpMax,stamp>=0 ? now-stamp : -1);
      if (stamp>=0 && now>=stamp && now-stamp<.1 && hits.get(target)!==stamp) {
        hits.set(target,stamp);
        bursts.push({x:x+.68,y:y+side*.18,z:mid,born:stamp,side,heavy});
        if (bursts.length>12) bursts.shift();
      }
      // Hot fragments spill from damaged armour, faster below quarter HP.
      if (!heavy && !target.gone && !target.dormant && hp>0 && hp<=target.hpMax*.5 &&
          Math.abs(y-e.transform.pos[1])<14 && bodies[target.id]?.visible) {
        const period=hp<=target.hpMax*.25 ? .64 : 1.32;
        const age=(now+target.id.length*.17)%period;
        fan(streak,x+.65,y+.17,mid+.18,1.1,age,Math.floor((now-age)*1000),'fault');
      }
    }
    for (let i=bursts.length-1;i>=0;i--) {
      const h=bursts[i], age=now-h.born;
      if (age<0 || age>=.42) { bursts.splice(i,1); continue; }
      const angle=h.side>0 ? .38 : Math.PI-.38;
      fan(streak,h.x,h.y,h.z,angle,age,h.born*1000,'hit');
      if (h.heavy) fan(streak,h.x,h.y,h.z,Math.PI-angle,age,73+h.born*1000,'hit');
      else if (age>.085) fan(streak,h.x,h.y,h.z,angle,age-.085,93+h.born*1000,'fault');
    }
  }
  function finish(terminals=[]) {
    sparks.draw(terminals);
    wake.draw();
    if (count) {
      geometry.setDrawRange(0,count); pos.needsUpdate=rgb.needsUpdate=true; fx.visible=true;
    }
  }
  return {light,tick,power,pulse:wake.pulse,lights:feedback.lights,shift:feedback.shift,blade:sparks.blade,finish};
}

export function combatViewScript(powered=false) {
  const tails='('+mountTails.toString()+')('+[bindTails,stepTails,poseTails].map(fn=>fn.toString()).join(', ')+')';
  const extra=powered ? ', ('+mountPower.toString()+')(THREE, scene, __world)' : '';
  const feedback='('+mountFeedback.toString()+')(__world,'+contactFeedback.toString()+','+contactSound.toString()+
    ',()=>typeof __beatsEng!=="undefined" && __beatsEng && !__beatsMuted ? __beatsEng.master : null,window.matchMedia?.("(prefers-reduced-motion: reduce)"))';
  const wake='('+deckWake.toString()+')'+'(THREE,scene,__world,'+mountWake.toString()+','+vayoEnvelope.toString()+',window.matchMedia?.("(prefers-reduced-motion: reduce)"))';
  return 'const contactMatter='+JSON.stringify(contactMatter)+';\n'+contactResponse.toString()+'\n'+sampleContact.toString()+'\nconst __mountImpact = '+mountImpact.toString()+';\nconst __combat = ('+mountCombat.toString()+')(THREE, scene, __world, '+[combatPose,mountSparks,bladeContact,sparkFan,mountVisor].map(fn=>fn.toString()).join(', ')+ ', ('+mountStride.toString()+')(THREE, '+strideSample.toString()+', '+actionSample.toString()+', __world), '+tails+(extra || ', undefined')+', '+robotRim.toString()+', '+feedback+', '+wake+', contactMatter, contactResponse, sampleContact);\n';
}
