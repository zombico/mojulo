// Work on one unpremultiplied RGBA buffer per layer. Positions and radii
// are in picture coordinates. Each stroke carries colour between its dabs.
export function softBrush({width:w,height:h,data},scale=1){
 if(!(scale>0 && Number.isFinite(scale)) || data.length!==4*w*h)throw Error('Invalid brush surface');
 function sample(x,y){
  const i=4*(Math.min(h-1,Math.max(0,Math.floor(y*scale)))*w+Math.min(w-1,Math.max(0,Math.floor(x*scale))));
  return [data[i],data[i+1],data[i+2],data[i+3]/255];
 }
 function dab(x,y,radius,colour,{flow=.2,hardness=0,angle=0,aspect=1}={}){
  if(!(radius>0 && aspect>0 && flow>0))return;
  const a=radius*scale,b=a*aspect,c=Math.cos(angle),s=Math.sin(angle);
  const X=x*scale-.5,Y=y*scale-.5,rx=Math.hypot(a*c,b*s),ry=Math.hypot(a*s,b*c);
  const x0=Math.max(0,Math.ceil(X-rx)),x1=Math.min(w-1,Math.floor(X+rx));
  const y0=Math.max(0,Math.ceil(Y-ry)),y1=Math.min(h-1,Math.floor(Y+ry));
  const falloff=1/Math.max(.0001,1-Math.max(0,hardness));
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
   const u=((i-X)*c+(j-Y)*s)/a,v=((j-Y)*c-(i-X)*s)/b,d=u*u+v*v;
   if(d>=1)continue;
   const t=Math.min(1,(1-Math.sqrt(d))*falloff),alpha=Math.min(1,flow)*t*t*(3-2*t);
   const k=4*(j*w+i),out=alpha+data[k+3]/255*(1-alpha);
   for(let ch=0;ch<3;ch++)data[k+ch]+=(colour[ch]-data[k+ch])*alpha/out;
   data[k+3]=255*out;
  }
 }
 function stroke(points,radius,{colour,pickup=0,spacing=.38,...tip}={}){
  if(!points.length)return;
  if(!Number.isFinite(radius)||radius<=0||!(spacing>0)||points.some(p=>!p.every(Number.isFinite)))throw Error('Invalid soft stroke');
  const load=colour?[...colour]:sample(...points[0]).slice(0,3);
  let ink=colour?1:sample(...points[0])[3];
  const step=Math.max(.5/scale,radius*spacing);
  let next=step;
  dab(...points[0],radius,load,{...tip,flow:(tip.flow??.2)*ink});
  for(let n=1;n<points.length;n++){
   const [x,y]=points[n-1],dx=points[n][0]-x,dy=points[n][1]-y,len=Math.hypot(dx,dy);
   for(;next<=len;next+=step){
    const u=x+dx*next/len,v=y+dy*next/len;
    if(pickup>0){
     const src=sample(u,v),amount=Math.min(1,pickup)*src[3];
     ink+=amount*(1-ink);
     if(ink)for(let k=0;k<3;k++)load[k]+=(src[k]-load[k])*amount/ink;
    }
    dab(u,v,radius,load,{...tip,flow:(tip.flow??.2)*ink});
   }
   next-=len;
  }
 }
 return {sample,dab,stroke};
}
