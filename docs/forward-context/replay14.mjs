import {crossing} from './crossing14.mjs';
import {readFileSync} from 'node:fs';
const run=await crossing(process.argv[2]);
const data=[[0,85,300],[1,0,300],[1,85,300],[1,85,500]].map(params=>{
  let frames;
  const result=run('48-distance',.52,...params,0,h=>{
    frames=h.frames.map(f=>[f.collision.min[2],h.fields[f.field][0],f.available,f.person?.feet[2]??null]);
  });
  return {params,frames,result};
});
console.log(readFileSync('replay14.template','utf8').replace('DATA14',JSON.stringify(data)));
