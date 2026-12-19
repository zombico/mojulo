// General 2D mark operations. All coordinates are in the caller's picture plane.
// The caller supplies the support, clipping shapes, palette and random stream.
import { strokeEnvelope, dragBrush } from './reservoir.js';

export function edge(points, rough, random, cutoff=2) {
  const out = [points[0]];
  function split(a,b,level) {
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
    if(len<=cutoff || level>=12){out.push(b);return}
    const d=(random()+random()-1)*rough, t=.36+.28*random();
    const m=[a[0]+dx*t-dy*d,a[1]+dy*t+dx*d];
    split(a,m,level+1);split(m,b,level+1);
  }
  for(let i=1;i<points.length;i++)split(points[i-1],points[i],0);
  return out;
}

export function paintingOps(ctx,random){
  function path(p){
    ctx.beginPath();ctx.moveTo(...p[0]);
    for(let i=1;i<p.length;i++)ctx.lineTo(...p[i]);
    ctx.closePath();
  }
  function mass(points,color,alpha=1){
    path(points);ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.fill();ctx.globalAlpha=1;
  }
  function within(points,paint){
    ctx.save();
    try{path(points);ctx.clip();paint()}finally{ctx.restore()}
  }
  function wash(x,y,u,v,...colors){
    const g=ctx.createLinearGradient(x,y,u,v);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
    return g;
  }
  function drag(points,width,color,alpha=1,profile='brush-pen'){
    const shape=strokeEnvelope({points,width,seed:Math.floor(random()*1e8),profile});
    mass(shape.points,color,alpha);
  }
  // A short tapered fleck. Vectors let the caller align deposits with a plane.
  function fleck(x,y,dx,dy,r,color,alpha=1){
    const s=r/(Math.hypot(dx,dy)||1),a=-dy*s,b=dx*s;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx*.27+a,y+dy*.27+b);
    ctx.lineTo(x+dx,y+dy);ctx.lineTo(x+dx*.63-a,y+dy*.63-b);
    ctx.closePath();ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.fill();ctx.globalAlpha=1;
  }
  function scatter(count,generate){for(let i=0;i<count;i++)fleck(...generate(i))}
  function glaze(color,alpha=1,mode='source-over'){
    ctx.save();ctx.globalCompositeOperation=mode;ctx.globalAlpha=alpha;ctx.fillStyle=color;
    ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.restore();
  }
  // Lift towards a clean paper tint without replacing the paper.
  function lift(points,tint,amount){within(points,()=>glaze(tint,amount,'screen'))}
  return {mass,within,wash,drag,fleck,scatter,glaze,lift};
}

// Deposit an actual brush onto a host-owned layer. Colour is applied later.
export function chargeLayer(layer,brush,surface,strokes){
  for(const stroke of strokes)brush=dragBrush(brush,surface,stroke,{target:layer}).state;
  return brush;
}
