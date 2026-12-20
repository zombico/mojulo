import fs from 'node:fs';
import assert from 'node:assert/strict';
export const source=fs.readFileSync('src/gorge.js','utf8');
assert(source.includes(fs.readFileSync('src/bedrock.js','utf8').trim()));
// Inserts only on shared left-wall and shelf samples. Every triangle incident
// on one sample sees the same coordinates, before the original collider builds.
export const adapted=source
 .replace('return[wall(z,y),y,z]',"return L?applyEarth('wall',[wall(z,y),y,z],[left(z)+over(z,y),y,z],sample):[wall(z,y),y,z]")
 .replace('row.push([x-d,h,z])',"row.push(applyEarth('shelf',[x-d,h,z],[x-d,y,z],sample,j))")
 .replace('row.push([x+.18',"row.push(applyEarth('face',[x+.18")
 .replace('1.29*t,h,z])}',"1.29*t,h,z],[x,h,z],sample,j))}");
export function accept(p){return p[2]>=-4&&p[2]<=68&&p[1]<=17}
export function direction(kind,j){
 if(kind==='shelf')return j===60?[-Math.SQRT1_2,-Math.SQRT1_2,0]:[0,-1,0];
 return [-1,0,0];
}
export function collect(){
 const points=[],banks=[];
 function record(kind,p,q,sample,j){
   if(kind==="face"&&p[2]>=-12&&p[2]<=76)banks.push(p);
   if(accept(p))points.push({kind,p,q,f:sample(...q),dir:direction(kind,j),j});
   return p;
 }
 const fn=new Function('applyEarth','$','location',adapted.slice(adapted.indexOf('const contract'),adapted.indexOf('function program'))+';return {bank,center,buf,stats,contract}');
 const scene=fn(record,()=>({}),{hash:'#shared'});
 assert.deepEqual(scene.stats,JSON.parse(fs.readFileSync('src/shared.json')).stats);
 return {...scene,points,banks};
}
