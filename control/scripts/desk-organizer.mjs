import {writeFileSync,mkdirSync} from 'node:fs';
import {loadManifold} from '../lib/graph/scene/manifold-union.js';
import {toolingStl} from '../lib/graph/tooling/mould-io.js';
const {Manifold:M,CrossSection:C}=await loadManifold();
const dir=process.argv[2]||'organizer';
mkdirSync(dir);
function rect(x,y,w,d,r){
  return C.square([w-2*r,d-2*r]).offset(r,'Round',2,48).translate([x+r,y+r]);
}
function bin(x,y,w,d,r,h){
  const path=rect(x,y,w,d,r);
  return path.subtract(path.offset(-2.4)).extrude(h);
}
const pieces=[rect(0,0,304,242,11).extrude(3.2),
  bin(6,6,153,120,15,20), bin(184,6,114,55,12,26), bin(184,68,114,58,12,26),
  bin(6,151,153,85,14,46), bin(184,151,114,85,14,35)];
for(const x of [54,104])pieces.push(M.cube([2.4,82,40]).translate([x,152,0]));
for(const [x,y,r,h] of [[217,195,27,82],[269,211,17,65],[269,173,15,53]])
  pieces.push(M.cylinder(h,r,r,80).subtract(M.cylinder(h+1,r-2.4,r-2.4,80)).translate([x,y,0]));
writeFileSync(dir+'/organizer.stl',toolingStl(M.union(pieces)));
writeFileSync(dir+'/request.json',JSON.stringify({units:'mm',bed:[200,200,200],source:'organizer.stl',floor:3.2,clearance:.22},null,2));
