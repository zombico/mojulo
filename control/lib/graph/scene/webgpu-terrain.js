import {channelMotion} from './webgpu-current.js';
// WebGPU-only field supplement. Keep the ordinary engine handoff unchanged.
// Each cell carries two distances in metres, packed into spare texture channels.
import {ATLAS_LAYERS} from '../form/land-read.js';
const byte=x=>Math.round(Math.min(1,Math.max(0,x))*255);
export function dressField(field,land,waters=[]){
  const {nx,ny,dx,x0,y0,weights,grounds}=field;
  const {layers:L,path,dress}=land;
  const trail=Buffer.alloc(nx*ny,255),shore=Buffer.alloc(nx*ny);
  if(path && dress){
    const mask=Buffer.from(path.px,'base64');
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const x=Math.round((x0+i*dx-path.origin[0])/path.cell);
      const y=Math.round((y0+j*dx-path.origin[1])/path.cell);
      if(x<0||y<0||x>=path.size[0]||y>=path.size[1])continue;
      const k=j*nx+i,o=4*(x+y*path.size[0]);
      const z=path.z[0]+mask.readUInt16BE(o+2)*path.z[1]/65535;
      const h=field.z0+field.heights[k]*(field.z1-field.z0)/65535;
      if(Math.abs(z-h)<1.5)trail[k]=mask[o+1];
    }
    // Share the path's coverage. The shader divides it between both atlas tiles.
    const powder=grounds.find(g=>g.id==='path');
    if(powder?.share && dress.clay>0 && L.clayBase){
      const n=ATLAS_LAYERS.indexOf('clay');
      grounds.push({...powder,id:'clay',metres:L.tile[n],mean:L.mean[n]});
      weights.clay=new Uint8Array(nx*ny);
    }
  }
  // Rasterize bounded segments once, including the local water level on slopes.
  for(const {form,line,half} of waters){
    if(form!=='river'&&form!=='ford'&&form!=='brook')continue;
    for(let q=1;q<line.length;q++){
      const [a,b,z]=line[q-1],[x,y,h]=line[q],u=x-a,v=y-b,pad=Math.max(line[q-1][3]??half,line[q][3]??half)+1.25;
      const lo=(a,b,o)=>Math.max(0,Math.floor((Math.min(a,b)-pad-o)/dx));
      const hi=(a,b,o)=>Math.ceil((Math.max(a,b)+pad-o)/dx);
      for(let j=lo(b,y,y0);j<ny&&j<=hi(b,y,y0);j++)for(let i=lo(a,x,x0);i<nx&&i<=hi(a,x,x0);i++){
        const k=i+j*nx,X=x0+i*dx-a,Y=y0+j*dx-b;
        const t=Math.max(0,Math.min(1,(X*u+Y*v)/Math.max(.00001,u*u+v*v)));
        const width=(1-t)*(line[q-1][3]??half)+t*(line[q][3]??half);
        const m=Math.hypot(X-u*t,Y-v*t)-width;
        const rise=field.z0+field.heights[k]*(field.z1-field.z0)/65535-(z+t*(h-z));
        // 0 is dry, 0.6 the bank and 1 the deep channel.
        const wet=byte(.6-.6*Math.max(-2/3,m/1.25,rise/.65));
        shore[k]=Math.max(shore[k],wet);
      }
    }
  }
  if(field.grass)for(let k=0;k<shore.length;k++)field.grass.cover[k]=Math.round(field.grass.cover[k]*(1-Math.min(1,shore[k]/153)));
  field.dressing={motion:channelMotion(waters),fords:waters.filter(w=>w.form==='ford').map(w=>[w.line[0][1],w.half]),trail:trail.toString('base64'),shore:shore.toString('base64'),
    clayBase:L.clayBase,under:L.underBase,moss:L.moss??0,...dress};
}

// A trail's ford is laid in x strips, independently of the river plan.
// Keep the gameplay bed and hazards intact. Only shorten the exported sheet
// where it enters a river, easing the last strip under the receiving surface.
export function fordChannels(payload,waters=[]){
  const channels=new Map();
  payload.faces=(payload.faces??[]).filter(f=>{
    if(!f?.ford || !f.water)return true;
    const [a,b,,d]=f.corners;
    const y=(a[1]+d[1])/2,half=(d[1]-a[1])/2;
    if(!channels.has(y)){
      let end=Infinity,level;
      for(const river of waters){
        if(river.form!=='river')continue;
        for(let i=1;i<river.line.length;i++){
          const [x0,y0,z0]=river.line[i-1],[x1,y1,z1]=river.line[i];
          if(y0===y1)continue;
          const t=(y-y0)/(y1-y0),x=x0+t*(x1-x0);
          if(t<0||t>1||x<=a[0]||x>=end)continue;
          end=x;
          level=z0+t*(z1-z0)-.06;
        }
      }
      channels.set(y,{form:'ford',half,line:[],end,level});
    }
    const {line,end,level}=channels.get(y);
    if(a[0]>=end)return false;
    const at=p=>{
      const x=Math.min(end,p[0]);
      const blend=Math.max(0,1-(end-x)/Math.max(1,half));
      return [x,p[1],blend?p[2]+blend*(level-p[2]):p[2]];
    };
    f.corners=f.corners.map(at);
    f.group='water:ford';
    if(!line.length)line.push([a[0],y,f.corners[0][2]]);
    line.push([f.corners[1][0],y,f.corners[1][2]]);
    return true;
  });
  return [...channels.values()];
}
