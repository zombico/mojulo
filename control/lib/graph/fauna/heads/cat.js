import { felineFacetHead } from './feline-facet.js';
import { buildFauna } from '../build.js';
import { wearPelage } from '../pelage.js';

// Local face units. Keep the movable jaw and the whisker roots on the old
// landmark frame. The denser front fan follows the nose stop and cheek.
export function catPlan(p, colors) {
  const mesh = felineFacetHead({
    sculpt: true,
    cranium: [[0,-.61,.09],[.98,.94,.82]],
    cheek: [[.49,-.22,-.13],[.54,.49,.43]],
    muzzle: [[.195,.34,-.46],[.29,.285,.238]],
    bridge: [[0,.21,-.09],[.22,.35,.22],0,-34],
    noseBase: [[0,.504,-.326],[.148,.154,.155]],
    chin: [[0,.27,-.695],[.265,.258,.143]],
    lowerFace: [[0,-.16,-.48],[.53,.55,.32]],
    socket: [[.46,.24,.115],[.35,.195,.267],-9],
    nose: { top: [.146,.61,-.245], tip: [0,.674,-.408], front: [0,.712,-.292], back: [0,.445,-.32] },
    azimuths: [0,6,12,18,24,30,37,44,51,60,71,84,100,120,145,165,180],
    elevations: [-78,-63,-49,-39,-32,-26,-19,-12,-5,2,9,16,23,30,37,45,54,65,78],
    jawAzimuths: [0,10,20,32,45,60,80,110,145,180],
    jawElevations: [-76,-56,-39,-25,-12,0,12,25,42,62,78],
    whiskerR: .009,
    whiskers: [-1,0,1].map(i => ({ root: [.285,.537,-.46+i*.065], tip: [1.48-.07*i*i,.29+i*.11,-.52+.25*i] })),
  });
  const palette = { ...p.headMesh.palette, Eyes: '#9abb73', IrisGold: '#c5d877', Glint: '#fffdf3',
    Rim: '#302427', Nose: '#ca7973', EarFold: '#995653', EarInset: '#e8a8a0', Freckle: '#886658' };
  return buildFauna({ ...p, colors: colors || p.colors, headMesh: { ...p.headMesh, length: .109, lift: .008, mesh, palette } });
}

// Each digit follows its own paw surface. The original heel and toe joints
// remain the ground references, including on the wide-footed lynx.
export function felinePaws(plan) {
  const fields = ['fore','hind'].map(end => {
    const s = plan.segments.find(s => s.name === end + 'PawR');
    const [x,y,z] = plan.joints[s.to], [w,h] = s.rB;
    s.rB = [.85*w,h];
    s.over = [s.over[0], .2];
    return [end + 'Digit', end + 'Paw$', [0,0,1], [-1.5,-.5,.5,1.5].map(j => {
      const outer = Math.abs(j) > 1;
      return [[x+j*w*.42,y-w*.6,z], [x+j*w*.59,y+w*(outer ? .43 : .65),z-.135*h],
        w*(outer ? .36 : .39), h*1.02, h*.065, 'Sock', 'toe'];
    })];
  });
  return wearPelage(plan, fields);
}
