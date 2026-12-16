// Physical signboards in the host's units. The origin is the base of the
// mounting hardware. Local +X reads right, +Z up, with the front on -Y.
import { guideArt, posterArt } from './art.js';
import { pasteupSheets, sheetGrid } from './pasteup.js';
import { signInk } from './ink.js';

const styles = {
  plain: ['#21344b','#fff9ea','#73d8ca'],
  shop: ['#462738','#fff3ce','#efa953'],
  warning: ['#ffbd31','#192433','#192433'],
  guide: ['#08604d','#fffced','#ffcc45'],
  poster: ['#163956','#fff2ca','#ff9762'],
};
const arrows = ['up','up-right','right','down-right','down','down-left','left','up-left'];
const number = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
const color = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
function check(ok, message) {
  if (!ok) throw new Error('signboards: ' + message);
}
function label(v) {
  check(typeof v === 'string' && /^[a-zA-Z0-9 ]{1,48}$/.test(v) && v.trim(), 'use 1–48 letters A–Z, numbers or spaces');
  return v.trim().toUpperCase();
}

// Layer boxes are fractions of the front, measured from bottom left. Text
// uses the actual aspect ratio so narrow labels shrink instead of clipping.
function layout(spec, aspect, bg, ink, accent) {
  const { style = 'plain', symbol = 'peak', layers = [] } = spec;
  const title = spec.text === undefined ? '' : label(spec.text);
  const sub = spec.detail === undefined ? '' : label(spec.detail);
  const arrow = arrows.indexOf(spec.arrow);
  check(arrow >= 0 || spec.arrow === undefined, 'unknown arrow direction');
  check(spec.arrow === undefined || style === 'guide', 'use a guide or an arrow layer');
  check(['peak','citrus','wave'].includes(symbol) && (spec.symbol === undefined || style === 'poster'), 'poster symbol must be peak, citrus or wave');
  check(Array.isArray(layers) && layers.length <= 16, 'layers must be an array of at most 16 elements');
  check(title || (style === 'plain' && layers.length && !sub), 'supply text or a plain board with layers');
  const out = [];
  const art = (points, fill, depth) => out.push({ corners: points.map(([x,z]) => [x-.5,-depth,z-.5]), fill });
  const rect = (x,z,w,h,c,y) => art([[x,z],[x+w,z],[x+w,z+h],[x,z+h]],c,y);
  function text(s,x,z,w,h,c,y) {
    for (const tri of signInk(s,w*aspect*100,h*100,z*100,h*87))
      art(tri.map(([u,v]) => [x+w/2+u/(100*aspect),v/100]),c,y);
  }
  if (style === 'poster' || style === 'guide') {
    const guide = style === 'guide';
    const faces = guide
      ? guideArt({ label: title, header: sub, arrow: arrow < 0 ? 0 : arrow, warning: !!sub, white: ink, green: bg, yellow: accent })
      : posterArt({ name: title, line: sub, symbol, bg, accent, ink: ink, light: ink });
    for (const f of faces) out.push({ ...f, corners: f.corners.map(([x,y,z]) =>
      guide ? [x/6.8,y/2.45,(z-6.225)/2.45] : [x/12,y/4.6,z/4.6]) });
  } else {
    rect(0,0,1,1,bg,0);
    if (style === 'shop') {
      for (const z of [.066,.91]) rect(.025,z,.95,.024,accent,.004);
    }
    const inset = style === 'warning' ? .16 : .05;
    if (style === 'warning') {
      rect(.025,.08,.103,.84,accent,.004);
      for (let i=0; i<4; i++) {
        const z = .1+i*.19;
        art([[.025,z],[.128,z+.09],[.128,z+.17],[.025,z+.08]],bg,.008);
      }
    }
    const w = .95-inset;
    if (title) text(title,inset,sub ? .405 : .18,w,sub ? .44 : .64,ink,.01);
    if (sub) text(sub,inset,.145,w,.205,style === 'shop' ? accent : ink,.01);
  }
  layers.forEach((layer,i) => {
    check(layer && Array.isArray(layer.box) && layer.box.length === 4 && layer.box.every(v=>number(v,0,1)), 'layer box needs [x,z,width,height] fractions');
    const { box:[x,z,w,h], fill=ink, kind } = layer, depth = .03+i*.003;
    check(w>0 && h>0 && x+w<=1.000001 && z+h<=1.000001 && color(fill), 'layer outside board or invalid fill');
    if (kind === 'rect') rect(x,z,w,h,fill,depth);
    else if (kind === 'text') text(label(layer.text),x,z,w,h,fill,depth);
    else if (kind === 'ellipse') art(Array.from({length:32},(_,k) =>
      [x+w*(1+Math.cos(k*Math.PI/16))/2,z+h*(1+Math.sin(k*Math.PI/16))/2]),fill,depth);
    else if (kind === 'arrow') {
      const direction = arrows.indexOf(layer.arrow ?? 'up');
      check(direction >= 0,'unknown arrow direction');
      const a = direction*Math.PI/4;
      for (const shape of [[[-.1,-.45],[.1,-.45],[.1,.12],[-.1,.12]], [[-.36,.1],[.36,.1],[0,.48]]])
        art(shape.map(([u,v]) => [x+w*(.5+u*Math.cos(a)+v*Math.sin(a)),z+h*(.5+v*Math.cos(a)-u*Math.sin(a))]),fill,depth);
    } else check(false,'layer kind must be text, rect, ellipse or arrow');
  });
  return out;
}

export function composeSign(spec, index = 0) {
  check(spec && typeof spec === 'object' && !Array.isArray(spec),'expected an object');
  const { style='plain', mount='wall', width=3, height=1, at=[0,0,0], yaw=0, both=false, id } = spec;
  check(style === 'pasteup' || Object.hasOwn(styles,style) && typeof style === 'string','unknown style');
  check(['wall','post','pair','hanging'].includes(mount),'unknown mount');
  check(number(width,.001,1e6) && number(height,.001,1e6),'invalid width or height');
  const rise = spec.rise ?? (mount === 'wall' ? 0 : mount === 'hanging' ? height*.45 : height*1.5);
  check(number(rise,0,1e6) && (mount !== 'wall' || !rise),'invalid mount rise');
  check(Array.isArray(at) && at.length === 3 && at.every(v=>number(v,-1e9,1e9)) && number(yaw,-1e6,1e6),'expected finite at [x,y,z] and yaw in degrees');
  check(typeof both === 'boolean' && (id === undefined || typeof id === 'string' && id.trim()),'invalid both or id');
  const out = [], group = 'signboard:'+(id ?? index), a = yaw*Math.PI/180, c = Math.cos(a), s = Math.sin(a);
  function face(points, fill, front) {
    const corners = points.map(([x,y,z]) => [at[0]+x*c-y*s,at[1]+x*s+y*c,at[2]+z]);
    const [p,q,r] = corners, u = q.map((v,i)=>v-p[i]), v = r.map((n,i)=>n-p[i]);
    const n = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const len = Math.hypot(...n);
    if (!len) return;
    const reverse = front && (n[0]*s-n[1]*c)*front < 0;
    if (reverse) corners.reverse();
    const normal = n.map(t=>t/len*(reverse ? -1 : 1));
    out.push({ group, corners, normal, outNormal:normal, fill });
  }
  if (style === 'pasteup') {
    check(mount==='wall' && !both && !spec.layers && !spec.arrow && !spec.symbol,'pasteups use a single wall face and printed designs');
    const run = pasteupSheets(spec);
    for (const sheet of run.sheets) for (const f of sheet.faces)
      face(f.points.map(([x,z])=>[x-run.width/2,-f.depth,z]),f.fill,1);
    return out;
  }
  const [bg,ink,accent] = styles[style].map((c,i) => spec[['background','ink','accent'][i]] ?? c);
  check([bg,ink,accent].every(color),'use #RRGGBB colors');
  const art = layout(spec,width/height,bg,ink,accent);
  function box(x,z,w,d,h,fill) {
    const p = [z,z+h].flatMap(t=>[[x-w/2,-d/2,t],[x+w/2,-d/2,t],[x+w/2,d/2,t],[x-w/2,d/2,t]]);
    for (const ids of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]) face(ids.map(i=>p[i]),fill);
  }
  const base = mount === 'hanging' ? 0 : rise, depth = Math.min(width,height)*.085;
  box(0,base,width,depth,height,'#485361');
  if (rise) for (const x of mount === 'post' ? [0] : [-width*.33,width*.33]) {
    box(x,base ? 0 : height,depth*.85,depth*.85,rise,'#53616a');
    if (base) box(x,0,depth*1.7,depth*1.7,Math.min(rise,depth*1.5),'#394551');
  }
  for (const side of both ? [1,-1] : [1]) for (const f of art)
    face(f.corners.map(([x,y,z])=>[side*x*width,side*(-depth*.53+y*height),base+(z+.5)*height]),f.fill,side);
  return out;
}

export function signboardFaces(boards) {
  if (boards === undefined) return [];
  check(Array.isArray(boards) && boards.length <= 64,'expected up to 64 boards');
  const designs = new Map(), ids = new Set();
  let papers=0;
  return boards.flatMap((b,i) => {
    const id = String(b?.id ?? i);
    check(!ids.has(id),'duplicate id '+id);
    ids.add(id);
    if (b?.use !== undefined) check(designs.has(b.use),'use must name an earlier board');
    const spec = b?.use === undefined ? b : { ...designs.get(b.use), ...b };
    if (spec?.style==='pasteup') {
      const {columns,rows}=sheetGrid(spec);
      papers+=columns*rows;
      check(papers<=96,'expected up to 96 sheets across all pasteups');
    }
    const faces = composeSign(spec,i);
    // Reuse the design and its support. Placement belongs to each instance.
    if (spec.id) {
      const design = { ...spec };
      for (const key of ['at','yaw','id','use']) delete design[key];
      designs.set(id,design);
    }
    return faces;
  });
}
