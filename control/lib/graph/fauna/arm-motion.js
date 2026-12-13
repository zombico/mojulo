// Two bending sections per arm, mounted in the original head frame. Derive
// both pivots from the arm rings so a curled tip and a straight club work alike.
import { add, sub, mul, mv, mm, rotX, rotZ } from './vec.js';

export function armMotion(mesh, skin, skeleton) {
  const head = skeleton.find(b=>b.id==='head');
  const bones = [...skeleton], chains = [];
  const bound = {joints:skin.joints.slice(), weights:skin.weights.slice(), dominant:skin.dominant.slice()};
  const ids = new Map(mesh.pointIds.map((id,i)=>[id,i]));
  for (const [name,part] of Object.entries(mesh.parts)) {
    if (!/^(arm|tentacle)\d*[RL]$/.test(name)) continue;
    const rings = Object.keys(part.points).filter(id=>id.endsWith('.front'));
    const at = t => {
      const key = rings[Math.round(t*(rings.length-1))];
      return mul(add(part.points[key],part.points[key.replace(/front$/,'back')]),.5);
    };
    const a = at(.12), b = at(.56), i = bones.length;
    const root = 'curl.'+name, tip = 'curlTip.'+name;
    bones.push({id:root,head:a,tail:b},{id:tip,head:b,tail:at(1)});
    chains.push({root,tip,a,b,side:name.endsWith('R')?1:-1});
    const order = new Map(rings.map((key,j)=>[key.split('.')[0],j/(rings.length-1)]));
    for (const key of Object.keys(part.points)) {
      const vi = ids.get(key), t = order.get(key.split('.')[0]) ?? (key.endsWith('/tip')?1:0);
      if (t===0) continue;
      const u = Math.min(1,t/.28), v = Math.max(0,Math.min(1,(t-.39)/.34));
      const h = skin.dominant[vi];
      bound.joints[vi] = [h,i,i+1,0];
      bound.weights[vi] = [1-u,u-v,v,0];
      bound.dominant[vi] = u<.5 ? h : v<.5 ? i : i+1;
    }
  }
  if (!chains.length) return;
  return { bones,skin:bound,pose(frame,loop,t) {
    const out = {...frame.bones}, h = out.head;
    // In contact, sweep horizontally. Only lift and curl for swimming.
    const swim = loop==='swim';
    chains.forEach(({root,tip,a,b,side},j)=>{
      const phase = 2*Math.PI*t - j*.78;
      const turn = (lag,angle) => mm(rotZ(side*angle*Math.sin(phase-lag)),
        rotX(swim ? angle*.84*Math.cos(phase-lag) : 0));
      const p = add(h.head,mv(h.m,sub(a,head.head)));
      const m = mm(h.m,turn(0,swim ? .14 : .055));
      out[root] = { head:p,m };
      out[tip] = { head:add(p,mv(m,sub(b,a))), m:mm(m,turn(1.1,swim ? .32 : .12)) };
    });
    return out;
  }};
}
