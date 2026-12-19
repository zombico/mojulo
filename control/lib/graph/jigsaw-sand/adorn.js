import { armorProportion } from '../armor/principles.js';
import { materials } from './field.js';

// A local finish shared by sheet hulls and packed molds. Never change a socket,
// geometry, or cached source. Dimensions and the readability floor use mm.
export function adornBlock(source, { size, adorn, lights }, height = 2000) {
  if (!adorn && !lights?.length) return source;
  if (!Array.isArray(size) || size.length !== 3 || !size.every(x => Number.isFinite(x) && x > 0))
    throw Error('Adorned parts need their fitted size in mm');
  const { motif, stylize = .25 } = adorn ?? {};
  if (adorn && (!['sun', 'chevron', 'band'].includes(motif) || !Number.isFinite(stylize) || stylize < 0 || stylize > 1))
    throw Error('Expected sun, chevron or band and stylize in [0,1]');
  const [width, tall] = size;
  const law = armorProportion({ stylize });
  const line = Math.min(Math.min(width,tall)*.055, height*law.minFeature);
  const radius = Math.min(width,tall)*.14*law.focal;
  const gold = materials.indexOf('gold'), steel = materials.indexOf('steel');
  const b = Buffer.from(source);
  for (let i = 0; i < b.length; i += 16) {
    if (b.readInt8(i+14) <= 0 || b.readInt16LE(i+4) <= 0 || b[i+15]) continue;
    const x = b.readInt16LE(i)/32, y = b.readInt16LE(i+2)/32;
    const u = .5 + x/width, v = .5 - y/tall;
    if (lights?.some(([a,c,w,h]) => ((u-a)/w)**2 + ((v-c)/h)**2 <= 1)) {
      b.set([255,160,37], i+6);
      b[i+11] = 151;
      b[i+15] = 255;
      continue;
    }
    if (!adorn || b[i+10] !== steel) continue;
    const d = Math.hypot(x,y);
    const theta = Math.atan2(y,x);
    const mark = motif === 'sun'
      ? Math.abs(d-radius*.62) < line || d < 1.6*line ||
        (d > radius*.78 && d < radius*(1+.22*Math.cos(8*theta)) && Math.abs(Math.sin(8*theta))*d < 5*line)
      : motif === 'chevron'
        ? Math.abs(Math.abs(y - .48*Math.abs(x) + .13*tall) - .065*tall) < line
        : Math.abs(Math.abs(y) - .31*tall) < line;
    if (!mark) continue;
    b.set([220,166,78], i+6);
    b[i+10] = gold;
    b[i+11] = 155;
  }
  return b;
}
