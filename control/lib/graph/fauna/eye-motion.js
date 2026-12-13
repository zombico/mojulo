import { add, sub, mul, norm, dot, unit, mv, mm, rotX, rotZ } from './vec.js';

// Fit the paired lid edges of a ring head or a cat's inset eye cup.
// The cat cup is part of the skull. Locate its rim by the material boundary,
// independent of the number of skull, whisker or stripe vertices before it.
function sockets(mesh) {
  const ids = new Map(mesh.pointIds.map((id,i) => [id,i]));
  const v = mesh.vertices, cat = !!mesh.parts.headMesh;
  const tags = new Map();
  if (cat) mesh.faces.forEach((tri,i) => {
    if (mesh.provenance[tri[0]].part !== 'headMesh') return;
    for (const k of tri) {
      if (!tags.has(k)) tags.set(k,new Set());
      tags.get(k).add(mesh.groups[i]);
    }
  });
  const sockets = [];
  for (const side of ['R','L']) {
    const sign = side === 'R' ? 1 : -1;
    let edge, ball, rim, axis, center;
    if (cat) {
      const onSide = [...tags.keys()].filter(i => v[i][0]*sign>0);
      edge = onSide.filter(i => tags.get(i).has('Rim') && tags.get(i).has('Eyes')).sort((a,b)=>a-b);
      if (edge.length !== 20) return [];
      // One complete dark border outside the iris.
      rim = edge.map(i => i-20);
      if (!rim.every(i=>tags.get(i)?.has('Rim'))) return [];
      ball = onSide.filter(i => ['IrisGold','Pupil','Glint'].some(g=>tags.get(i).has(g)));
      axis = unit([sign*.33,1,0]);
    } else {
      edge = Array.from({length:20},(_,i)=>ids.get('surround'+side+'/a'+i+'.s0'));
      if (edge.some(i=>i===undefined)) return [];
      const front = v[ids.get('eye'+side+'/tip')], back = v[ids.get('eye'+side+'/back')];
      if (!front || !back) return [];
      center = mul(add(front,back),.5);
      axis = unit(sub(front,back));
      ball = mesh.provenance.flatMap(({part},i) => part==='eye'+side || part==='catch'+side ? [i] : []);
    }
    const half = norm(sub(v[edge[5]],v[edge[15]]))*.5;
    if (!half || !ball.length) return [];
    center ??= sub(mul(add(v[edge[5]],v[edge[15]]),.5),mul(axis,half));
    const targets = [];
    for (let k=1;k<10;k++) {
      const up = v[edge[k]], low = v[edge[20-k]], gap = sub(up,low);
      // The upper lid travels farther. Lift the seam clear of the cornea.
      const seam = add(add(low,mul(gap,.4)),mul(axis,norm(gap)*(cat?.22:.075)));
      for (const j of [k,20-k]) {
        const delta = sub(seam,v[edge[j]]);
        targets.push([edge[j],delta]);
        if (cat) targets.push([rim[j],mul(delta,1.02)]);
        else for (const [s,w] of [[1,.91],[2,.44],[7,.44],[8,.91],[9,1]]) {
          const i = ids.get('surround'+side+'/a'+j+'.s'+s);
          if (i!==undefined) targets.push([i,mul(delta,w)]);
        }
      }
    }
    sockets.push({side,axis,center,ball,half,targets,cat,rim});
  }
  return sockets;
}

function expression(loop,t,keys,attention) {
  if (!loop) return [0,0,0];
  if (loop==='sleep') return [1,0,0];
  const alert = loop==='alert', rest = loop==='relax';
  const peak = Math.round(keys*(alert?.81:.625))/keys;
  const blink = Math.max(0,1-Math.abs(t-peak)/(t<peak?.045:.088));
  const open = alert ? -.055 : rest ? .17 : .1;
  const glance = Math.tanh(5*Math.sin(2*Math.PI*t));
  return [open+(1-open)*blink,alert && attention ? attention(t).gaze : glance*(alert?.22:rest?.14:.045),alert?.07:rest?-.025:-.15];
}

export function eyeMotion(mesh,rig,behaviors,attention) {
  if (!behaviors.length) return rig;
  const eyes = sockets(mesh);
  if (!eyes.length) return rig;
  const bones = [...rig.bones], head = bones.find(b=>b.id==='head');
  const {joints,weights,dominant} = rig.skin;
  // Four translations span every lid displacement. Barycentric weights
  // reproduce each fitted target using standard four-influence GLB skinning.
  const axes = [[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]];
  const span = 2*Math.max(...eyes.flatMap(e=>e.targets.map(([,d])=>norm(d))));
  const base = bones.length;
  axes.forEach((a,i)=>bones.push({id:'face.lid'+i,head:head.head,tail:add(head.head,mul(a,span))}));
  for (const eye of eyes) {
    const j = bones.length;
    bones.push({id:'face.eye'+eye.side,head:eye.center,tail:add(eye.center,mul(eye.axis,eye.half))});
    for (const i of eye.ball) {
      joints[i]=[j,0,0,0]; weights[i]=[1,0,0,0]; dominant[i]=j;
    }
    for (const [i,d] of eye.targets) {
      joints[i]=axes.map((_,k)=>base+k);
      weights[i]=axes.map(a=>(1+dot(a,d)/span)/4);
      dominant[i]=base+weights[i].indexOf(Math.max(...weights[i]));
    }
  }
  // The outer band of the cat cup becomes the moving skin. Keep only
  // the thin inner band dark so a closed lid reads as a line.
  const outer = new Set(eyes.flatMap(e=>e.rim?.map(i=>i-20) ?? []));
  const groups = outer.size ? mesh.groups.map((g,i)=>
    g==='Rim' && mesh.faces[i].some(k=>outer.has(k)) ? 'Skull' : g) : mesh.groups;
  return { bones,skin:rig.skin,groups,pose(f,loop,t,keys=24) {
    const out=rig.pose(f,loop,t), p=out.head;
    const [close,yaw,pitch]=expression(loop,t,keys,attention);
    axes.forEach((a,i)=>{
      out['face.lid'+i]={head:add(p.head,mv(p.m,mul(a,span*close))),m:p.m};
    });
    for (const e of eyes) {
      const retract=mul(e.axis,-(Math.max(0,close)**2)*e.half*(e.cat?1.18:.69));
      out['face.eye'+e.side]={
        head:add(p.head,mv(p.m,add(sub(e.center,head.head),retract))),
        m:mm(p.m,mm(rotZ(-yaw*(1-close)),rotX(pitch*(1-close)))),
      };
    }
    return out;
  }};
}
