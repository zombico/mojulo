// One byte per texel. Cylindrical head and neck, separate ear islands.
// The map stores only the grain modulation. No lighting or expression is frozen.
export function tattoo(v,start,end) {
 const pixels=new Uint8Array(1024*768).fill(128);
 for(let j=start;j<end;j++){
   const [x,y,z]=v.subarray(j*10,j*10+3),kind=Math.round(v[j*10+9]);
   const turn=.5+Math.atan2(x,y)/(2*Math.PI);
   let u=1024*turn,h=256+z*2,span=1024;
   if(kind===2){u=640*turn;h=518+(z+145)*2;span=640}
   if(kind===1){u=(x<0?736:928)+y*2;h=640+z*2}
   const p=Math.fround(j*Math.fround(.6180339));
   const ink=Math.round(255*(p-Math.floor(p)));
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
     let col=Math.floor(u)+a,row=Math.floor(h)+b;
     const d=(col+.5-u)**2+(row+.5-h)**2;
     if(d>1.32||row<0||row>=768)continue;
     if(kind!==1)col=(col+span)%span;
     const ix=row*1024+col;
     pixels[ix]=Math.round(pixels[ix]+(ink-pixels[ix])*Math.min(1,1.32-d));
   }
 }
 return pixels;
}

import {inflateSync} from 'node:zlib';
import {seedNeck} from './skin-recipe.mjs';

// Sample before the lip split. No seeds depend on the order portraits are opened.
export function bakeActor(actor,i){
 const unpack=s=>inflateSync(Buffer.from(s,'base64'));
 const raw=new Int16Array(Uint8Array.from(unpack(actor.mesh[0])).buffer);
 const f=new Uint16Array(Uint8Array.from(unpack(actor.mesh[1])).buffer);
 const n=raw.length/10,v=new Float32Array((n+205000)*10);
 for(let j=0;j<raw.length;j++)v[j]=raw[j]/(j%10<3?64:j%10===9?1:250);
 let k=n,seed=11+actor.spec.seed;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let j=0;j<f.length;j+=3){
   const a=f[j]*10,b=f[j+1]*10,c=f[j+2]*10;
   if(v[a+9]>1.5)continue;
   const dx=v[b]-v[a],dy=v[b+1]-v[a+1],dz=v[b+2]-v[a+2],x=v[c]-v[a],y=v[c+1]-v[a+1],z=v[c+2]-v[a+2];
   const count=Math.floor((v[a+1]>44?1.1:.25)*Math.hypot(dy*z-dz*y,dz*x-dx*z,dx*y-dy*x)+rand());
   for(let l=0;l<count&&k<n+145000;l++){
     let u=rand(),w=rand();if(u+w>1){u=1-u;w=1-w}
     for(const h of [0,1,2,9])v[k*10+h]=v[a+h]*(1-u-w)+v[b+h]*u+v[c+h]*w;
     k++;
   }
 }
 return tattoo(v,n,seedNeck(v,f,k,900+i));
}
