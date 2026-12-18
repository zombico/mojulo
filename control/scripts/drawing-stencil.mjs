import {writeFileSync,mkdirSync} from 'node:fs';
import {loadManifold} from '../lib/graph/scene/manifold-union.js';
import {toolingStl} from '../lib/graph/tooling/mould-io.js';
const {Manifold:M}=await loadManifold();
const dir=process.argv[2]||'drawing-stencil';
mkdirSync(dir,{recursive:true});
const round=(x,y,w,h,r)=>M.union([
 M.cube([w-2*r,h,6]).translate([x+r,y,-1]),M.cube([w,h-2*r,6]).translate([x,y+r,-1]),
 ...[x+r,x+w-r].flatMap(cx=>[y+r,y+h-r].map(cy=>M.cylinder(6,r,r,40).translate([cx,cy,-1])))
]);
const stock=round(0,0,432,54,7).intersect(M.cube([432,54,3.2]));
const holes=[];
const hole=(x,y,d,n=96)=>holes.push(M.cylinder(7,d/2,d/2,n).translate([x,y,-2]));
for(const [x,d] of [[23,32],[61,28],[96,24],[144,34],[187,18],[217,26],[247,18],[288,34]])hole(x,27,d);
for(const [x,d,n] of [[329,26,6],[366,30,5],[403,32,3]])hole(x,27,d,n);
for(const x of [187,247])for(const y of [9,45])hole(x,y,8);
for(const x of [23,61,96,144,217,288,329,366,403])for(const y of [4,50])holes.push(round(x-4,y-1,8,2,.7));
const plate=stock.subtract(M.union(holes));
writeFileSync(dir+'/stencil.stl',toolingStl(plate));
writeFileSync(dir+'/request.json',JSON.stringify({source:'stencil.stl',units:'mm',bed:[200,200,200],margin:5,gap:4,clearance:.22},null,2));
