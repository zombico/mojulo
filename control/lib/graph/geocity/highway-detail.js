// Near-field furniture. Forward is local +Y, right is +X. Paint follows
// the incline, while posts stand upright. Reuse fixtures across the city.
import { deckAt, highwayDirection, returnsAt, RAMP } from './highways.js';
import { streetBevel } from '../city/street-finish.js';

const white = '#fff9e3', amber = '#ffb323', black = '#252932', metal = '#899398';
const box = (pos, size, color) => streetBevel(pos, size, 0.018, color, { segments: 1 });
const panel = (points, fill, depth) => ({ corners: points.map(([x,z]) => [x,depth,z]), fill });

function chevron(direction) {
  const faces = box([0,0,0.54], [1.25,0.12,0.92], amber);
  for (const sign of direction ? [direction] : [-1,1]) {
    const center = direction ? 0 : sign * 0.29;
    for (const up of [-1,1]) {
      const point = (x,z) => [center + sign*x, 0.54 + up*z];
      const q = [point(-0.23,0.42),point(0.02,0.42),point(0.26,0),point(0.01,0)];
      faces.push(panel(sign * up > 0 ? q.reverse() : q, black, -0.068));
    }
  }
  return faces;
}

// White edge lines and arrows, with a striped neutral zone between the
// ramp and the through lane at the nose of the divider.
function rampPaint(r, hand) {
  const entering = r.kind === 'on', sign = entering ? -1 : 1;
  const length = Math.abs(r.u1 - r.u0), grade = sign * (r.z1 - r.z0) / length;
  const faces = [], edge = r.w / 2 - 1.1;
  const draw = points => faces.push({ fill: white, corners: points.map(([x,y]) => [x,y,0.035 + grade*y]) });
  for (const x of [-edge,edge]) draw([[x-.08,0],[x+.08,0],[x+.08,sign*length],[x-.08,sign*length]]);
  for (let s = 14; s < length - 6; s += 50) {
    const y = sign * s;
    draw([[-.2,y-3],[.2,y-3],[.2,y+.4],[-.2,y+.4]]);
    draw([[-1.05,y+.35],[1.05,y+.35],[0,y+3]]);
  }
  for (let i = 0; i < 6; i++) {
    const y = sign * (2 + i * 2.1), x = -hand * edge;
    draw([[x,y],[x,y+.55],[x+hand*1.35,y+1.4],[x+hand*1.35,y+.85]]);
  }
  // The inside boundary of the striped island leaves a full lane clear.
  const x = -hand * (edge - 1.35);
  draw([[x-.09,0],[x+.09,0],[x+.09,sign*15],[x-.09,sign*15]]);
  for (const f of faces) {
    const [a,b,c] = f.corners;
    if ((b[0]-a[0])*(c[1]-a[1]) < (b[1]-a[1])*(c[0]-a[0])) f.corners.reverse();
  }
  return faces;
}

// The apron crosses grade stations. Break each stripe at those stations so
// it never floats above a crest. Local distance runs from the nose to the tip.
function apronPaint(h, r, hand) {
  const entering = r.kind === 'on', sign = entering ? 1 : -1;
  const away = Math.sign(r.u0-r.u1), width = Math.abs(r.at-h.at) + r.w/2 - h.w/2;
  const stops = h.stations.filter((_,i) => i % 2 === 0).map(u => (u-r.u0)*away)
    .filter(s => s > 0 && s < RAMP.open).sort((a,b) => a-b);
  const faces = [];
  const point = (s,x) => [hand*x, sign*s, deckAt(h,r.u0+away*s)-r.z0+.04];
  function stripe(start, end, offset, w) {
    let a = start;
    for (const b of [...stops.filter(s => s > start && s < end), end]) {
      const corners = [point(a,offset(a)),point(a,offset(a)+w),point(b,offset(b)+w),point(b,offset(b))];
      faces.push({ corners: hand*sign > 0 ? corners : corners.reverse(), fill: white });
      a = b;
    }
  }
  stripe(0, RAMP.open, s => width*(1-s/RAMP.open)-1.18, .16);
  for (let s = 1; s < RAMP.open-2; s += 4) stripe(s,s+2,() => -1.18,.16);
  // Extend the striped nose into the opening with a narrowing wedge.
  for (let s = 0; s < 9; s += 1.7) stripe(s,s+.65,() => -.76, 2.05*(1-s/10));
  return faces;
}

export function highwayDetail(d, near, kit) {
  const groups = new Map(), hand = d.grammar.traffic === 'left' ? -1 : 1;
  for (const h of d.highways ?? []) {
    const ax = h.axis === 'x';
    const place = (key, make, dir, u, across, z) => {
      if (!groups.has(key)) groups.set(key, { group: 'geocity:' + key, template: make(), transforms: [], near, compact: true, occlude: false, ...kit });
      const rotZ = ax ? -dir * Math.PI / 2 : dir > 0 ? 0 : Math.PI;
      groups.get(key).transforms.push({ pos: ax ? [u,across,z] : [across,u,z], rotZ });
    };
    const ramps = (d.ramps ?? []).filter(r => r.highway === h.id);
    const reflector = () => [
      ...box([0,0,0.2], [0.16,0.12,0.46], black),
      ...box([0,0,0.29], [0.17,0.13,0.18], amber),
    ];
    for (const r of ramps) {
      const dir = highwayDirection(h.axis, r.side, d.grammar.traffic);
      const len = Math.abs(r.u1-r.u0), down = Math.sign(r.u1-r.u0);
      if (!r.port) {
        place('ramp-paint-' + r.id, () => rampPaint(r, hand), dir, r.u0, r.at, r.z0);
        place('apron-paint-' + r.id, () => apronPaint(h, r, hand), dir, r.u0, h.at + r.side*h.w/2, r.z0);
      }
      for (let s = 4; s < len - 2; s += 14)
        place('ramp-reflector', reflector, dir, r.u0 + s*down, r.at + r.side*(r.w/2-.2), r.z0 + (r.z1-r.z0)*s/len + .85);
      if (r.kind === 'on') {
        // A yield board stands on the outer parapet before the merge.
        const s = Math.min(24, len/2);
        place('merge-yield', () => [
          ...box([0,0,.65],[.095,.095,1.32],metal),
          panel([[-.62,1.93],[0,.85],[.62,1.93]], '#cc3530', -.06),
          panel([[-.4,1.8],[0,1.1],[.4,1.8]], white, -.075),
        ], dir, r.u0 + s*down, r.at + r.side*(r.w/2-.2), r.z0 + (r.z1-r.z0)*s/len + .85);
      } else {
        // A narrow crash cushion points at the split, outside both paths.
        const nose = h.at + r.side*(h.w/2-.2);
        place('split-marker', () => [
          ...chevron(0),
          ...box([0,1.6,.47], [1.16,3,.85], metal),
          ...[.4,1.2,2,2.8].flatMap(y => box([0,y,.48], [1.2,.16,.89], amber)),
        ], dir, r.u0, nose, r.z0);
      }
    }
    for (const dir of [-1,1]) {
      const side = highwayDirection(h.axis, dir, d.grammar.traffic);
      const edge = h.at + side*(h.w/2-.22);
      for (let u = h.lo + 12; u < h.hi - 8; u += 24) {
        if (ramps.some(r => r.side === side && Math.abs(u-r.u0) < RAMP.open + 3)) continue;
        if (d.highways.some(j => j.joins?.includes(h.id) && Math.abs(j.at-u) < j.w/2+1)) continue;
        place('shoulder-reflector', reflector, dir, u, edge, deckAt(h,u)+.85);
      }
    }
    for (const dir of returnsAt(d,h)) {
      const u = dir > 0 ? h.hi : h.lo;
      const side = highwayDirection(h.axis, dir, d.grammar.traffic);
      for (const fraction of [.18,.5,.82])
        place('turn-chevron', () => chevron(-hand), dir, u, h.at + side*h.w/2*fraction, deckAt(h,u)+.94);
    }
  }
  return [...groups.values()];
}
