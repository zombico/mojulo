// Shrine Lite 07–08. Work on one transparent part at a time. The brush owns
// the gesture. The sheet owns the cut. Only the compositor knows the order.
import { canvas } from '../../../scripts/from-memory/brush.mjs';
import { strHash } from '../city/plan/dice.js';
import { expandNeoRembrandt } from '../neo-rembrandt/index.js';
import { newBrush, dragBrush, dipBrush, brushLevel } from '../paint-2d/index.js';
import { paintPicture } from '../paint-2d/painter.js';
import { compileSheet, fitCuts } from '../jigsaw-sand/sheets.js';
import { lightAdvice } from './placement.js';

import { color, requirePainting } from './limits.js';

const bytes=s=>s.slice(1).match(/../g).map(v=>parseInt(v,16));
export function frame(spec){
  const {w=640,h=360,paper='#f2dfb9',seed=1,finish=0,layers=[]}=requirePainting(spec).spec;
  return {w,h,paper,seed,finish,layers};
}

function polygon(points,w,h,draw){
  const ys=points.map(p=>p[1]);
  for(let y=Math.max(0,Math.floor(Math.min(...ys)));y<Math.min(h,Math.max(...ys));y++){
    const cuts=[],scan=y+.5;
    points.forEach(([x0,y0],i)=>{
      const [x1,y1]=points[(i+1)%points.length];
      if((y0>scan)!==(y1>scan)) cuts.push(x0+(x1-x0)*(scan-y0)/(y1-y0));
    });
    cuts.sort((a,b)=>a-b);
    for(let j=0;j<cuts.length;j+=2)
      for(let x=Math.max(0,Math.ceil(cuts[j]-.5));x<Math.min(w,cuts[j+1]-.5);x++) draw(y*w+x);
  }
}

function circle(w,h,cx,cy,r,draw){
  for(let y=Math.max(0,Math.floor(cy-r));y<Math.min(h,cy+r);y++)
    for(let x=Math.max(0,Math.floor(cx-r));x<Math.min(w,cx+r);x++){
      const coverage=Math.min(1,r+.5-Math.hypot(x+.5-cx,y+.5-cy));
      if(coverage>0) draw(y*w+x,coverage);
    }
}

function layerPixels(layer,w,h,seed) {
  const {id,marks,opacity=1,offset=[0,0],capacity=32000}=layer;
  const rgba=new Float32Array(w*h*4);
  function lay(k,col,a,tint=0){
    const i=k*4;
    for(let c=0;c<3;c++) rgba[i+c]+=a*(Math.max(0,Math.min(255,col[c]+tint))-rgba[i+c]);
    rgba[i+3]+=a*(1-rgba[i+3]);
  }
  const partSeed=strHash(seed+'|'+id);
  const sheet=canvas(w,h,'000000',partSeed,1,lay);
  let pen=newBrush({seed:partSeed,capacity}),dots=0;
  for(const [index,m] of marks.entries()){
    const {tool='brush',color:hex,points,width=6,opacity:a=1,tip=.55,spacing=8}=m;
    const col=bytes(hex);
    if(tool==='fill'){
      polygon(points,w,h,k=>lay(k,col,a));
    } else if(tool==='brush'){
      sheet.stroke(hex.slice(1),width,a,points.flat(),tip);
    } else if(tool==='ink'){
      if(m.dip!==undefined) pen=dipBrush(pen,m.dip);
      const pass=dragBrush(pen,{w,h},{points,width,seed:index,pressure:a});
      pen=pass.state;
      pass.deposit.forEach((mass,k)=>{if(mass) lay(k,col,1-Math.exp(-mass));});
    } else {
      const strokeId=id+'-'+index;
      const {marks:expanded}=expandNeoRembrandt({marks:[{kind:'rBrush',mode:'2d',role:id,points,
        matter:{phase:'ink',mode:'2d',envelope:{profile:'ink-pen',width}},
        print:{mode:'stamp',strokeId,spacingPx:spacing,die:{family:'doubleDot',radius:width/2}}}]});
      for(const dot of expanded) if(dot.kind==='circle'&&dot.rBrushStrokeId===strokeId){
        dots++;
        circle(w,h,dot.cx,dot.cy,dot.r,(k,v)=>lay(k,col,a*v*(dot.opacity??1)));
      }
    }
  }
  // Keep even the faintest visible edge, not only the silhouette at 50% alpha.
  let left=w,right=-1,top=h,bottom=-1;
  for(let i=0;i<w*h;i++) if(rgba[i*4+3]>=.5/255){
    const x=i%w,y=Math.floor(i/w);
    left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);
  }
  if(right<0) throw Error('Part '+id+' left no visible pigment inside the canvas.');
  const mw=right-left+1,mh=bottom-top+1;
  const pixels=new Uint8ClampedArray(mw*mh*4);
  for(let y=0;y<mh;y++) for(let x=0;x<mw;x++){
    const k=((y+top)*w+x+left)*4,i=(y*mw+x)*4,a=rgba[k+3];
    if(!a) continue;
    for(let c=0;c<3;c++) pixels[i+c]=rgba[k+c]/a;
    pixels[i+3]=a*255;
  }
  return {id,mw,mh,opacity,at:[left+offset[0],top+offset[1]],pixels,
    brush:sheet.count(),dots,ink:brushLevel(pen).remaining};
}

export function paint(spec,guide) {
  const {w,h,paper,seed,finish,layers}=frame(spec);
  if(!guide&&!layers.length) throw Error('Supply painting.layers or project a course from a book and camera.');
  const advice=spec.accent===undefined?undefined:lightAdvice(spec.accent);
  const ids=layers.map(l=>l.id);
  const parts=layers.map(l=>layerPixels(l,w,h,seed));
  const {rgb}=canvas(w,h,paper.slice(1),seed);
  const owner=new Uint8Array(w*h),lit=new Uint8Array(w*h).fill(1);
  if(guide){
    for(const floor of guide.floors){
      const col=bytes(color(floor.fill)?floor.fill:'#678995');
      polygon(floor.points,w,h,k=>rgb.set(col,k*3));
    }
    for(const [p,c] of [[guide.exit,[255,207,72]],[guide.feet,[254,85,61]]])
      if(p) circle(w,h,...p,Math.max(3,h/90),k=>rgb.set(c,k*3));
  }
  const ground=rgb.slice();
  let atlas;
  if(parts.length){
    // Stable slot order lets the artist change depth without repacking.
    const cards=ids.sort().map(id=>({id,subject:id}));
    const pixels=Math.max(32,...parts.map(p=>Math.max(p.mw,p.mh)+4));
    const sheet=compileSheet({file:'parts.png',cards,pixels,gutter:2});
    const data=new Uint8ClampedArray(sheet.width*sheet.height*4);
    for(const {id,crop:[x,y]} of sheet.slots){
      const p=parts.find(v=>v.id===id);
      for(let j=0;j<p.mh;j++) data.set(p.pixels.subarray(j*p.mw*4,(j+1)*p.mw*4),((y+2+j)*sheet.width+x+2)*4);
      p.crop=[x+2,y+2,p.mw,p.mh];
    }
    const cuts=fitCuts(sheet,data);
    if(cuts.some((cut,i)=>cut.some((n,j)=>n!==sheet.slots[i].crop[j]))) throw Error('Part exceeded its slot.');
    atlas={data,w:sheet.width,h:sheet.height};
    for(const [i,p] of parts.entries()){
      const [sx,sy]=p.crop,[left,top]=p.at;
      p.covered=0;
      for(let y=Math.max(0,-top);y<Math.min(p.mh,h-top);y++)
        for(let x=Math.max(0,-left);x<Math.min(p.mw,w-left);x++){
          const s=4*((y+sy)*atlas.w+x+sx),k=(y+top)*w+x+left,a=data[s+3]/255*p.opacity;
          if(!a)continue;
          for(let c=0;c<3;c++) rgb[3*k+c]+=a*(data[s+c]-rgb[3*k+c]);
          if(a>=.5){owner[k]=i+1;p.covered++;}
        }
    }
  }
  const flat=rgb.slice();
  let strokes=0;
  if(finish>0){
    const standers=parts.map(({mw,mh},i)=>({id:i+1,mw,mh}));
    const pass=paintPicture({standers},{w,h,rgb,seen:{owner,lit}},{seed,accents:0});
    strokes=pass.strokes;
    for(let k=0;k<rgb.length;k++) rgb[k]+=finish*(pass.rgb[k]-rgb[k]);
  }
  const visible=new Uint32Array(parts.length+1);
  for(const i of owner)visible[i]++;
  return {w,h,rgb,flat,ground,atlas,report:{w,h,seed,finish,strokes,advice,guide,
    parts:parts.map(({pixels,...p},i)=>({...p,visible:visible[i+1]}))}};
}
