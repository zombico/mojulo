import {bins} from './pack.mjs';
import {spots} from './yards.mjs';

const porch=bins[0];
export const trailStart=[-.55,15.2];
export const waypoints=[trailStart,[-.31,13.1],[-.68,10.8],[-.34,8.4],
 [-.58,6.2],[-.45,4.28],[-.12,3.45],[.51,3.21],[porch.x,porch.y-1.06]];
export const range=12;

export function relative(x,y,yaw){
 return [x*Math.cos(yaw)-y*Math.sin(yaw),-x*Math.sin(yaw)-y*Math.cos(yaw)];
}
export function markers(people,x,y,z,opaque){
 return people.flatMap((r,i)=>{
  const dx=r.x-x,dy=r.y-y,d=Math.hypot(dx,dy);
  if(r.task==='inside'||d>range)return [];
  const closing=r.task==='walk'&&dy*Math.cos(r.angle)-dx*Math.sin(r.angle)>.52*d;
  const watching=spots(r,x,y,z,opaque);
  return [{...r,d,closing,watching,name:r.name||(i?'Cook':'Neighbour')}];
 }).sort((a,b)=>Number(b.watching)-Number(a.watching)||Number(b.closing)-Number(a.closing)||a.d-b.d);
}

// The same curve supplies the map and the airborne wisps. Pulses travel from
// the sidewalk to dinner so the player can recover the direction halfway in.
export function foodScent(T){
 const path=new T.CatmullRomCurve3(waypoints.map(([x,y])=>new T.Vector3(x,y,.3)));
 const line=path.getSpacedPoints(88);
 const group=new T.Group(),overlay=new T.Scene();
 const clock={value:0},strength={value:0};
 for(const side of [-1,0,1]){
  const curve=new T.CatmullRomCurve3(line.map((p,i)=>{
   const t=i/88,a=t*26+side*2.09;
   const v=path.getTangentAt(t);
   const w=.12*Math.sin(a)+.044*Math.cos(a*1.8);
   return new T.Vector3(p.x+v.y*w,p.y-v.x*w,.32+.092*Math.cos(a)+.04*Math.sin(t*48)+.39*t**20);
  }));
  const mat=new T.ShaderMaterial({
   uniforms:{clock,strength,side:{value:side}},transparent:true,depthWrite:false,
   vertexShader:`varying float s;
    void main(){s=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying float s; uniform float clock,strength,side;
    void main(){
     float wave=.5+.5*cos(s*38.-clock*5.+side*.8);
     float shine=pow(wave,5.);
     float fade=smoothstep(0.,.04,s)*(1.-smoothstep(.97,1.,s));
     gl_FragColor=vec4(mix(vec3(.08,1.,.24),vec3(.79,1.,.44),shine),
       strength*fade*(.34+.66*shine)*(1.-.35*abs(side)));
     #include <colorspace_fragment>
    }`
  });
  group.add(new T.Mesh(new T.TubeGeometry(curve,176,side?.012:.024,5),mat));
 }
 return {line,overlay,update(scene,looking,time,opacity){
  const parent=looking?overlay:scene;
  if(group.parent!==parent)parent.add(group);
  group.visible=opacity>0;clock.value=time;strength.value=opacity;
 }};
}

// Heading up, distances in metres. Sight fans use the same occluders as
// spotting. A scent persists around corners even when the fan stops there.
export function scentMap(canvas,opaque,line){
 const c=canvas.getContext('2d'),scale=86/range;
 const path=(points,fill,stroke,width=1)=>{
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 };
 function disc(x,y,r,fill,stroke){
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=1.4;c.strokeStyle=stroke;c.stroke()}
 }
 return function draw(x,y,z,heading,people,trail,time){
  const point=(u,v)=>relative((u-x)*scale,(v-y)*scale,heading);
  c.setTransform(2,0,0,2,200,200);c.clearRect(-100,-100,200,200);
  disc(0,0,95,'#101d20ed','#f9edc8ab');disc(0,0,90,null,'#abcab744');
  c.save();c.clip();
  c.save();c.rotate(-heading);
  for(const [u,v,w,h] of opaque){
   if(Math.abs(u-x)>range+w||Math.abs(v-y)>range+h)continue;
   c.fillStyle='#60727399';
   c.fillRect((u-x-w)*scale,(y-v-h)*scale,Math.max(1.6,w*scale*2),Math.max(1.6,h*scale*2));
  }
  c.restore();
  disc(0,0,43,null,'#e3ffe520');
  if(trail){
   const points=line.map(p=>point(p.x,p.y));
   path(points,null,'#a2ff8f',2);
   for(let i=Math.floor(time*10)%14;i<points.length;i+=14)disc(...points[i],2.6,'#d7ffb1');
   disc(...point(porch.x,porch.y),5,'#affb79','#18592f');
  }
  const nearby=markers(people,x,y,z,opaque);
  for(const r of nearby){
   const pos=point(r.x,r.y),fan=[pos];
   for(let i=-10;i<=10;i++){
    const a=r.angle+i*.102;
    let u=r.x,v=r.y;
    for(let j=1;j<=20;j++){
     const b=r.x+.299*j*Math.sin(a),d=r.y-.299*j*Math.cos(a);
     if(!spots(r,b,d,0,opaque))break;
     u=b;v=d;
    }
    fan.push(point(u,v));
   }
   path(fan,r.watching?'#ff694c72':'#ffbd6844');
   const colour=r.watching?'#ff7559':'#ffc078';
   c.save();c.translate(...pos);
   if(r.closing||r.watching)disc(0,0,10+2*Math.sin(time*6),null,colour);
   c.rotate(-heading-r.angle);
   path([[-4,7],[0,12],[4,7]],colour);
   disc(0,0,7,'#392629',colour);
   disc(0,-2,2.2,colour);path([[-4,4],[-2,1],[2,1],[4,4]],colour);
   c.restore();
  }
  path([[0,-9],[6,6],[0,3],[-6,6]],'#fff9df','#142127',1.5);
  c.restore();
  const r=nearby[0];
  return r?r.name+' · '+(r.watching?'In sight':r.closing?'Approaching':Math.ceil(r.d)+' m'):'No human scent';
 };
}
