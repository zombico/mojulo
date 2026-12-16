import { expect, it } from 'vitest';
import { heroRecord, expandLayeredManifest } from '../../mcp/tools/layered.js';
import { compileLayered } from './station-loft.js';
import { bindLayered, validateRig, rigNodesAt, boneFrames, skinLayered } from './station-loft-rig.js';
import { elbowsDown } from './hero-elbow.js';
import { contactOf, reachTarget } from './hero-reach.js';
import { palmBraceFrame } from './palm-brace.js';
import { len, sub } from './body-relational-vec.js';

it('plants the visible palm and every digit through a two-handed wall push', () => {
  const hero=heroRecord({cast:'female',form:'realistic',physique:{from:'athletic',laws:90}});
  const {recipe,dials}=expandLayeredManifest({kind:'layered',hero});
  const mesh=compileLayered(recipe,dials), R=validateRig(recipe.rig), skin=bindLayered(mesh,recipe,R);
  const span=len(sub(R.joints.elbowR,R.joints.shoulderR)), plane=1.66*span;
  const sides=['R','L'], locks={}, solutions={};
  for (const side of sides) {
    const at=[(side==='R'?1:-1)*.78*span,plane,R.joints.shoulderR[2]-.1*span];
    locks[side]=palmBraceFrame(mesh,skin,R,side,{at,approach:[0,1,0]});
  }
  const used=new Set(mesh.faces.flat());
  for (const hinge of [0,3,6,9,12]) {
    const body={hinge}, pose={hinge};
    for (const side of sides) {
      const lock=locks[side];
      const solution=reachTarget(R,body,side,{at:lock.at},{lock,seed:solutions[side]?.x});
      solutions[side]=solution;
      Object.assign(pose,solution.pose);
    }
    const played=elbowsDown(R,pose), nodes=rigNodesAt(R,played).nodes;
    const vertices=skinLayered(mesh,skin,boneFrames(R,R.joints,nodes));
    const depth={};
    for (const i of used) {
      const part=mesh.provenance[i].part;
      depth[part]=Math.max(depth[part]??-Infinity,vertices[i][1]);
    }
    for (const side of sides) {
      const c=contactOf(R,played,side,solutions[side].frame,{played:true});
      expect(c.err).toBeLessThan(.001);
      for (const part of ['hand','thumb','index','middle','ring','little']) {
        expect(Math.abs(depth[part+side]-plane)).toBeLessThan(.001);
      }
    }
  }
},120000);
