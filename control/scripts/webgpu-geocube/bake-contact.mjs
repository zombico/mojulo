import {readFileSync,writeFileSync} from 'node:fs';
import {groundContact,contactTypes} from '../../lib/graph/rupa/ground-contact.js';

// Store only changed millimetre fields. Frames are fixed 60 Hz solver ticks.
const maps=[],ids=new Map();
function record(samples){
  const key=Buffer.from(samples).toString('base64');
  if(!ids.has(key)){ids.set(key,maps.length); maps.push(key);}
  return ids.get(key);
}
function take(kind,load){
  const c=groundContact(kind),frames=[];
  for(let i=-18;i<=108;i++){
    if(i===0)c.land(load);
    if(i===78)c.dryOut();
    const lift=Math.max(0,Math.min(1,(i-23)/14));
    const fall=Math.min(1,Math.max(0,-i*Math.sqrt(load)/18));
    const gap=.185*(fall*(1.24-.24*fall)+lift*lift);
    c.step(Math.max(0,.045-gap));
    if(!c.conserved())throw Error('Mass drift');
    const h=c.liquid?c.liquid.fluid.d.map((v,k)=>Math.round((v+c.liquid.h[k])*1000)):c.bed.sand;
    if(Math.min(...h)<0||Math.max(...h)>255)throw Error('Surface outside 8-bit range');
    frames.push([record(h),...c.sole().map(z=>Math.round(z*10000)/10),Math.round(gap*1000)]);
  }
  return frames;
}
const takes=[.5,1,1.4].map(load=>contactTypes.map(k=>take(k,load)));
const page=readFileSync(new URL('contact.html',import.meta.url),'utf8');
writeFileSync(process.argv[2]||'Contact.html',page.replace('/*DATA*/null',()=>JSON.stringify({takes,maps})));
console.log(takes.map(t=>t.map(frames=>[frames[18][1],frames.at(-1)[1]])));
