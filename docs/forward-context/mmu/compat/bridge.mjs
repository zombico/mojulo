import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {columns,spec} from './world.mjs';
import {make as forcing} from '../irq/engine.mjs';
export function fresh(){return columns(JSON.parse(gunzipSync(readFileSync(new URL('terrain.gz',import.meta.url)))))}
export function weather(w,side){
 if(!w.apply([{op:'rain',region:'coast',on:side==='C'},{op:'rain',region:'inland',on:side==='I'}]).ok)throw Error('weather');
}
export function sensed(seed){
 const w=fresh(),rain=[],flip=[];
 let last;
 for(const side of forcing(seed).rain){
   if(side!==last)weather(w,side);
   const c=w.sample(...spec.weatherProbes.C).rain,i=w.sample(...spec.weatherProbes.I).rain;
   if(c===i)throw Error('ambiguous weather');
   const now=c?'C':'I';
   if(rain.length)flip.push(+(now!==rain.at(-1)));
   rain.push(now);last=side;
 }
 return {rain,flip};
}
