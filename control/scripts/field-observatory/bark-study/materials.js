import {growBark} from '../../../lib/graph/vegetation/bark.js';
import {size,diameter,random,noise,vector,readMask} from './vector.js';
const tile=Math.PI*diameter/2;
export function growth(){
  const history=Array.from({length:60},(_,i)=>diameter*.5*Math.sqrt((i+1)/60));
  return growBark(history,'oak',{rows:size,seed:41,sector:.5,height:tile});
}
export function raster(){
  const b=growth(),m=b.render(size/b.C);
  const pixels=new Uint8ClampedArray(size*size*4);
  for(let i=0;i<size*size;i++){
    for(let j=0;j<3;j++)pixels[i*4+j]=m.color[i*3+j];
    pixels[i*4+3]=255*m.height[i]/m.hT;
  }
  return {pixels};
}
export function fissures(b){
  const byId=new Map(),segments=[];
  b.rows.forEach((row,y)=>{
    for(const {id,u,g} of row){
      const x=size*u/b.C;
      let line=byId.get(id);
      // A crack can wrap from the last row to the first. Never join
      // separated runs through the middle of the texture.
      if(!line||line.last!==y-1){
        line={points:[],width:0};byId.set(id,line);segments.push(line);
      }
      line.last=y;
      const last=line.points.at(-1);
      const shift=last?size*Math.round((last[0]-x)/size):0;
      line.points.push([x+shift,size-1-y]);
      line.width+=size*g/b.C;
    }
  });
  return segments.filter(l=>l.points.length>1).map(({points,width})=>({points,width:width/points.length}));
}
export async function hybridBark(){
  const b=growth(),svg=vector(fissures(b),true),mask=await readMask(svg);
  const pixels=new Uint8ClampedArray(mask.length);
  const at=(x,y)=>mask[4*(Math.min(size-1,Math.max(0,y))*size+((x+size)%size))]/255;
  const rand=random();
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=4*(y*size+x);
    const u=x+Math.round(10*(noise(x/65,y/62)-.5)+3*(noise(x/17,y/27)-.5));
    const ridge=at(u,y);
    const rise=(2*ridge+at(u-1,y)+at(u+1,y)+at(u-2,y)+at(u+2,y)+at(u,y-1)+at(u,y+1))/8;
    const grain=rand()-.5,fine=noise(x/3,y/7),flake=noise(x/10,y/29);
    const patch=.48*noise(x/62+19,y/88)+.28*noise(x/21,y/22)+.16*noise(x/6,y/6)+.08*fine;
    const moss=Math.max(0,Math.min(1,(patch+.16*y/size+.095*grain-.652)*11));
    const lichen=Math.max(0,Math.min(1,(noise(x/18+29,y/19)*.56+fine*.27+flake*.17-.764)*19));
    const h=.42*ridge+.58*rise;
    const v=(.46+.66*h)*(.67+.41*flake+.28*fine+.24*grain);
    const tuft=.5+.55*fine+.45*grain;
    for(let k=0;k<3;k++){
      const wood=[156,136,116][k]*v;
      const stain=wood*(1-lichen)+[184,189,161][k]*lichen*tuft;
      pixels[i+k]=stain*(1-moss)+[102,120,53][k]*moss*tuft;
    }
    pixels[i+3]=255*(.65*h+.075*fine+.056*grain+.16*moss*tuft+.06*lichen);
  }
  return {pixels,svgBytes:svg.length};
}
