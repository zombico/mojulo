import { wearPelage } from '../pelage.js';
import { felinePaws } from './cat.js';

// Visible, weight-bearing toes only. The pad remains the ground reference.
const counts = { canine: 4, ursine: 5, mustelid: 5, leporid: 4, feline: 4 };
export function hasPaws(family) { return Object.hasOwn(counts, family); }

export function roundedPaws(plan, family) {
  if (!hasPaws(family)) throw new Error('Rounded paws require a canine, feline, ursine, mustelid or leporid');
  if (family === 'feline') return felinePaws(plan);
  const n = counts[family];
  const fields = ['fore','hind'].map(end => {
    const s = plan.segments.find(s => s.name === end + 'PawR');
    let x,y,z,w,h;
    if (s.kind === 'rings') {
      const { sideR,sideL,front,back } = s.stations.at(-1).points;
      x = (sideR[0]+sideL[0])/2;
      y = sideR[1];
      z = sideR[2];
      w = (sideR[0]-sideL[0])/2;
      h = (front[2]-back[2])/2;
      s.caps.tip = [x,y+.18*w,z];
    } else {
      [x,y,z] = plan.joints[s.to];
      [w,h] = s.rB;
      s.rB = [.86*w,h];
      s.over = [s.over[0],.16];
    }
    return [end+'Digit',end+'Paw$',[0,0,1],Array.from({length:n},(_,i) => {
      const j = (2*i+1-n)/n, outer = Math.abs(j);
      const lead = family === 'canine' ? .82 : family === 'mustelid' ? .88 : .61;
      return [[x+j*w*.83,y-w*.54,z],[x+j*w*1.16,y+w*(lead-.34*outer**2),z-.12*h],
        w*1.44/n,h*(1.03-.11*outer),h*.07,'Sock','toe'];
    })];
  });
  return wearPelage(plan,fields);
}
