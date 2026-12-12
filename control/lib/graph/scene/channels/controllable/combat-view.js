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

export function mountCombat(THREE, scene, world, pose, power) {
  const pilots = new Map();
  for (const e of world.entities) {
    const r = e.pilotRule || e.rule;
    if (!e.pilotable || !e.body?.figure || !(r.buster || r.moveset && r.strikeFx)) continue;
    pilots.set(e.body.figure, r.buster ? (r.crush ? 0xbaa6ff : 0x78ffb8) : (r.starSaber ? 0xed95ff : 0x69fff7));
  }
  // Use the existing cel normals, including the rig's smoothed armour edges.
  // Preserve charge, held-object discard, face tones and Galaxy Gear shading.
  function light(mesh, figure) {
    const m = mesh.material, color = pilots.get(figure);
    if (!m.userData.cel || !color) return false;
    const prev=m.onBeforeCompile, key=m.customProgramCacheKey;
    m.onBeforeCompile=function(shader, renderer) {
      prev.call(this,shader,renderer);
      shader.uniforms.uEdgeTint={value:new THREE.Color(color)};
      shader.fragmentShader='uniform vec3 uEdgeTint;\n'+shader.fragmentShader.replace(
        'if (uToonCharge.a > 0.0)', `
        float edge = 1.0-abs(dot(toonN,normalize(cameraPosition-vToonW)));
        float sky = smoothstep(-0.55,0.8,toonN.z);
        diffuseColor.rgb *= 1.13;
        diffuseColor.rgb += (uEdgeTint * (0.24 + sky * 0.67) + vec3(0.14*sky))
          * smoothstep(0.24,0.92,edge) * (1.0-0.85*vToonFace);
        if (uToonCharge.a > 0.0)`);
    };
    m.customProgramCacheKey=function(){ return key.call(this)+'|arcade-rim'; };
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
  const ghosts=[];
  let lastEcho=-1, actor=null;
  function echo(e,m,rig,color) {
    const now=world.time;
    if (actor!==m) {
      for (const g of ghosts) { scene.remove(g.root); g.mat.dispose(); }
      ghosts.length=0; actor=m; lastEcho=-1;
    }
    if (e.dashT>0 && now-lastEcho>=.066-.0001) {
      let g=ghosts.length===2 ? ghosts.shift() : null;
      if (!g) {
        const root=new THREE.Group();
        const mat=new THREE.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:THREE.DoubleSide});
        const pairs=[];
        for (const [i,src] of rig.boneMeshes.entries()) {
          if (!src || /^(thumb|index|middle|ring|little|pinky)/.test(rig.fig.bones[i].id)) continue;
          const copy=new THREE.Mesh(src.geometry,mat);
          copy.matrixAutoUpdate=false; copy.raycast=()=>{};
          pairs.push([src,copy,!!rig.fig.parts[i]?.heldM]); root.add(copy);
        }
        scene.add(root); g={root,mat,pairs};
      }
      m.updateMatrixWorld(true);
      for (const [src,copy,held] of g.pairs) {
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
  const hits=new Map(), bursts=[];
  function tick(bodies) {
    const now=world.time, e=world.byId[world.pilotId], m=e && bodies[e.id];
    const rig=m?.userData.rigFig, color=pilots.get(e?.body?.figure);
    count=0; fx.visible=false;
    if (power) power(e);
    if (!rig || !color) { for (const g of ghosts) g.root.visible=false; return; }
    if (!e.downed && !e.gone) applyPose(e,rig);
    if (e.crush?.on) {
      const u=e.crush.t/(e.rule.crush.seconds || 1.6);
      m.position.z+=.38*Math.sin(Math.PI*u);
    }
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
      const stamp=target.hitFlash;
      if (!(stamp>=0) || now-stamp>.1 || hits.get(target.id)===stamp) continue;
      hits.set(target.id,stamp);
      const [,y,z]=target.transform.pos;
      bursts.push({y,z:z+(target.body.egg?.cz || .8),born:now,
        color:target===e ? 0xff6848 : color, heavy:target.downed || target.body.hp<=0});
      if (bursts.length>12) bursts.shift();
    }
    for (let i=bursts.length-1;i>=0;i--) {
      const h=bursts[i], age=now-h.born, t=age/(h.heavy ? .42 : .19);
      if (t>=1) { bursts.splice(i,1); continue; }
      for (let j=0;j<(h.heavy?18:9);j++) {
        const angle=j*2.4+.3, u=Math.cos(angle), v=Math.sin(angle);
        const reach=(.65+.19*(j%4))*(h.heavy?1.65:1);
        const d=reach*(.06+.94*Math.sqrt(t)), len=(1-t)*reach*.48;
        streak(.62,h.y+u*d,h.z+v*d-6*age*age,u*len,v*len-2*age*(1-t),(.034+.017*(j%2))*(1-t),j%3?h.color:0xffad42);
      }
    }
    if (count) {
      geometry.setDrawRange(0,count); pos.needsUpdate=rgb.needsUpdate=true; fx.visible=true;
    }
  }
  return {light,tick,power};
}

export function combatViewScript(powered=false) {
  const extra=powered ? ', ('+mountPower.toString()+')(THREE, scene, __world)' : '';
  return 'const __combat = ('+mountCombat.toString()+')(THREE, scene, __world, '+combatPose.toString()+extra+');\n';
}
