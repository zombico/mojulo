// Optional anatomy for the body plans that don't share the four-leg muscle rig.
// Shape the author's rings in their local frame. Preserve the station identities,
// joints, skin bindings, eye sockets and species-specific paint.
import { add, sub, mul, norm, unit } from './vec.js';
import { ringPoints, SLOT_FAMILIES } from '../polygonizer/station-loft-plan.js';

const supported = new Set(['crocodilian','squamate','anuran','teleost','chondrichthyan','cetacean',
  'pinniped','cephalopod','primate','theropod','pterosaur','plesiosaur','macropod']);
const pair = r => Array.isArray(r) ? r : [r,r];
const centre = row => row.at ?? mul(add(row.points.front,row.points.back),.5);
const arch = t => 4*t*(1-t);
const tint = (hex,target,f) => '#' + [1,3,5].map(i => Math.round(parseInt(hex.slice(i,i+2),16)*(1-f)
  + parseInt(target.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('');

function profile(part, width, height = width, peak = .5) {
  if (!part) return;
  if (part.kind === 'segment') {
    const a = pair(part.rA), b = pair(part.rB);
    const mid = part.rMid ? pair(part.rMid) : a.map((v,i) => (v+b[i])/2);
    part.rMid = [mid[0]*(1+width),mid[1]*(1+height)];
    return;
  }
  part.stations.forEach((row,i,rows) => {
    const t = i/(rows.length-1);
    const weight = arch(.5*(t < peak ? t/peak : 1+(t-peak)/(1-peak)));
    const w = width*weight, h = height*weight;
    if (row.at) {
      const r = pair(row.r);
      row.r = [r[0]*(1+w),r[1]*(1+h)];
    } else {
      const p = row.points, c = centre(row), up = unit(sub(p.front,c));
      for (const [slot,v] of Object.entries(p)) {
        const d = sub(v,c), z = d.reduce((sum,x,j) => sum+x*up[j],0);
        p[slot] = add(c,add(mul(d,1+w),mul(up,(h-w)*z)));
      }
    }
  });
}

// Fan the visible digits from the last two palm rings. Use the existing
// foot bone on each side. Keep their undersides clear of the rest plane.
function digits(plan, palm, count, spread, pad) {
  if (palm?.kind !== 'rings') return;
  const end = palm.stations.at(-1), c = centre(end);
  const d = unit(sub(c,centre(palm.stations[0]))), side = unit(sub(end.points.sideR,c));
  const radius = norm(sub(end.points.sideR,c));
  const step = radius*1.85/count;
  for (let k=0;k<count;k++) {
    const u = 2*k/(count-1)-1, reach = radius*(1.62-.48*u*u);
    const dir = unit(add(d,mul(side,u*spread)));
    const start = add(add(c,mul(side,u*radius*.74)),mul(d,-.44*radius));
    const stations = [0,.56,1].map((t,i) => {
      const r = step*[.53,.33,pad ? .52 : .24][i];
      const at = add(start,mul(dir,t*reach));
      at[2] = Math.max(r,at[2]+.22*step*arch(t));
      return { id:'st'+i, points:ringPoints(at,dir,[r,r*.74],SLOT_FAMILIES.ring6) };
    });
    const cap = (row,sign) => {
      const p = add(centre(row),mul(dir,sign*step*.35));
      p[2] = Math.max(0,p[2]);
      return p;
    };
    plan.segments.push({name:palm.name.slice(0,-1)+'Digit'+k+'R',kind:'rings',slots:'ring6',mirror:'name',
      bind:palm.name, group:palm.group, stations, caps:{back:cap(stations[0],-1),tip:cap(stations.at(-1),1)},
      capGroups:{tip:pad?'EdgeTone':'Horn'}});
  }
}

export function familyForm(plan,family,id) {
  if (!supported.has(family) && !(family==='avian' && ['ostrich','emperorPenguin'].includes(id))) return false;
  const parts = Object.fromEntries(plan.segments.map(p=>[p.name,p]));
  const { torso, neck, thighR, upperArmR, forePawR, hindPawR } = parts;
  const head = plan.heads[0].plan, paint = [];
  const coat = plan.palette.Coat;
  plan.palette.DeepTone = tint(coat,'#101921',.39);
  plan.palette.EdgeTone = tint(coat,'#ffe5ba',.36);
  const band = (part,t,group,run=[0,1]) => paint.push({part:part.name.replace(/R$/,''),t,run,group});
  function face(cheek,brow,eye,chin) {
    const rows = head.parts.cranium.rows;
    if (!head.eye.set) for (const [, ,p] of rows.slice(1,4)) {
      p.cheek[0] *= cheek;
      p.brow[0] *= brow;
      p.crown[0] *= (1+brow)/2;
    }
    if (head.eye.set) head.eye.irisAngle += 4;
    else head.regions.eye.R *= eye;
    for (const [, ,p] of head.parts.jaw.rows) p.jaw[0] *= chin;
  }
  if (['crocodilian','squamate','anuran'].includes(family)) {
    const frog = family==='anuran', croc = family==='crocodilian';
    face(frog?1.09:1.06,croc?1.13:1.08,frog?1.17:1.12,croc?1.12:1.04);
    if (forePawR) {
      profile(torso,.09,frog ? .12 : .055);
      profile(thighR,frog ? .24 : .16,.14);
      profile(upperArmR,.13);
      if (frog) {
        band(torso,[.64,1],'Belly');
        band(torso,[.18,.32],'EdgeTone');
      }
      if (!parts.forePawBR) {
        digits(plan,forePawR,frog ? 4 : 5,.81,frog||id==='gecko');
        digits(plan,hindPawR,croc ? 4 : 5,.68,frog||id==='gecko');
      }
      if (croc) {
        profile(parts.tailFlat,.03,.17,.26);
        for (const s of plan.segments.filter(p=>/^(scute|nuchal)/.test(p.name))) {
          profile(s,.28,.12);
          band(s,[0,.22],'EdgeTone');
        }
      }
    } else {
      // Belly shields and a broken dorsal stripe follow the coiled spine.
      for (const s of plan.segments.filter(p=>/^(coils|body\d*)$/.test(p.name))) {
        profile(s,.065,.035,.34);
        band(s,[.78,1],'Belly');
        for(let i=1;i<s.stations.length-1;i+=4) band(s,[0,.29],'DeepTone',[i/(s.stations.length-1),(i+1)/(s.stations.length-1)]);
      }
    }
  }
  if (family==='teleost' || family==='chondrichthyan') {
    const ray = !!parts.wing0R, shark = family==='chondrichthyan' && !ray;
    if (!parts.prickle0R) profile(torso,ray ? .04 : .105,ray ? .17 : .085,.68);
    if (shark) face(1.06,1.04,1.15,1.08);
    // Keep the purpose-built fish eye and gill plates on their authored sockets.
    for (const o of head.ornaments) {
      if (/^eye(Iris|Pupil)$/.test(o.name)) o.radii = o.radii.map(r => r*1.12);
      if (o.name==='gill') o.radii = o.radii.map(r => r*1.32);
    }
    for (const s of plan.segments.filter(p=>/^(dorsal|anal|pectoral|pelvic|caudal|wing\d)/.test(p.name))) {
      profile(s,.08,.19);
      band(s,[0,.2],'DeepTone');
      band(s,[.83,1],'EdgeTone');
    }
  }
  if (family==='cetacean' || family==='pinniped') {
    const seal = family==='pinniped';
    face(seal?1.12:1.055,1.04,seal?1.19:1.14,1.06);
    profile(torso,seal ? .15 : .085,seal ? .12 : .08,.63);
    profile(neck,seal ? .14 : .09);
    profile(parts.tailStock,-.08,.13);
    for (const s of plan.segments.filter(p=>/Flip|Paddle|^fluke|^foreTip|^dorsalFin/.test(p.name))) {
      profile(s,.08,.17);
      band(s,[.81,1],'DeepTone');
    }
  }
  if (family==='cephalopod') {
    const shell = id==='nautilus';
    profile(torso,shell ? .04 : .15,shell ? .03 : .12,.42);
    profile(parts.siphon,.23);
    if (!shell) band(torso,[.68,1],'EdgeTone');
    face(1.07,1.09,1.18,1.03);
    for (const s of plan.segments.filter(p=>/^(arm|tentacle)/.test(p.name))) {
      profile(s,.12,.15,.27);
      band(s,[.68,1],'EdgeTone');
      if (!shell) for (let i=1;i<s.stations.length-1;i+=2) {
        band(s,[.71,.9],'DeepTone',[i/(s.stations.length-1),(i+1)/(s.stations.length-1)]);
      }
    }
  }
  if (family==='primate') {
    const ape = !!parts.knuckleR;
    face(1.09,ape?1.14:1.06,1.09,1.08);
    profile(torso,ape ? .18 : .11,.065,.73);
    profile(upperArmR,.2,.16);
    profile(parts.foreArmR,ape ? .26 : .14,.17);
    profile(parts.handR,.1);
    band(parts.foreArmR,[.25,.75],'DeepTone',[.62,1]);
    if (!parts.clawAR) digits(plan,parts.knuckleR||parts.palmR,4,ape ? .1 : .29,true);
  }
  if (family==='theropod') {
    face(1.1,1.14,1.13,1.12);
    profile(torso,.14,.09,.38);
    profile(thighR,.28,.22);
    profile(parts.shinR,.13);
    profile(parts.tailStiff,.17,.15,.22);
    for (const part of [torso,parts.tailStiff].filter(Boolean)) {
      band(part,[0,.16],'DeepTone');
      band(part,[.75,1],'EdgeTone');
    }
    for (const o of head.ornaments.filter(o=>o.name.startsWith('tooth'))) {
      o.radii = o.radii.map(r=>r*1.16);
      o.spine.at(-1)[2] *= 1.16;
    }
  }
  if (family==='pterosaur' || family==='plesiosaur') {
    face(1.07,1.08,1.13,1.07);
    profile(torso,.13,.12,.65);
    profile(parts.longNeck,.13,.11,.24);
    profile(parts.wingCoreR,.16);
    for (const s of plan.segments.filter(p=>/Flip|^foreTip|^hindTip/.test(p.name))) {
      profile(s,.12,.2);
      band(s,[.8,1],'DeepTone');
    }
  }
  if (family==='macropod') {
    face(1.08,1.04,1.12,1.05);
    profile(parts.trunk,.12,.09);
    profile(thighR,.32,.23);
    profile(parts.shinR,.19);
    profile(hindPawR,.13,-.08);
    profile(parts.tail,.21,.16,.21);
    band(parts.trunk,[0,.26],'EdgeTone');
    band(parts.tail,[.72,1],'EdgeTone');
  }
  if (family==='avian') {
    face(1.04,1.07,1.13,1.02);
    if (parts.flipperR) {
      profile(torso,.1,.12,.44);
      profile(parts.mantle,.1,.12,.44);
      profile(parts.flipperR,.22,.1);
      band(parts.flipperR,[.77,1],'Belly');
    } else {
      profile(torso,.14,.16,.47);
      profile(thighR,.24,.18);
      profile(parts.tarsusR,.08);
      profile(parts.toeFR,.22,.17);
    }
  }
  if (paint.length) plan.paint = [...paint,...(plan.paint||[])];
  plan.bodyForm = family==='cephalopod' ? 'mantle' : 'family';
  return true;
}
