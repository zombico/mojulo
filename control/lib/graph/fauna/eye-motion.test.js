import { expect, it } from 'vitest';
import { expandPlan } from '../polygonizer/station-loft-plan.js';
import { compileLayered } from '../polygonizer/station-loft.js';
import { bindLayered, skinLayered } from '../polygonizer/station-loft-rig.js';
import { sculptedPlan } from './heads/sculpt.js';
import { sculptBody } from './quadruped-form.js';
import { SPECIES } from './species.js';
import { faunaBones, withMotion, packFaunaRig } from './rig.js';
import { eyeMotion } from './eye-motion.js';
import { I3, norm, sub } from './vec.js';

it.each(['wolf','houseCat','rabbit','horse'])('%s closes both lids and can look aside independently of the head', id => {
  const plan = sculptedPlan(id);
  sculptBody(plan,SPECIES[id].family);
  const behaviors = ['relax','alert','sleep','eat'];
  const recipe = expandPlan(JSON.parse(JSON.stringify(withMotion(plan,id,[],16,{behaviors}))));
  const mesh = compileLayered(recipe), rig = faunaBones(id);
  const skin = bindLayered(mesh,recipe,rig);
  const pack = packFaunaRig(mesh,skin,recipe.motion);
  for (const clip of Object.values(pack.clips)) {
    expect(clip.b).toHaveLength(pack.bones.length*16*7);
    expect(clip.b.every(Number.isFinite)).toBe(true);
  }
  const base = { ...rig,skin,pose:()=>Object.fromEntries(rig.bones.map(b=>[b.id,{head:b.head,m:I3}])) };
  expect(eyeMotion(mesh,base,[])).toBe(base);
  const eyes = eyeMotion(mesh,base,behaviors);
  expect(eyes.bones.length).toBe(rig.bones.length+6);
  expect(eyes.skin.weights.every(w=>w.every(x=>x>=0) && Math.abs(w.reduce((a,b)=>a+b,0)-1)<1e-6)).toBe(true);
  const sample = (word,t) => {
    const pose = eyes.pose({},word,t,16);
    return skinLayered(mesh,eyes.skin,eyes.bones.map(b=>({...pose[b.id],restHead:b.head})));
  };
  const alert = sample('alert',.25), rest = sample('relax',.25);
  const closed = sample('sleep',0), blink = sample('relax',.625);
  for (const side of ['R','L']) {
    const rim = id==='houseCat'
      ? mesh.pointIds.flatMap((n,i)=>eyes.skin.dominant[i]>=rig.bones.length && eyes.skin.dominant[i]<rig.bones.length+4 &&
        mesh.vertices[i][0]*(side==='R'?1:-1)>0 ? [i] : []).slice(-18)
      : [5,15].map(k=>mesh.pointIds.indexOf('surround'+side+'/a'+k+'.s0'));
    const [a,b] = id==='houseCat' ? [rim[4],rim[13]] : rim;
    const gap = v=>norm(sub(v[a],v[b]));
    expect(gap(alert)).toBeGreaterThan(gap(rest));
    expect(gap(closed)).toBeLessThan(1e-6);
    expect(gap(blink)).toBeLessThan(1e-6);
    const eye = 'face.eye'+side;
    expect(eyes.pose({},'alert',.25)[eye].m).not.toEqual(eyes.pose({},'alert',.75)[eye].m);
  }
},30000);
