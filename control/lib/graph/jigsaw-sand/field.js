// The local frame is right, up, front in mm. Views have a common vertical
// axis, front x grows right, right-profile x goes toward the back.
export const materials=['steel','gold','bone','velvet','leather','mail','silk'];
const clamp=x=>Math.max(0,Math.min(1,x));
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};

export const foreground=(data,k,key)=>data[k+3]>=128 && (key!=='blue'||data[k]>.74*data[k+2]);

export function silhouette({width:w,height:h,data},key='alpha',flip=false){
  if(!['alpha','blue'].includes(key)||data.length!==4*w*h)throw Error('Expected RGBA and an alpha or blue key');
  let x0=w,y0=h,x1=-1,y1=-1;
  const mask=new Uint8Array(w*h);
  for(let i=0;i<mask.length;i++){
    const k=4*i;
    if(!foreground(data,k,key))continue;
    mask[i]=1;
    const x=i%w,y=Math.floor(i/w);
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
  }
  if(x1-x0<2||y1-y0<2)throw Error('Empty or degenerate silhouette');
  const index=(u,v)=>Math.round(x0+clamp(flip?1-u:u)*(x1-x0))+w*Math.round(y0+clamp(v)*(y1-y0));
  return {bounds:[x0,y0,x1,y1],at:(u,v)=>mask[index(u,v)],rgb:(u,v)=>{
    const k=4*index(u,v);return [data[k],data[k+1],data[k+2]];
  }};
}

function tag(rgb,part){
  const [r,g,b]=rgb;
  if(part.gilded && r>b*1.32 && r>g*1.08 && g>b*1.06)return 1;
  return materials.indexOf(part.material);
}

export function checkBlock(part,step){
  if(part.rearTone!==undefined&&(!Array.isArray(part.rearTone)||part.rearTone.length!==3||
     part.rearTone.some(x=>!Number.isInteger(x)||x<0||x>255)))throw Error('Expected rearTone as three bytes');
  if(part.ember!==undefined&&typeof part.ember!=='boolean')throw Error('Expected boolean ember');
  if(part.roundLobes!==undefined&&typeof part.roundLobes!=='boolean')throw Error('Expected boolean roundLobes');
  if(!materials.includes(part.material))throw Error('Unknown block material');
  if(!Array.isArray(part.size)||part.size.length!==3||part.size.some(x=>!Number.isFinite(x)||x<1||x>1950))throw Error('Invalid dimensions in mm');
  if(!Number.isFinite(step)||step<1||step>20)throw Error('Spacing must be 1 to 20 mm');
  const [nx,ny,nz]=part.size.map(n=>Math.max(4,Math.ceil(n/step)));
  const X=nx+4,Y=ny+4,Z=nz+4;
  if(X*Y*Z>12000000)throw Error('Increase spacing for this block');
  return {nx,ny,nz,X,Y,Z};
}

// A 16-byte WebGPU instance. Keep light, pose and world placement out of the bake.
export function hull(part,views,step){
  const {nx,ny,nz,X,Y,Z}=checkBlock(part,step),[w,h,d]=part.size;
  const volume=new Uint8Array(X*Y*Z),index=(x,y,z)=>x+2+X*(z+2+Z*(y+2));
  const {front,side,back}=views;
  const evidence={front:new Uint8Array(nx*ny),side:new Uint8Array(nz*ny),back:new Uint8Array(nx*ny)};
  for(let y=0;y<ny;y++){
    const v=(y+.5)/ny;
    let left=nx,right=-1;
    for(let x=0;x<nx;x++)if(front.at((x+.5)/nx,v)){left=Math.min(left,x);right=x;}
    const width=right-left+1;
    let near=nz,far=-1;
    if(side)for(let z=0;z<nz;z++)if(side.at(1-(z+.5)/nz,v)){near=Math.min(near,z);far=z;}
    if(side&&far<near)continue;
    // An isolated tip needs its own cross-section. Otherwise the two outer
    // horns of a crown set the depth of the whole row, including its teeth.
    let start=left,end=right;
    for(let x=left;x<=right;x++){
      const u=(x+.5)/nx;
      if(!front.at(u,v)||back&&!back.at(1-u,v))continue;
      // In the absence of a profile, assume a rounded cross section.
      if(part.roundLobes&&!side&&(x===left||x>end)){
        start=end=x;
        while(end<right&&front.at((end+1.5)/nx,v))end++;
      }
      const span=end-start+1;
      const depth=Math.pow(span/nx,.74)*Math.sqrt(Math.max(0,1-((2*x-start-end)/span)**2));
      for(let z=0;z<nz;z++){
        const t=(z+.5)/nz;
        if(side ? !side.at(1-t,v) : Math.abs(2*t-1)>depth)continue;
        // Round the intersection while retaining the extreme rows in each view.
        if(side && ((2*x-left-right)/width)**2+((2*z-near-far)/(far-near+1))**2>1.04)continue;
        volume[index(x,y,z)]=1;
        evidence.front[y*nx+x]=1;evidence.back[y*nx+nx-1-x]=1;evidence.side[y*nz+nz-1-z]=1;
      }
    }
  }
  const scores={};
  for(const [name,view] of Object.entries(views)){
    if(!view)continue;
    const n=name==='side'?nz:nx;
    let intersection=0,union=0;
    for(let i=0;i<evidence[name].length;i++){
      const a=evidence[name][i],b=view.at((i%n+.5)/n,(Math.floor(i/n)+.5)/ny);
      intersection+=a&b;union+=a|b;
    }
    scores[name]=intersection/Math.max(1,union);
  }
  const offsets=[1,X,X*Z],samples=[],cells=[];
  for(let y=0;y<ny;y++)for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){
    const i=index(x,y,z);
    if(!volume[i]||offsets.every(o=>volume[i+o]&&volume[i-o]))continue;
    let a=0,b=0,c=0;
    for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++)for(let l=-2;l<=2;l++){
      const m=volume[index(x+j,y+k,z+l)]/(1+j*j+k*k+l*l);
      a-=j*m;b+=k*m;c-=l*m;
    }
    const u=(x+.5)/nx,v=(y+.5)/ny,t=(z+.5)/nz;
    const normal=Math.hypot(a,b,c)>.01?norm([a,b,c]):[0,0,z<nz/2?-1:1];
    cells.push(i);
    samples.push([(u-.5)*w,(.5-v)*h,(t-.5)*d,...normal]);
  }
  if(!samples.length)throw Error('Silhouettes have no common volume');
  // Fit a tangent plane over neighbouring boundary voxels. The masks decide
  // support. Smoothing only affects the visible skin, never the input images.
  if(side||part.roundLobes||(part.front?.key??part.key)==="blue"){
    const at=new Int32Array(volume.length);
    cells.forEach((i,j)=>at[i]=j+1);
    for(let pass=0;pass<3;pass++){
      const next=samples.map((p,j)=>{
        let a=0,b=0,c=0,dx=0,dy=0,dz=0,total=0;
        for(let y=-2;y<=2;y++)for(let z=-2;z<=2;z++)for(let x=-2;x<=2;x++){
          const k=at[cells[j]+x+X*(z+Z*y)]-1;
          if(k<0)continue;
          const q=samples[k],weight=1/(1+x*x+y*y+z*z);
          if(q[3]*p[3]+q[4]*p[4]+q[5]*p[5]<-.1)continue;
          total+=weight;
          dx+=weight*q[0];dy+=weight*q[1];dz+=weight*q[2];
          a+=weight*q[3];b+=weight*q[4];c+=weight*q[5];
        }
        const n=norm([a,b,c]);
        const delta=(dx/total-p[0])*n[0]+(dy/total-p[1])*n[1]+(dz/total-p[2])*n[2];
        return [p[0]+delta*n[0],p[1]+delta*n[1],p[2]+delta*n[2],...n];
      });
      for(let j=0;j<next.length;j++)samples[j]=next[j];
    }
  }
  const bytes=Buffer.alloc(16*samples.length);
  samples.forEach((p,j)=>{
    const k=16*j;
    const u=p[0]/w+.5,v=.5-p[1]/h,t=p[2]/d+.5;
    const normal=p.slice(3);
    const primary=back&&normal[2]<0?back:front;
    const col=primary===back?1-u:u;
    let rgb=primary.rgb(col,v);
    if(!primary.at(col,v)){
      const cell=cells[j],x=(cell%X-1.5)/nx,y=(Math.floor(cell/(X*Z))-1.5)/ny;
      rgb=primary.rgb(primary===back?1-x:x,y);
    }
    if(side){
      const profile=side.rgb(1-t,v);
      const mix=clamp((Math.abs(normal[0])-.38)/.55);
      const weight=!side.at(1-t,v)?0:!primary.at(col,v)?1:mix*mix*(3-2*mix);
      rgb=rgb.map((val,i)=>Math.round(val+(profile[i]-val)*weight));
    }
    // An unseen reverse face can take a material instead of mirrored insignia.
    if(part.rearTone&&!back){
      const fade=clamp((.56-t)*5);
      const weave=.94+.06*Math.sin(41*u+2*v)+.035*Math.cos(153*u+5*v);
      rgb=rgb.map((val,i)=>Math.round(val+fade*(Math.min(255,part.rearTone[i]*weave)-val)));
    }
    bytes[k+10]=tag(rgb,part);
    // Opt-in warm light mask. Byte 15 was reserved. Unlike a metal highlight
    // these marks remain bright when the key light passes behind the figure.
    if(part.ember&&t>.52&&rgb[0]>145&&rgb[0]>rgb[1]*1.28&&rgb[0]>rgb[2]*2.8)
      bytes[k+15]=255;

    for(let l=0;l<3;l++){
      bytes.writeInt16LE(Math.round(p[l]*32),k+l*2);
      bytes[k+6+l]=rgb[l];
      bytes.writeInt8(Math.round(127*normal[l]),k+12+l);
    }
    bytes[k+9]=Math.round(8*step*1.07);

    bytes[k+11]=Math.round((rgb[0]+rgb[1]+rgb[2])/3);
  });
  return {bytes,scores};
}
