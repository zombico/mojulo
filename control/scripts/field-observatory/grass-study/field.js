import {grassTuft} from '../../../lib/graph/vegetation/grass.js';
import {mulberry32} from '../../../lib/graph/vegetation/grow.js';
const {sin,cos,PI}=Math;
export const height=(x,y)=>.19*sin(y*.59+x*.55)+.14*cos(x*1.1-y*.25)+.018*y;
export function field(){
  const r=mulberry32(41),out=[];
  for(let i=0;i<8500;i++){
    const y=r()*23-6,x=(r()-.5)*(10+.83*(y+6)),a=r()*PI*2;
    const patch=sin(.78*x+.63*y)+.6*cos(1.2*y-x)+.24*sin(3*x+y);
    out.push(x,y,height(x,y)-.025,(.38+.44*r())*(1+.18*patch),cos(a),sin(a),r()*.22+patch*.13,Math.floor(r()*4));
  }
  return new Float32Array(out);
}
export function mesh(mode){
  const out=[];
  if(!mode){
    for(const {p,c} of grassTuft('meadow',{level:'L0'}))
      for(const v of p)out.push(...v,0,...c.map(k=>k/255),0);
  }else{
    const levels=mode===3?2:1;
    for(let k=0;k<(mode===1?1:3);k++){
      const a=k*PI/3;
      function vertex(u,v){
        const w=(u-.5)*.94,bend=mode===3?.21*v*v*(k===1?-1:1):0;
        out.push(w*cos(a)-bend*sin(a),w*sin(a)+bend*cos(a),v,mode,u,1-v,k,0);
      }
      for(let j=0;j<levels;j++){
        const l=j/levels,h=(j+1)/levels;
        vertex(0,l);vertex(1,l);vertex(1,h);vertex(0,l);vertex(1,h);vertex(0,h);
      }
    }
  }
  return new Float32Array(out);
}
export function svg(seed){
  const r=mulberry32(770+seed);
  let s='<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">';
  for(let i=0;i<32;i++){
    const x=92+72*r(),dx=(r()-.5)*192,y=48+Math.abs(dx)*.94+66*r(),w=3+6*r();
    const tip=Math.min(254,Math.max(2,x+dx)),mid=x+.23*dx;
    const tint=r()<.1?'#d9b76a':['#93ae47','#bec963','#739536','#608542','#a2b854'][i%5];
    s+='<path fill="'+tint+'" d="M'+x+' 257 Q'+mid+' '+(y-4)+' '+tip+' '+y+' Q'+(mid+w*1.35)+' '+(y+10)+' '+(x+w)+' 257Z"/>';
  }
  for(let j=0;j<2;j++){
    const x=105+44*r(),t=x+(r()-.5)*112,y=9+42*r();
    s+='<path d="M'+x+' 256 Q'+x+' 128 '+t+' '+y+'" stroke="#c5bd6f" stroke-width="1.7" fill="none"/>';
    for(let k=0;k<13;k++){
      const v=k*2.2,h=t+(x-t)*v/125;
      s+='<ellipse cx="'+h+'" cy="'+(y+v)+'" rx="1.5" ry="5" fill="#ebcf86" transform="rotate('+(k%2?32:-32)+' '+h+' '+(y+v)+')"/>';
    }
  }
  return s+'</svg>';
}
export async function atlas(){
  const size=256,layers=4,pixels=new Uint8Array(size*size*layers*4);
  const c=document.createElement('canvas');c.width=c.height=size;
  const g=c.getContext('2d',{willReadFrequently:true});
  for(let k=0;k<layers;k++){
    const img=new Image();img.src='data:image/svg+xml,'+encodeURIComponent(svg(k));
    await img.decode();g.clearRect(0,0,size,size);g.drawImage(img,0,0);
    pixels.set(g.getImageData(0,0,size,size).data,k*size*size*4);
  }
  return {size,layers,pixels,linear:true};
}
export function ground(){
  const out=[];
  function v(x,y){out.push(x,y,height(x,y),4,.36,.43,.19,0);}
  for(let x=-20;x<20;x+=.5)for(let y=-7;y<20;y+=.5){
    v(x,y);v(x+.5,y);v(x,y+.5);v(x+.5,y);v(x+.5,y+.5);v(x,y+.5);
  }
  return new Float32Array(out);
}
