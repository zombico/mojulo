// Uniaxial die compaction for press-and-sinter studies. Inputs are mm, with
// z=0 at the die's top face. Each part is pressed along its own Z.
// The caller owns the kernel session and disposes it after the batch.

// Starting guides, never limits. A plan's guide overrides any of them.
// faceStep is a share of the compact's height. wall and web are mm.
export const POWDER_GUIDE = Object.freeze({ faceStep:.15, wall:1.5, web:.5, slenderness:3 });
const SKIN = 1e-4, TOL = 1e-3, EPS = 1e-5, SPECK = .01;

function outline(loops) {
  let area = 0, length = 0, cx = 0, cy = 0;
  for (const p of loops) for (let i = 0; i < p.length; i++) {
    const [x,y] = p[i], [u,v] = p[(i+1)%p.length], k = x*v-u*y;
    area += k/2; cx += (x+u)*k/6; cy += (y+v)*k/6; length += Math.hypot(u-x,v-y);
  }
  return { area, length, centre:[cx/area,cy/area] };
}

// Heights of the horizontal faces on one side, outermost first. The extreme
// counts even when it is a crest with no flat.
function faceLevels(body, sign) {
  const {vertProperties:v,triVerts:t,numProp:n} = body.getMesh(), rows = [];
  for (let i = 0; i < t.length; i += 3) {
    const [a,b,c] = [0,1,2].map(j=>t[i+j]*n);
    const e = [0,1,2].map(k=>v[b+k]-v[a+k]), f = [0,1,2].map(k=>v[c+k]-v[a+k]);
    const nz = e[0]*f[1]-e[1]*f[0];
    if (nz*sign <= 0 || Math.hypot(e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2]) > 1e-4*Math.abs(nz)) continue;
    const z = (v[a+2]+v[b+2]+v[c+2])/3, row = rows.find(r=>Math.abs(r.z-z)<=TOL);
    if (row) row.area += Math.abs(nz)/2; else rows.push({z,area:Math.abs(nz)/2});
  }
  const {min,max} = body.boundingBox(), end = sign>0?max[2]:min[2];
  const levels = rows.filter(r=>r.area>SPECK).map(r=>r.z);
  if (!levels.some(z=>Math.abs(z-end)<=TOL)) levels.push(end);
  return levels.sort((p,q)=>sign*(q-p));
}

// One punch per group of levels. Levels within the face step of a group's
// outermost level stay on one profiled face. A punch takes every column that
// reaches beyond the next group, so slopes belong to the taller column.
function punchRows(body, section, sign, step) {
  const groups = [], rows = [];
  for (const z of faceLevels(body,sign)) {
    const group = groups.at(-1);
    if (group && Math.abs(z-group[0]) <= step) group.push(z); else groups.push([z]);
  }
  let inner = null;
  groups.forEach((levels,i) => {
    const next = groups[i+1];
    const reach = next ? body.trimByPlane([0,0,sign],sign*next[0]+TOL).project() : section;
    const region = inner ? reach.subtract(inner) : reach;
    inner = reach;
    if (region.area() > SPECK) rows.push({levels,region});
  });
  return rows;
}

// entries are {id, body, at:[x,y]} with the yaw already applied to the body.
export function powderDie(M, entries, plan) {
  const { die:[w,d,depth], clearance, liftSamples, powder, sizeChange={}, stickout=10 } = plan;
  const guide = { ...POWDER_GUIDE, ...plan.guide };
  const ratio = powder.green/powder.apparent;
  const scale = 1/((1+(sizeChange.springback??0))*(1+(sizeChange.sinter??0)));
  const gap = Math.max(clearance,SKIN), top = stickout, base = -depth-stickout;
  const prism = (shape,a,b) => M.extrude(shape,b-a).translate([0,0,a]);
  const hit = (a,b) => Math.max(0,a.intersect(b).volume());
  const mm = n => n.toFixed(2);
  const cavities = [], punches = [], cores = [], findings = [], bores = [], compacts = [];
  if (!entries.length) throw Error('Empty die');
  for (const {id,body,at:[x,y]} of entries) {
    if (!id || cavities.some(c=>c.id===id)) throw Error('Duplicate cavity identifier');
    const sized = body.scale(scale), box = sized.boundingBox(), height = box.max[2]-box.min[2];
    // The compact stands on z=0 until its fill fixes the press position.
    const local = sized.translate([x,y,-box.min[2]]);
    const section = local.project(), loops = section.toPolygons().filter(p=>Math.abs(outline([p]).area)>SPECK);
    const shape = outline(loops), bounds = section.bounds();
    const wall = Math.min(w/2-Math.max(-bounds.min[0],bounds.max[0]),d/2-Math.max(-bounds.min[1],bounds.max[1]));
    if (!(wall > 0)) throw Error(id+' breaks through the die');
    const bore = prism(loops.filter(p=>outline([p]).area>0),-depth-1,1);
    for (const other of bores) if (hit(other,bore) > EPS) throw Error('Cavity collision: '+id);
    bores.push(bore);

    // What the bore holds beside the part. The inset keeps this probe off the
    // die wall, where the part's own faces coincide with the bore.
    const high = height*(1+ratio)/2+stickout+1, low = -depth-stickout-1;
    let up, down, pressed = local, secondary = 0;
    for (const piece of prism(section.offset(-SKIN,'Round'),low,high).subtract(local).decompose()) {
      const {min,max} = piece.boundingBox(), above = max[2]>high-TOL, below = min[2]<low+TOL;
      if (above && below) throw Error(id+' has no vertical land between its punch faces');
      if (above) up = up ? up.add(piece) : piece;
      else if (below) down = down ? down.add(piece) : piece;
      else { secondary += piece.volume(); pressed = pressed.add(piece); }
    }

    const step = guide.faceStep*height;
    const [upper,lower] = [1,-1].map(sign=>punchRows(local,section,sign,step));
    for (const row of lower) {
      row.columns = upper.flatMap((u,i) => {
        const cell = u.region.intersect(row.region), area = cell.area();
        return area<SPECK ? [] : [{upper:i,mm:pressed.intersect(prism(cell,-1,height+1)).volume()/area}];
      });
      row.fill = ratio*Math.max(0,...row.columns.map(c=>c.mm));
    }
    // Symmetric double action about the middle of the deepest powder column.
    const fill = Math.max(...lower.map(r=>r.fill)), entry = Math.max(0,(fill-height)/2), seat = -entry-height;
    if (!(depth > Math.max(fill,-seat))) throw Error(id+' needs a die deeper than its '+mm(fill)+' mm fill');
    // The part as wanted, and the compact as the tool leaves it.
    const target = local.translate([0,0,seat]), compact = pressed.translate([0,0,seat]);
    [up,down] = [up,down].map(space=>space.translate([0,0,seat]));
    compacts.push(compact);
    const web = hit(up.translate([0,0,-guide.web]),down);
    const slenderness = height*shape.length/(4*shape.area);
    if (web > EPS) findings.push(`${id}: less than ${guide.web} mm of compact between the punch faces (a feather edge or a thin web)`);
    if (secondary > EPS) findings.push(`${id}: ${mm(secondary)} mm³ of side features cannot be pressed and need a secondary operation`);
    if (slenderness > guide.slenderness) findings.push(`${id}: slenderness ${mm(slenderness)} is over the guide of ${guide.slenderness}, so expect a density gradient`);

    for (const [side,sign,rows,space] of [['upper',1,upper,up],['lower',-1,lower,down]]) for (const row of rows) {
      const footprint = row.region.offset(-gap,'Round');
      const punch = prism(footprint,base,top).intersect(space);
      if (punch.isEmpty()) continue;
      const {min,max} = punch.boundingBox(), face = row.levels[0]+seat;
      const relief = Math.max(0,sign>0 ? face-min[2] : max[2]-face);
      const opened = row.region.offset(-guide.wall/2,'Miter',4).offset(guide.wall/2,'Miter',4);
      const thin = Math.max(0,row.region.area()-opened.area());
      const interference = liftSamples.map(lift=>hit(punch.translate([0,0,sign*lift]),target));
      const pieces = punch.decompose(), file = side+'-'+(punches.filter(p=>p.side===side).length+1);
      pieces.forEach(p=>p.delete());
      if (relief > step+TOL) findings.push(`${file}: face relief of ${mm(relief)} mm is over the ${mm(step)} mm face step`);
      if (thin > guide.wall**2/4) findings.push(`${file}: sections thinner than ${guide.wall} mm`);
      if (Math.max(...interference) > EPS) findings.push(`${file}: trapped by the part at the sampled lifts`);
      const heights = sign<0 ? row.columns.map(c=>c.mm) : [];
      if (Math.max(...heights)-Math.min(...heights) > 10*TOL)
        findings.push(`${file}: columns of ${mm(Math.min(...heights))} to ${mm(Math.max(...heights))} mm share this punch, so density varies unless the step faces down or powder is transferred`);
      punches.push({ file, owner:id, side, bodies:pieces.length, face_mm2:footprint.area(), press_mm:face,
        levels_mm:row.levels.map(z=>z+seat), relief_mm:relief, thin_mm2:thin,
        ...(sign<0 ? {fill_mm:row.fill,columns_mm:heights} : {}),
        lift_mm:liftSamples, interference_mm3:interference, body:punch });
    }
    for (const hole of loops.filter(p=>outline([p]).area<0)) {
      const rod = hole.slice().reverse();
      cores.push({ file:'core-'+(cores.length+1), owner:id, area_mm2:outline([rod]).area, body:prism([rod],base,0) });
    }
    const volume = compact.volume();
    cavities.push({ id, height_mm:height, area_mm2:shape.area, centre_mm:shape.centre, slenderness,
      thin_web_mm3:web, secondary_mm3:secondary, fill_mm:fill, entry_mm:entry, eject_mm:-seat, edge_wall_mm:wall,
      compact_mm3:volume, charge_g:volume*powder.green/1000,
      ...(powder.pressure ? {press_kN:shape.area*powder.pressure/1000} : {}) });
  }

  const die = M.cube([w,d,depth],true).translate([0,0,-depth/2]).subtract(M.union(bores));
  const tools = [...punches,...cores];
  let overlap = 0;
  for (const [i,a] of tools.entries()) {
    if (a.side) overlap += hit(a.body,die);
    for (const b of tools.slice(0,i)) if (a.owner === b.owner) overlap += hit(a.body,b.body);
  }
  const area = cavities.reduce((s,c)=>s+c.area_mm2,0), deepest = Math.max(...cavities.map(c=>c.fill_mm));
  const audit = {
    compaction_ratio:ratio, die_scale:scale, cavities, fill_mm:deepest, engagement_mm:depth-deepest,
    // Uniform pressure is assumed, so the load acts at the centroid of the pressed area.
    load_centre_mm:[0,1].map(i=>cavities.reduce((s,c)=>s+c.area_mm2*c.centre_mm[i],0)/area),
    ...(powder.pressure ? {press_kN:area*powder.pressure/1000} : {}),
    tool_overlap_mm3:overlap,
    sampled_clear:overlap<EPS && punches.every(p=>Math.max(...p.interference_mm3)<EPS),
    findings,
  };
  return { die, compact:M.union(compacts), punches, cores, audit };
}

// Shape findings for pressing a bare part along Z. The die and the powder
// here are placeholders, and none of the findings depend on them.
export function pressProbe(M, part) {
  const {min,max} = part.boundingBox(), height = max[2]-min[2];
  const span = 2*Math.max(...min.slice(0,2).map(Math.abs),...max.slice(0,2).map(Math.abs))+20;
  const {punches,cores,audit} = powderDie(M,[{id:'part',body:part,at:[0,0]}],
    {die:[span,span,3*height],clearance:0,liftSamples:[0,height/2,height],powder:{apparent:1,green:2}});
  const count = side => punches.filter(p=>p.side===side).length;
  return { upper_punches:count('upper'), lower_punches:count('lower'), core_rods:cores.length,
    sampled_clear:audit.sampled_clear, findings:audit.findings };
}
