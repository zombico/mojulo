// Highway furniture uses instanced templates. Girders run in local X.
// Signs face a driver moving along local +Y.
import { HIGHWAY, RAMP, deckAt, highwayDirection } from './highways.js';
import { signInk } from '../city/street-signs.js';

export const SLAB = .54;
const steel = '#56636c', edge = '#87939a', dark = '#35404b', light = '#fff2ca';

// Small section stock. Keep flat faces on pieces repeated over every span.
function box(out, x,y,z, w,d,h, color, bottom = color) {
  const a = x-w/2, b = x+w/2, c = y-d/2, e = y+d/2, l = z-h/2, t = z+h/2;
  const p = [[a,c,l],[b,c,l],[b,e,l],[a,e,l],[a,c,t],[b,c,t],[b,e,t],[a,e,t]];
  for (const indices of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])
    out.push({ corners: indices.map(i => p[i]), fill: indices[1] === 3 ? bottom : color });
}

function panel(out, points, y, fill) {
  const corners = points.map(([x,z]) => [x,y,z]);
  out.push({ corners: y > 0 ? corners.reverse() : corners, fill });
}

function span(width, length) {
  const out = [], count = Math.max(3, Math.ceil(width/3.6)), mid = length/2;
  const depth = HIGHWAY.depth;
  for (let i = 0; i < count; i++) {
    const y = (width-2) * (i/(count-1) - .5);
    box(out, mid,y,-(depth+SLAB)/2, length,.21,depth-SLAB, steel);
    box(out, mid,y,-depth+.085, length,.76,.17, edge, dark);
    box(out, mid,y,-SLAB-.07, length,.68,.15, dark);
    for (const x of [length*.25,length*.75])
      box(out, x,y,-(depth+SLAB)/2, .1,.55,depth-SLAB-.3, edge);
  }
  box(out, mid,0,-.93, .24,width-2,.66, steel,dark);
  for (const side of [-1,1]) {
    // Conduit and recessed lighting between the webs, clear of pier caps.
    const y = side*(width-2)*(.5-1.5/(count-1));
    box(out, mid,y,-.66, length,.13,.24, dark);
    box(out, length*.7,y,-.92, 2.6,.54,.32, edge,steel);
    box(out, length*.7,y,-1.1, 2.34,.41,.07, light);
  }
  return out;
}

function pierTrim(width) {
  const out = [];
  // Concrete collar, compression joint and two reflective bands.
  box(out,0,0,-1.55,width+.38,width+.38,.53,'#989992',steel);
  box(out,0,0,-1.88,width+.12,width+.12,.14,dark);
  for (const z of [-2.24,-2.52]) box(out,0,0,z,width+.022,width+.022,.14,'#e4ac49');
  return out;
}

export function underDeck(d, near, kit) {
  const groups = new Map();
  function place(key, build, transform) {
    if (!groups.has(key)) groups.set(key, { group: 'geocity:' + key, template: build(), transforms: [], near, compact: true, occlude: false, ...kit });
    groups.get(key).transforms.push(transform);
  }
  for (const h of d.highways ?? []) {
    const ax = h.axis === 'x', g = h.stations;
    for (let i = 0; i+2 < g.length; i += 2) {
      const u = g[i], len = Math.round((g[i+2]-u)*100)/100;
      const grade = (g[i+3]-g[i+1])/len;
      place('girders-' + h.w + '-' + len, () => span(h.w,len), {
        pos: ax ? [u,h.at,g[i+1]] : [h.at,u,g[i+1]], rotZ: ax ? 0 : Math.PI/2,
        slope: ax ? [grade,0] : [0,grade],
      });
    }
    for (const p of h.piers) for (const off of p.cols) {
      const width = h.water ? 2.4 : 1.6, z = deckAt(h,p.u)-HIGHWAY.depth;
      const [x,y] = ax ? [p.u,h.at+off] : [h.at+off,p.u];
      if (!h.water && z-d.land.S(x,y) < 3) continue;
      place('pier-trim-' + width, () => pierTrim(width), { pos: [x,y,z] });
    }
  }
  return [...groups.values()];
}

// Original roadside posters. Shared outlines keep the lettering in geometry
// for both interactive scenes and mesh exports.
const posters = [
  ['SUMMIT','OUTDOOR CO','#163956','#ff9762','#71c6bc'],
  ['CITRA','ORANGE SODA','#bc3827','#ffc639','#fff5bd'],
  ['PULSE','RADIO 98','#38235e','#f85188','#73e2ea'],
];

function billboard(index, hand) {
  const out = [], [name, line, bg, accent, ink] = posters[index];
  const x = hand * 2.8;
  // Mast on the parapet. The panel extends into the reserved roadside strip.
  box(out,0,0,.85,.6,.95,1.7,steel);
  box(out,0,.32,4.6,.4,.48,7.8,dark);
  box(out,x,0,8.4,12,.34,4.6,steel,dark);
  for (const z of [6.5,8.4,10.3]) box(out,x,.25,z,11.9,.19,.19,edge);
  for (const dx of [-5,-2.5,0,2.5,5]) box(out,x+dx,.34,8.4,.14,.12,4.5,dark);
  box(out,x,-.34,6,12.3,.98,.16,edge,dark);
  for (const dx of [-4,0,4]) {
    box(out,x+dx,-.78,10.6,.095,1.5,.09,steel);
    box(out,x+dx,-1.43,10.53,.96,.34,.22,dark,light);
  }
  const art = (pts,color,depth) => panel(out,pts.map(([u,v]) => [x+u,8.4+v]),depth,color);
  art([[-5.91,-2.2],[5.91,-2.2],[5.91,2.2],[-5.91,2.2]],bg,-.18);
  const disc = (cx,cz,r,color,depth) => art(Array.from({length:32},(_,i) =>
    [cx+r*Math.cos(i*Math.PI/16),cz+r*Math.sin(i*Math.PI/16)]),color,depth);
  disc(-3.54,0,1.82,accent,-.2);
  if (index === 0) {
    art([[-5.9,-2.19],[-1.23,-2.19],[-3.73,1.21]],ink,-.22);
    art([[-4.65,-2.19],[-.99,-2.19],[-2.74,.38]],'#216579',-.24);
    art([[-4.26,.38],[-3.11,.38],[-3.73,1.21]],light,-.26);
  } else if (index === 1) {
    disc(-3.54,0,1.6,ink,-.22);
    for (let i = 0; i < 8; i++) {
      const polar = (a,r) => [-3.54+r*Math.cos(a),r*Math.sin(a)];
      const a = i*Math.PI/4;
      art([polar(a+.39,.17),polar(a+.055,1.45),polar(a+.39,1.45),polar(a+.73,1.45)],'#f47625',-.24);
    }
  } else {
    for (let i = -5; i <= 5; i++) {
      const u = -3.54+i*.31, v = [.63,1.42,.43,1.05,.57,.28][Math.abs(i)];
      art([[u-.09,-v],[u+.09,-v],[u+.09,v],[u-.09,v]],ink,-.22);
    }
  }
  for (const [text,base,cap,color] of [[name,-.23,1.54,light],[line,-1.44,.63,ink]])
    for (const tri of signInk(text,6.73,cap,base,cap)) art(tri.map(([u,v]) => [u+2.01,v]),color,-.24);
  return out;
}

function gantry(h) {
  const out = [], w = h.w-.44, bays = Math.ceil(w/2);
  for (const side of [-1,1]) box(out,side*w/2,0,3.83,.28,.43,7.66,steel);
  for (const z of [6.55,7.66]) box(out,0,0,z,w+.36,.44,.18,edge,dark);
  for (let i = 0; i < bays; i++) {
    const a = w*(i/bays-.5), b = a+w/bays;
    const z = i%2 ? 7.66 : 6.55, t = 14.21-z;
    panel(out,[[a,z-.08],[b,t-.08],[b,t+.08],[a,z+.08]],0,steel);
  }
  for (let i = 0; i < h.lanes; i++) for (const side of [-1,1]) {
    const x = side*(HIGHWAY.median/2+HIGHWAY.shoulder+HIGHWAY.lane*(i+.5));
    box(out,x,0,6.04,1.4,.38,1.26,'#202c32');
    // Local +X is always the right shoulder of forward traffic.
    const y = -.21*side*(h.traffic === 'left' ? -1 : 1);
    panel(out,[[x-.08,6],[x+.08,6],[x+.08,6.44],[x-.08,6.44]],y,'#59ffac');
    panel(out,[[x-.43,6.06],[x,5.62],[x+.43,6.06]],y,'#59ffac');
  }
  return out;
}

export function aboveDeck(d, guides, seed, near, kit) {
  const groups = new Map(), traffic = d.grammar.traffic, hand = traffic === 'left' ? -1 : 1;
  const sites = [];
  let poster = Math.abs(Math.trunc(seed ?? 1)) % posters.length;
  for (const h of d.highways ?? []) {
    if (h.water || h.boulevard) continue;
    const ax = h.axis === 'x', used = [];
    const pos = (u,offset) => ax ? [u,h.at+offset,deckAt(h,u)] : [h.at+offset,u,deckAt(h,u)];
    const ramps = (d.ramps ?? []).filter(r => r.highway === h.id);
    function place(key, build, u, offset, rotZ) {
      if (!groups.has(key)) groups.set(key, { group: 'geocity:'+key, template: build(), transforms: [], near, compact: true, occlude: false, ...kit });
      groups.get(key).transforms.push({ pos: pos(u,offset), rotZ });
      used.push(u);
      sites.push(pos(u,offset));
    }
    // Anchor at piers, beyond the decision area of a ramp, guide or flyover.
    for (const {u} of h.piers) {
      if (u < h.lo+82 || u > h.hi-82 || used.some(v => Math.abs(v-u)<165)) continue;
      if (d.highways.some(j => j.axis !== h.axis && Math.abs(j.at-u)<55)) continue;
      if (ramps.some(r => Math.abs(r.u0-u)<RAMP.open+30)) continue;
      const [x,y] = pos(u,0);
      // Check across neighbouring corridors too. Two flyovers can put the
      // same advert twice in one sightline, even on different highways.
      if (sites.some(([a,b]) => Math.hypot(x-a,y-b)<120+h.w/2)) continue;
      if (guides.some(g => g.transforms.some(t => Math.hypot(x-t.pos[0],y-t.pos[1])<78))) continue;
      if (used.length % 2) {
        // Avoid the median lighting column at 20 + 48n.
        if (Math.abs(((u-h.lo-20+24)%48)-24)<2) continue;
        place('lane-gantry-'+h.lanes, () => gantry({...h,traffic}), u,0,ax ? -Math.PI/2 : 0);
      } else {
        const dir = (Math.floor(used.length/2)+d.highways.indexOf(h))%2 ? -1 : 1;
        const side = highwayDirection(h.axis,dir,traffic), index = poster;
        place('billboard-'+index, () => billboard(index,hand), u,side*(h.w/2-.19),ax ? -dir*Math.PI/2 : dir > 0 ? 0 : Math.PI);
        poster = (poster+1)%posters.length;
      }
    }
  }
  return [...groups.values()];
}
