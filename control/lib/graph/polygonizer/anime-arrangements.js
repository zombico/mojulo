// A cut supplies the fringe, cap and length. Each arrangement chooses where
// the rear panels meet and how the hair leaves that point.
import { sin, cos, hypot } from '../../util/dmath.js';

export const ARRANGEMENTS = Object.freeze({
  'high-ponytail': { note: 'a raised arch falling from the crown', t: .125 },
  'low-ponytail': { note: 'a loose fall tied at the nape', t: .83 },
  'twin-tails': { note: 'two outward falls behind the ears', t: .30, angle: 1.97 },
  'half-up': { note: 'draw the upper sides over a loose back', t: .37 },
  'high-bun': { note: 'one full coil high on the crown', t: .085, radius: .37 },
  'twin-buns': { note: 'paired coils above the temples', t: .235, angle: 1.78, radius: .285 },
  topknot: { note: 'a short bound knot with a free end', t: .075, radius: .225 },
});

export function arrangeHair(kind, cap, hair, hat) {
  // Move the tie below a hat, keeping paired ties on their respective sides.
  const half = kind === 'half-up';
  if (hat && (kind === 'high-ponytail' || half)) kind = 'low-ponytail';
  const spec = ARRANGEMENTS[kind];
  const ties = (spec.angle ? [-1, 1] : [0]).map(side => ({
    side, point: cap(side ? side * spec.angle : Math.PI, hat ? .89 : spec.t),
    suffix: side ? side < 0 ? 'L' : 'R' : '',
  }));
  const length = (hair.style === 'short' ? .52 : hair.style === 'bob' ? .72 : 1) * hair.length;
  return { kind, ties, length, radius: spec.radius, half, lowered: !!hat };
}

// Sweep in a vertical plane. The cross section turns with the tangent so
// the arch keeps its thickness as it turns from rising to falling.
export function arrangedHair(plan, loft, play) {
  const { kind, ties, length, radius, half } = plan;
  for (const { point: [x,y,z], side, suffix } of ties) {
    if (radius) {
      const r = radius * Math.min(1.1, .83 + .17 * length);
      const cx = x + side * r * (plan.lowered ? .78 : .48);
      const cy = y + r * (plan.lowered ? -.32 : .49), cz = z + r * (plan.lowered ? .62 : .23);
      const top = kind === 'topknot';
      const rings = Array.from({length: play ? 9 : 15}, (_, i) => (i / (play ? 8 : 14) - .5) * 2.96);
      // A diagonal roll, with the outer fold winding up over the core.
      loft('bun' + suffix, 'Hair', rings, (a,u,v) => {
        const w = r * cos(a) * (1 + .055 * sin(6*a + u*2));
        return [cx + w*u, cy + r*sin(a)*(top ? 1.3 : .94) + w*u*.18, cz + w*v + r*sin(a)*.16];
      }, play ? 10 : 16);
      const coil = Array.from({length: play ? 13 : 25}, (_, i) => i / (play ? 12 : 24));
      loft('coil' + suffix, 'Hair', coil, (t,u,v) => {
        const a = t * 6.8, w = r * (.56 + .32*sin(t*Math.PI) + .15*v);
        return [cx + w*sin(a), cy + r * (t*1.32 - .66 + u*.19), cz + w*cos(a)];
      });
      if (top) loft('knotTip', 'Hair', [[0,.105],[.19,.145],[.39,.048]], ([d,w],u,v) =>
        [cx + w*u, cy + .09 + d*.18 + w*v*.54, cz + d]);
      continue;
    }
    const low = kind === 'low-ponytail';
    const dx = side * .88, dz = side ? .475 : 1;
    const span = (side ? .79 : low ? .39 : half ? .72 : .87) * Math.min(1.18, .66 + length*.34);
    const drop = (low ? 1.35 : half ? 1.18 : side ? 1.83 : 2.06) * length;
    const lift = plan.lowered ? -.11 : low ? -.03 : half ? .18 : side ? .49 : .94;
    const width = (side ? .248 : half ? .21 : .325) * Math.min(1.1, .7 + length*.3);
    const steps = play ? 12 : 22;
    const stations = Array.from({length: steps+1}, (_,i) => i/steps);
    // One main fall and a shorter parted tip, sharing the same binding.
    for (const split of [0, 1]) {
      const end = drop * (split ? .82 : 1);
      const line = t => {
        const q = 1-t;
        const d = span * (1.78*q*q*t + 3.45*q*t*t + .65*t*t*t);
        const h = 3*q*q*t*lift - end*t*t*(1.38*q + t);
        const drift = (low ? .23*t*t : 0) + (side || 1) * (split ? -.91 : .16) * width * t*t;
        return [x + dx*d + dz*drift, y + h, z + dz*d - dx*drift];
      };
      loft('tail' + (split ? 'Split' : 'Fall') + suffix, 'Hair', stations, (t,u,v) => {
        const p = line(t), a = line(t-.001), b = line(t+.001);
        const dh = b[1]-a[1], dd = dx*(b[0]-a[0]) + dz*(b[2]-a[2]);
        const w = width * (split ? .62 : 1) * (.45*(1-t) + .90*sin(Math.PI*t) + .035);
        const k = .74*w*v / hypot(dd,dh);
        return [p[0] + dz*w*u - dx*dh*k, p[1] + dd*k, p[2] - dx*w*u - dz*dh*k];
      }, play ? 8 : 12, stations.map(line));
    }
  }
}
