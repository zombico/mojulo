import {snowContact} from '../../lib/graph/rupa/snow-contact.js';
import shader from './snow.wgsl';
const $=id=>document.getElementById(id);
const ctx=id=>$(id).getContext('2d');
function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
function glow(g,x,y,r,c){
 const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,c);f.addColorStop(1,'#ffae4200');rect(g,x-r,y-r,r*2,r*2,f);
}
function street(){
 const g=ctx('shops');
 let seed=77;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let j=0;j<3;j++){
  const x=j*480,c=['#21504e','#743d38','#344468'][j];
  rect(g,x,0,480,344,['#593e40','#60494a','#374054'][j]);
  for(let i=0;i<14;i++)for(let k=-1;k<18;k++)rect(g,x+k*30+i%2*15,i*10,28,9,'rgba(19,25,40,'+rand()*.36+')');
  for(let i=0;i<4;i++){
   let a=x+36+111*i;
   rect(g,a-6,-4,82,101,'#252739');rect(g,a,0,70,88,rand()>.48?'#f9b870':'#41516b');
   for(let k=0;k<9;k++)rect(g,a,k*9,70,4,'#21283d38');
   rect(g,a+32,0,5,90,'#1e2635');rect(g,a,42,70,5,'#1e2635');
   rect(g,a-11,94,91,10,'#222938');rect(g,a-9,89,86,7,'#cfdef1');
  }
  rect(g,x,123,480,221,c);rect(g,x+14,170,452,173,'#162535');
  for(let i=0;i<5;i++){
   const a=x+25+87*i;
   const light=g.createLinearGradient(0,199,0,315);
   light.addColorStop(0,'#985541');light.addColorStop(.52,'#ffda88');light.addColorStop(1,'#b46439');
   rect(g,a,197,78,117,light);
   for(let k=0;k<14;k++){
    const z=rand()*26;rect(g,a+rand()*69,310-z,5+rand()*7,z+4,'#492c2f9c');
   }
   for(let k=0;k<3;k++){rect(g,a,249+k*29,78,3,'#633e35');}
   rect(g,a+36,197,5,118,'#473638');
   rect(g,a,228,78,5,'#473638');
   glow(g,a+22,228,61,'#ffcf6977');
   if(i===3){rect(g,a,255,78,86,'#182536bb');rect(g,a+8,259,4,29,'#ffcf72');}
   else rect(g,a-3,315,83,6,'#d5e3f3');
  }
  rect(g,x,165,480,49,'#10172599');rect(g,x+5,133,470,58,c);
  rect(g,x+8,184,464,3,'#cc9d62');
  for(let k=0;k<27;k++)rect(g,x+8+17*k,191,16,10+rand()*5,k%2?c:'#1e293bbe');
  g.font='bold 24px Georgia';g.fillStyle='#ffe5b1';g.textAlign='center';g.fillText(['P I N E   &   I N K','C A F É    N O R D','N °   2 8    •    F L E U R S'][j],x+240,169);
  rect(g,x+3,117,473,19,'#a6bdd9');
  for(let k=0;k<475;k+=2)rect(g,x+3+k,111+Math.sin(k*.042)*3+rand()*3,3,17,'#e9f1fa');
  for(let k=0;k<2;k++){rect(g,x+459*k,134,20,210,'#151e2d');rect(g,x+459*k+4,145,5,191,'#ffffff1c');}
  for(let k=0;k<480;k++)rect(g,x+k,335+Math.sin(k*.044)*4+rand()*3,1,14,'#a2b7cf');
 }
}
function lamp(g,x){
 const y=528;
 rect(g,x-11,y-38,22,39,'#1a2532');rect(g,x-5,y-238,10,220,'#182336');rect(g,x-3,y-222,2,188,'#5f7086');
 rect(g,x-21,y-247,42,12,'#121d2a');rect(g,x-20,y-302,40,55,'#1f2c39');
 rect(g,x-16,y-298,32,48,'#ffdd8c');rect(g,x-2,y-298,4,48,'#855533');
 rect(g,x-27,y-309,54,10,'#131c29');rect(g,x-25,y-315,50,8,'#dfedff');
 glow(g,x,y-275,107,'#ffad4199');glow(g,x,y-275,33,'#fffacaaf');
}
async function start(){
 const adapter=await navigator.gpu?.requestAdapter();
 if(!adapter)throw Error('This study needs WebGPU. Open in a WebGPU browser.');
 const device=await adapter.requestDevice(),format=navigator.gpu.getPreferredCanvasFormat();
 device.onuncapturederror=e=>$('error').textContent=e.error.message;
 const module=device.createShaderModule({code:shader});
 const pipe=await device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vertex'},fragment:{module,entryPoint:'ground',targets:[{format}]}});
 const canvas=$('land'),gpu=canvas.getContext('webgpu');
 gpu.configure({device,format});
 const data=new Float32Array(480*216*4);
 const buf=(size,type)=>device.createBuffer({size,usage:type|GPUBufferUsage.COPY_DST});
 const field=buf(data.byteLength,GPUBufferUsage.STORAGE),params=buf(16,GPUBufferUsage.UNIFORM);
 const group=device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[field,params].map((buffer,binding)=>({binding,resource:{buffer}}))});
 let s,city=location.hash==='#city',spec='cover',mass,row,burst,walks=0;
 function render(){
  const b=s.bed;
  for(let i=0;i<b.sand.length;i++){
    const d=(b.sand[i]+b.packed[i])*.001;
    data[4*i]=b.baseF[i]+d;data[4*i+1]=d;data[4*i+2]=b.packed[i]*.001;data[4*i+3]=s.initial[i];
  }
  device.queue.writeBuffer(field,0,data);
  device.queue.writeBuffer(params,0,new Float32Array([b.cell,+city,0,0]));
  const enc=device.createCommandEncoder();
  const pass=enc.beginRenderPass({colorAttachments:[{view:gpu.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store',clearValue:[0,0,0,1]}]});
  pass.setPipeline(pipe);pass.setBindGroup(0,group);pass.draw(3);pass.end();device.queue.submit([enc.finish()]);
  const g=ctx('profile');g.clearRect(0,0,1440,102);
  const scale=87/Math.max(.225,...data.subarray(row*1920,(row+1)*1920));
  for(let i=0;i<480;i++){
    const o=(480*row+i)*4,y=92-b.baseF[480*row+i]*scale;
    rect(g,i*3,y-data[o+1]*scale,3,data[o+1]*scale,'#e4eff9');
    rect(g,i*3,y-data[o+2]*scale,3,data[o+2]*scale,'#6ba1dc');
    rect(g,i*3,y,3,2,'#f7c77e');
  }
  $('line').textContent='Section　/　'+s.w.toFixed(1)+' m across　 ·　 '+(row*b.cell).toFixed(2)+' m from top';
  $('mass').textContent='Snow retained　'+(100*b.mass()/mass).toFixed(2)+'%';
  window.study={city,spec,delta:b.mass()-mass,row};
 }
 function walk(){row=(city?39:56)+walks++%3*16;s.walk(row*s.bed.cell);}
 function drive(){row=city?143:110;s.drive(row*s.bed.cell);row-=Math.round(.78/s.bed.cell);}
 function reset(demo=true){
  s=snowContact(spec,city);mass=s.bed.mass();row=108;burst=null;walks=0;
  $('shops').hidden=!city;$('front').height=city?992:648;
  $('city').classList.toggle('on',city);$('field').classList.toggle('on',!city);
  $('title').textContent=city?'A winter street':'First tracks';
  $('intro').textContent=city?'Follow the footprints past the shops. The curb separates the raised pavement from the tyre ruts.':'Start with a boot trail. Try tyre tracks or a blast, then change the snow depth to repeat the comparison.';
  if(demo){walk();if(city)drive();}
  render();
 }
 function blast(u,v){
  row=Math.floor(v*216);
  const radius=s.blast(s.w*u,s.h*v);
  burst={x:u*1440,y:v*648,r:radius*1440/s.w,time:performance.now()};
  render();
 }
 $('city').onclick=()=>{city=true;reset();};$('field').onclick=()=>{city=false;reset();};
 $('walk').onclick=()=>{walk();render();};$('drive').onclick=()=>{drive();render();};
 $('fall').onclick=()=>{mass+=s.snowfall();render();};
 $('clear').onclick=()=>reset(false);$('blast').onclick=()=>blast(.52,city?.66:.54);
 canvas.onclick=e=>{const r=canvas.getBoundingClientRect();blast((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);};
 [...$('levels').children].forEach((el,i)=>el.onclick=()=>{
  spec=['dusting','cover','deep'][i];for(const b of $('levels').children)b.classList.toggle('on',b===el);reset();
 });
 const g=ctx('front'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function frame(now){
  const offset=city?344:0;
  g.clearRect(0,0,1440,992);
  if(city){lamp(g,145);lamp(g,1270);}
  const t=burst?(now-burst.time)/1000:2;
  if(t>=0&&t<1.35&&!reduced){
   const {x,y,r}=burst;
   glow(g,x,y+offset,r*1.7,'rgba(255,176,70,'+Math.exp(-11*t)+')');
   for(let i=0;i<480;i++){
    const a=i*2.39996,d=r*(.68+.58*Math.sin(i*31))*(1-Math.exp(-5*t))*1.6;
    const z=r*(t*(1.1+Math.sin(i*17))-1.85*t*t);
    if(z<0)continue;
    const px=x+Math.cos(a)*d,py=y+offset+Math.sin(a)*d-z;
    if(i%6===0)glowSnow(px,py,r*(.21+t*.24),.28*(1-t/1.35));
    else rect(g,px,py,2+i%5,3+i%6,'#f6fcffcc');
   }
  }
  if(city&&!reduced)for(let i=0;i<510;i++){
    const k=1+i%3;
    const x=(i*913.51+now*.014*k+17*Math.sin(i+now*.001)+1440)%1440;
    const y=(i*177.49+now*.037*k)%992;
    g.fillStyle='#ffffff9c';g.beginPath();g.arc(x,y,k*.66,0,Math.PI*2);g.fill();
  }
  requestAnimationFrame(frame);
 }
 function glowSnow(x,y,r,alpha){
  const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,'rgba(236,247,255,'+alpha+')');f.addColorStop(1,'#dbeeff00');rect(g,x-r,y-r,2*r,2*r,f);
 }
 street();reset();requestAnimationFrame(frame);
}
start().catch(e=>$('error').textContent=e.message);
