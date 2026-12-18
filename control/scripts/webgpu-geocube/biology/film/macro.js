import * as T from '../../../../public/vendor/three/three.module.min.js';
import {transport} from '../../../../lib/graph/views/bio/transport.mjs';
import {oxygen} from '../../../../lib/graph/views/bio/exchange.mjs';
const rows=transport();
const tau=2*Math.PI,{sin,cos}=Math;
let cells;
function vessel(){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(37,16/9,.1,70);
 cam.position.z=7;
 const ring=[];
 for(let i=0;i<=80;i++){
  const a=Math.PI*i/80,r=sin(a),v=r*r;
  ring.push(new T.Vector2(Math.max(.0001,r),-cos(a)*(.105+1.02*v-.57*v*v)));
 }
 const geo=new T.LatheGeometry(ring,96);
 const mat=new T.ShaderMaterial({
 vertexShader:`varying vec3 N,P;void main(){N=normalMatrix*normal; P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 N,P;void main(){
 vec3 n=normalize(N);float d=clamp(n.z,0.,1.);
 float key=max(0.,dot(n,normalize(vec3(-.62,.65,.38))));
 float rim=pow(1.-d,2.);
 float glint=pow(max(0.,dot(n,normalize(vec3(-.38,.48,.84)))),19.);
 float grain=fract(sin(dot(floor(P*210.),vec3(77.3,42.8,12.1)))*6789.);
 vec3 col=mix(vec3(.29,.013,.085),vec3(.99,.19,.14),key)+vec3(.96,.43,.26)*rim+glint*vec3(.59,.34,.25)+grain*.035;
 col+=vec3(.28,.025,.023)*smoothstep(.52,.99,length(P.xz));
 gl_FragColor=vec4(col,1.);}`});
 const list=Array.from({length:24},()=>{const m=new T.Mesh(geo,mat);scene.add(m);return m});
 return {scene,cam,list};
}
const frac=x=>x-Math.floor(x);
export function macro(c,renderer,s,t,u){
 function glow(x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
 }
 function oxygenDot(x,y,r){
  glow(x,y,r*5,'#42edff74');c.fillStyle='#baffff';c.beginPath();c.arc(x,y,r,0,tau);c.fill();
 }
 function barrier(y){
  for(let j=0;j<3;j++){
   c.beginPath();
   for(let x=-5;x<=1290;x+=5)c.lineTo(x,y+j*12+12*sin(x*.009+t*.5)+5*sin(.024*x+t*.22));
   c.lineWidth=14;c.strokeStyle=['#ffc4a3','#ab4954','#fe8280'][j];c.stroke();
  }
  for(let i=0;i<28;i++){
   const x=i*48+8,y0=y+12+12*sin(x*.009+t*.5)+5*sin(.024*x+t*.22);
   c.fillStyle='#742846';c.beginPath();c.ellipse(x,y0,16,5,.11*cos(x*.009+t*.5),0,tau);c.fill();
  }
 }
 if(s==='wall'||s==='end'){
  const air=c.createLinearGradient(0,0,0,370);air.addColorStop(0,'#09192b');air.addColorStop(1,'#156376');c.fillStyle=air;c.fillRect(0,0,1280,354);
  glow(890,342,450,'#50fff23d');barrier(336);
  for(let i=0;i<82;i++){
   const k=frac(i*.618+t*.011),x=1280*k;
   const y=80+235*frac(i*.337)+11*sin(t+i);
   oxygenDot(x,y,1.2+frac(i*.31)*2);
  }
  const rate=oxygen().rate;
  for(let i=0;i<22;i++){
   const p=frac(i*.637+t*.22*rate),x=40+1200*frac(i*.376)+13*sin(i+t*2);
   oxygenDot(x,(i%5?1-p:p)*(-420)+555,3.3+1.6*sin(i));
  }
 }
 if(s==='blood'||s==='tissue'){
  const {scene,cam,list}=cells??=vessel(),release=s==='tissue';
  glow(1050,130,610,'#ff693654');
  list.forEach((m,i)=>{
   if(i===0){
    m.position.set(release?.45:1.18-.48*u,release?.94:.08*sin(t),release?-.6:u*1.02);
    m.scale.setScalar(release?1.04:1.46);
    m.rotation.set(release?.35+.23*u:.55+.85*u,.24*t,.35*sin(t*.59));
   }else{
    const x=frac(i*.421+t*.046)*22-11;
    m.position.set(x,(i%2?-1:1)*(1.8+2.2*frac(i*.36))+.42*sin(i+t),-3-10*frac(i*.731));
    m.rotation.set(i+t*.34,i,t*.22+i*.67);m.scale.setScalar(.78+.46*frac(i*.313));
   }
  });
  renderer.render(scene,cam);
  c.drawImage(renderer.domElement,0,0);
  if(release){
   c.fillStyle='#411838';c.fillRect(0,480,1280,250);
   for(let i=0;i<20;i++)glow(i*70,554+20*sin(i),132,'#d0637177');
   barrier(457);
   for(let i=0;i<17;i++){
    const y=535+14*sin(i*3.2);
    c.fillStyle='#dc889c66';c.beginPath();c.ellipse(i*81,y,32,15,.2*sin(i),0,tau);c.fill();
   }
  }
  const row=rows[Math.floor(40*u)];
  for(let i=0;i<26;i++){
   const p=frac(i*.381+(release?row.delivered*.15:u*1.5)),a=i*2.4+t*.31;
   const x=release?710+sin(i*4)*160+30*sin(t+i):640+155*(1.18-.48*u)+cos(a)*(120+(1-p)*355);
   const y=release?244+p*305:350+sin(a)*(85+(1-p)*200);
   c.globalAlpha=sin(Math.PI*p);oxygenDot(x,y,4+2*sin(i));c.globalAlpha=1;
  }
 }
 for(let i=0;i<135;i++){
  const speed=frac(i*.862),x=1320*frac(i*.713+t*(s==='blood'?.055:.006)*(1+speed))-20;
  glow(x,720*frac(i*.382)+11*sin(t+i),1+speed**5*11,'#ffdaab55');
 }
}
