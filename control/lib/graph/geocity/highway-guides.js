// Local +Y is travel and +X the driver's right. Letters share the street
// blades' outlines and names, including numeric grids.
import { streetBevel } from '../city/street-finish.js';
import { streetGridNames, signInk } from '../city/street-signs.js';
import { deckAt, highwayDirection, returnsAt, RAMP } from './highways.js';

function board(header, label, arrow, post, warning, turnBack) {
  const faces = [], white = '#fffced', green = '#08604d', yellow = '#ffcc45', steel = '#889498';
  const face = (points, fill, depth) => faces.push({ corners: points.map(([x, z]) => [x, depth, z]), fill });
  const rect = (x, z, w, h, fill, depth) => face([[x,z], [x+w,z], [x+w,z+h], [x,z+h]], fill, depth);
  const ink = (s, width, z, cap, x, color) => {
    for (const tri of signInk(s, width, cap, z, cap)) face(tri.map(([u,v]) => [u+x,v]), color, -0.06);
  };
  // A cantilever with a bolted foot and rails on the back of the panel.
  const member = (center, size, fill = steel) => faces.push(...streetBevel(center, size, .025, fill, { segments: 1 }));
  member([post,.31,3.52], [.24,.27,7.04]);
  member([post,.31,.26], [.45,.48,.52], '#646f75');
  member([0,.085,6.225], [6.8,.15,2.45], '#58676c');
  for (const z of [5.52,6.94]) member([Math.sign(post)*.3,.24,z], [6.84,.14,.16]);
  if (turnBack) member([-1.075,.085,7.84], [4.65,.15,.9], '#58676c');
  rect(-3.4, 5, 6.8, 2.45, white, 0);
  rect(-3.33, 5.07, 6.66, 2.31, green, -0.025);
  rect(-3.17, 6.48, 4.92, 0.76, warning ? yellow : green, -0.04);
  ink(header, 4.8, 6.62, 0.48, -0.71, warning ? '#192021' : white);
  ink(label, 5, 5.48, 0.68, -0.71, white);
  if (turnBack) {
    rect(-3.4, 7.45, 4.65, 0.84, yellow, 0);
    ink('VIA U TURN', 4.55, 7.63, 0.48, -1.075, '#192021');
  }
  for (const direction of Array.isArray(arrow) ? arrow : [arrow]) {
    const a = direction * Math.PI / 4;
    for (const shape of [[[-.12,-.7],[.12,-.7],[.12,.23],[-.12,.23]], [[-.48,.19],[.48,.19],[0,.82]]])
      face(shape.map(([x,y]) => [2.53+x*Math.cos(a)+y*Math.sin(a), 6.2+y*Math.cos(a)-x*Math.sin(a)]), white, -0.06);
  }
  return faces;
}

export function highwayGuides(d, seed, near, kit) {
  const guides = [], roads = d.highways ?? [], ramps = d.ramps ?? [];
  const names = new Map(), hand = d.grammar.traffic === 'left' ? -1 : 1;
  for (const axis of ['ns', 'ew']) {
    const lines = d.lines.filter(l => l.axis === axis);
    const grid = streetGridNames(lines.map(l => l.at), axis === 'ns' ? 'x' : 'y', seed, d.spec.streetSigns?.mode ?? 'generated');
    for (const l of lines) names.set(l.id, grid.get(l.at));
  }
  const route = (h, dir) => {
    const compass = h.axis === 'x' ? (dir > 0 ? 'E' : 'W') : (dir > 0 ? 'N' : 'S');
    return `HWY ${roads.indexOf(h) + 1} ${compass}`;
  };
  const destination = r => r.port ? 'PORT' : names.get(r.crossing);
  function add(h, dir, u, header, label, arrow, entry) {
    // Keep the panel out of the underside of any crossing flyover.
    if (!entry) for (const over of roads.filter(o => o.over?.includes(h.id))) {
      if (Math.abs(u - over.at) < over.w / 2 + 2) u = over.at - dir * (over.w / 2 + 2);
    }
    const side = highwayDirection(h.axis, dir, d.grammar.traffic);
    const across = entry ? entry.at : h.at + side * (h.w / 2 - 3.9);
    const z = entry ? entry.z1 : deckAt(h, u);
    const pos = h.axis === 'x' ? [u, across, z] : [across, u, z];
    const rotZ = h.axis === 'x' ? -dir * Math.PI / 2 : dir > 0 ? 0 : Math.PI;
    guides.push({ group: 'geocity:guide', near, compact: true, ...kit,
      template: board(header, label, arrow, hand * 3.65, !entry, entry?.turnBack), transforms: [{ pos, rotZ }] });
  }
  for (const h of roads) {
    for (const r of ramps.filter(r => r.highway === h.id)) {
      const dir = highwayDirection(h.axis, r.side, d.grammar.traffic);
      if (r.kind === 'on') {
        const exit = ramps.find(x => x.id === r.exit);
        add(h, dir, r.u1 - dir * 6, route(h, dir), 'TO ' + destination(exit), 0, r);
      } else {
        const u = Math.max(h.lo + 3, Math.min(h.hi - 3, r.u0 - dir * (RAMP.open + 18)));
        add(h, dir, u, 'EXIT ' + (ramps.filter(x => x.kind !== 'on').indexOf(r) + 1), destination(r), hand);
      }
    }
    for (const dir of returnsAt(d, h))
      add(h, dir, (dir > 0 ? h.hi : h.lo) - dir * 38, 'ROAD ENDS', 'TURN BACK', -hand);
    for (const j of roads.filter(j => j.joins?.includes(h.id))) {
      const away = Math.sign((j.lo + j.hi) / 2 - h.at);
      for (const dir of [-1, 1]) {
        const turn = (h.axis === 'x' ? -1 : 1) * dir * away;
        add(h, dir, j.at - dir * 40, 'JUNCTION', route(j, away), 2 * turn);
      }
      add(j, -away, h.at + away * 54, 'ROAD ENDS', 'HWY ' + (roads.indexOf(h) + 1), [-2, 2]);
    }
  }
  return guides;
}
