import { partsIndex, placements } from './parts.js';
import { familyMould } from './family-mould.js';
import { powderDie } from './powder-die.js';
import { notice } from './mould-processes.js';

function vector(v, n) {
  return Array.isArray(v) && v.length === n && v.every(Number.isFinite);
}

function checkedLifts(liftSamples) {
  if (!Array.isArray(liftSamples) || liftSamples.length < 2 || liftSamples[0] !== 0 ||
      liftSamples.some((v,i) => !Number.isFinite(v) || (i && v <= liftSamples[i-1]))) throw Error('Expected increasing lift samples from zero');
}

function checkedMaster(bodies, part) {
  const master = bodies.get(part);
  if (!master || master.status() !== 'NoError' || master.isEmpty() || !(master.volume() > 0)) throw Error('Invalid master ' + part);
  return master;
}

function checkedTool(plan) {
  const { stock, keys, radialGap, endGap, liftSamples } = plan;
  if (!vector(stock, 3) || stock.some(v => v <= 0)) throw Error('Expected positive stock [width,depth,halfHeight]');
  const [w, d, h] = stock;
  if (!Array.isArray(keys) || ![radialGap, endGap].every(v => Number.isFinite(v) && v >= 0)) throw Error('Invalid key clearances');
  checkedLifts(liftSamples);
  const sockets = [];
  for (const key of keys) {
    if (!vector(key,5)) throw Error('Invalid key');
    const [x,y,r,a,b] = key;
    const radius = r + radialGap;
    if (!(r > 0 && a < 0 && a >= -h && b > 0 && b + endGap < h) ||
        Math.abs(x)+radius >= w/2 || Math.abs(y)+radius >= d/2) throw Error('Key or socket exceeds stock');
    if (sockets.some(([u,v,s]) => Math.hypot(x-u,y-v) <= radius+s)) throw Error('Sockets overlap');
    sockets.push([x,y,radius]);
  }
  return sockets;
}

// bodies is a Map of part ID to a Manifold in local mm coordinates.
// Only the mould layout is consumed. The design and assembly stay untouched.
export function compileMould(M, design, bodies) {
  const index = partsIndex(design);
  const plan = design.layouts?.mould;
  if (!plan) throw Error('Missing mould layout');
  const sockets = checkedTool(plan);
  const order = placements(index, plan.placements);
  const templates = new Map();
  for (const row of plan.ports || []) {
    if (!index.definitions.has(row.part) || templates.has(row.part)) throw Error('Invalid port template ' + row.part);
    templates.set(row.part, row);
  }
  const entries = order.map(({ id, part, at: [x,y,z], yaw }, i) => {
    const master = checkedMaster(bodies, part);
    const shape = master.rotate([0,0,yaw]).translate([0,0,z]);
    const bounds = shape.boundingBox();
    if (bounds.min[2] >= 0 || bounds.max[2] <= 0) throw Error(id + ' must straddle the split plane');
    const local = plan.placements[i].ports ?? templates.get(part);
    if (!local || !Array.isArray(local.vents)) throw Error('Supply feed and vents for ' + id);
    const a = yaw*Math.PI/180, c = Math.cos(a), s = Math.sin(a);
    function place(port) {
      if (!vector(port,4)) throw Error('Invalid local port for ' + id);
      const [u,v,r,base] = port;
      const px = x+c*u-s*v, py = y+s*u+c*v;
      if (sockets.some(([kx,ky,kr]) => Math.hypot(px-kx,py-ky) <= r+kr)) throw Error('Port crosses a socket');
      return [px,py,r,base+z];
    }
    return { id, type: part, body: shape, at:[x,y], feed:place(local.feed), vents:local.vents.map(place) };
  });
  const tool = familyMould(M, entries, plan);
  const report = {
    ...(design.fabrication ? {fabrication:design.fabrication} : {}),
    notice, units:'mm', bom:index.bom, placements:order, ports:tool.ports, audit:tool.audit,
    status:tool.audit.sampled_clear && tool.audit.cast_clear ? 'sampled-clear' : 'review',
    physical_validation:'untested',
  };
  return { tool, report, entries };
}

function checkedPress(plan) {
  const { die, clearance, liftSamples, powder, sizeChange = {}, stickout = 10, guide = {} } = plan;
  const positive = v => Number.isFinite(v) && v > 0;
  if (!vector(die, 3) || !die.every(positive)) throw Error('Expected positive die [width,depth,height]');
  if (!(Number.isFinite(clearance) && clearance >= 0) || !positive(stickout)) throw Error('Invalid punch clearance or stickout');
  checkedLifts(liftSamples);
  if (!powder || ![powder.apparent, powder.green].every(positive) || powder.green <= powder.apparent)
    throw Error('Expected powder apparent and green density in g/cm³, with green above apparent');
  if (powder.pressure !== undefined && !positive(powder.pressure)) throw Error('Expected compaction pressure in MPa');
  if (![sizeChange.springback ?? 0, sizeChange.sinter ?? 0].every(v => Number.isFinite(v) && Math.abs(v) < .5))
    throw Error('Expected size changes as fractions, such as -0.003');
  if (!Object.values(guide).every(positive)) throw Error('Invalid powder guide');
}

// The powder layout presses each instance along its own Z in one die plate.
// Like the mould layout, it reads the design and leaves it untouched.
export function compilePowderDie(M, design, bodies) {
  const index = partsIndex(design);
  const plan = design.layouts?.powder;
  if (!plan) throw Error('Missing powder layout');
  checkedPress(plan);
  const order = placements(index, plan.placements);
  const entries = order.map(({ id, part, at: [x,y,z], yaw }) => {
    if (z !== 0) throw Error(id + ' is placed by its fill, so use z 0');
    return { id, type: part, body: checkedMaster(bodies, part).rotate([0,0,yaw]), at:[x,y] };
  });
  const tool = powderDie(M, entries, plan);
  const rows = list => list.map(({ body, ...row }) => row);
  const report = {
    ...(design.fabrication ? {fabrication:design.fabrication} : {}),
    notice, units:'mm', process:'powder compaction', bom:index.bom, placements:order,
    powder:plan.powder, punches:rows(tool.punches), cores:rows(tool.cores), audit:tool.audit,
    status:tool.audit.sampled_clear && !tool.audit.findings.length ? 'sampled-clear' : 'review',
    physical_validation:'untested',
  };
  return { tool, report, entries };
}
