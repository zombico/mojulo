import { add, sub, mv, mm, rotX, rotY, rotZ } from './vec.js';

// These are the same pivots used by the static jawOpen dial and ear pins.
// Only allocate animation channels for features used by the selected clips.
export function expressionMotion(mesh, rig, behaviors, attention) {
  const eating = behaviors.includes('eat'), resting = behaviors.includes('relax');
  if (!eating && !resting && !attention) return rig;
  const head = rig.bones.find(b => b.id === 'head');
  const extra = [];
  const point = id => mesh.vertices[mesh.pointIds.indexOf(id)];
  const jaw = point('jaw/st0.gum') ?? point('jawCore/back');
  const { joints, weights, dominant } = rig.skin;
  function hinge(id, pivot, end, match, rotation) {
    const j = rig.bones.length+extra.length;
    extra.push({id,head:pivot,tail:end,rotation});
    for (const [i,{part}] of mesh.provenance.entries()) {
      const w = match(part,i);
      if (!w) continue;
      joints[i] = [j,rig.bones.indexOf(head),0,0];
      weights[i] = [w,1-w,0,0];
      dominant[i] = joints[i][w >= .5 ? 0 : 1];
    }
  }
  if (eating && jaw) {
    hinge('face.jaw',jaw,point('jaw/tip') ?? point('jawCore/tip'),(part,i) => {
      if (/^web[LR]$/.test(part)) {
        const points = mesh.parts[part].points;
        const top = points.back[2], bottom = points.tip[2];
        return Math.max(0,Math.min(1,(mesh.vertices[i][2]-top)/(bottom-top || 1)));
      }
      return /^(jaw|jawCore)$/.test(part) || ['jaw','jawCore'].includes(mesh.parts[part]?.pin?.parent) ? 1 : 0;
    },(loop,t) => {
      const [cycles,angle] = ({ chew:[3,8], gnaw:[2,14], crop:[2,7], nibble:[2,9], tear:[1,16], strip:[1,8], root:[2,8], tongue:[2,6], snap:[1,16], gape:[1,18] })[loop] ?? [1,0];
      return rotX(-angle*Math.PI/180*Math.sin(Math.PI*cycles*t)**2);
    });
  }
  if (resting || attention) for (const side of ['R','L']) {
    const ear = (mesh.parts['fanEar'+side] ? 'fanEar' : 'ear')+side;
    const base = point(ear+'/back');
    if (!base) continue;
    const sign = side === 'R' ? 1 : -1;
    hinge('face.ear'+side,base,point(ear+'/tip'),
      part => part === ear || part === 'earInner'+side ? 1 : 0,
      (loop,t) => {
        const aim = loop === 'alert' && attention ? attention(t).listen : 0;
        const flick = loop === 'relax' ? Math.max(0,Math.sin(2*Math.PI*(t-sign*.12)))**8 : 0;
        return mm(rotZ(-.22*aim),rotY(sign*(.16*flick+.17*Math.max(0,sign*aim))));
      });
  }
  const trunk = point('trunkR/back');
  if (trunk && (resting || attention)) {
    // Keep the root fixed. Increase influence along the curved sweep.
    hinge('face.trunk',trunk,point('trunkR/tip'),(part,i) => {
      if (part !== 'trunkR') return 0;
      const station = mesh.pointIds[i].match(/\/st(\d+)/);
      return station ? Math.min(1,(Number(station[1])/4)**1.5) : Number(mesh.pointIds[i].endsWith('/tip'));
    },(loop,t) => {
      const swing = loop === 'alert' ? .095 : loop === 'relax' ? .055 : 0;
      return mm(rotY(swing*Math.sin(2*Math.PI*t)),rotX(.45*swing*Math.sin(4*Math.PI*t)));
    });
  }
  return { bones:[...rig.bones,...extra], skin:rig.skin, pose(f,loop,t) {
    const out = rig.pose(f,loop,t), parent = out.head;
    for (const b of extra) out[b.id] = {
      head:add(parent.head,mv(parent.m,sub(b.head,head.head))),
      m:mm(parent.m,b.rotation(loop,t)),
    };
    return out;
  }};
}
