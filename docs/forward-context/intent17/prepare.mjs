import fs from 'node:fs';
import {groups,render} from './machines.mjs';
export const probes={birch:false,cedar:true,palm:true,beech:false};
export function packet(k){
 const original=render(k in groups?k:'pine');
 return probes[k]?original.replace('under reserved protection','under the fitted canopy or reserved lane'):original;
}
if(process.argv[1]===new URL(import.meta.url).pathname){
 const [dir,phase]=process.argv.slice(2);
 for(const k of Object.keys(phase==='probe'?probes:groups)){
  const p=dir+'/'+k+'/';fs.mkdirSync(p,{recursive:true});
  fs.copyFileSync('brief.txt',p+'brief.txt');
  if(phase!=='blind'){
   fs.copyFileSync('directions.txt',p+'directions.txt');
   fs.writeFileSync(p+'machine.txt',packet(k));
  }
 }
}
