import { catStyles } from '../cat-styles.js';
import { felineFacetHead } from './feline-facet.js';
import { buildFauna } from '../build.js';
import { wearPelage } from '../pelage.js';

// Local face units. Keep the movable jaw and the whisker roots on the old
// landmark frame. The denser front fan follows the nose stop and cheek.
export function catPlan(p, colors, style, shapeBody, pose) {
  const look = style && catStyles[style];
  const mesh = felineFacetHead({
    sculpt: true, pose,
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
  if (look) {
    palette.Eyes = look.iris;
    palette.IrisGold = look.inner;
    if (style === 'midnight' || style === 'sealPoint') palette.Nose = '#442b35';
    for (const v of [...mesh.vertices, ...mesh.jaw.vertices]) {
      const height = Math.max(0, v[2] - .82);
      v[0] = v[0]*look.width + Math.sign(v[0])*height*look.flare;
      v[2] += height*(look.ear-1);
    }
    if (style === 'calico') p = { ...p, markDensity: { torso: 4, upperArm: 3, thigh: 3 } };
    p = { ...p, bulk: look.bulk, legBulk: .83 + look.bulk*.35, tailBush: look.tail };
  }
  const plan = buildFauna({ ...p, headPitch:(p.headPitch ?? 0)+(pose?.pitch ?? 0), colors: colors || p.colors, headMesh: { ...p.headMesh, length: .109, lift: .008, mesh, palette } });
  shapeBody?.(plan, "feline");
  if (look?.ruff) wearPelage(plan, [
    ['cheek', 'headCore', [1,1,0], [
      [[.036,.199,.267],[.076,.163,.25],.014,.014,.005,'Skull'],
      [[.036,.2,.257],[.067,.157,.227],.016,.015,.006,'Skull'],
      [[.031,.192,.243],[.053,.161,.209],.015,.014,.005,'Muzzle'],
    ]],
    ['plume', 'tail', [0,-1,0], [
      [[.009,-.199,.239],[.032,-.231,.291],.011,.013,.006,'Coat'],
      [[.012,-.216,.279],[.034,-.24,.336],.013,.014,.004,'Coat'],
      [[.013,-.222,.32],[.031,-.223,.382],.013,.016,.006,'Coat'],
      [[.01,-.215,.359],[.025,-.197,.41],.012,.012,.004,'Coat'],
      [[0,-.236,.281],[0,-.257,.349],.017,.011,.005,'Coat'],
      [[0,-.237,.339],[0,-.226,.397],.018,.012,.005,'Coat'],
    ]],
    ['bib', 'neck', [0,1,0], [
      [[0,.182,.224],[0,.154,.132],.036,.024,.016,'Muzzle'],
      [[.021,.175,.225],[.041,.124,.15],.024,.019,.017,'Muzzle'],
    ]],
  ]);
  return plan;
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
