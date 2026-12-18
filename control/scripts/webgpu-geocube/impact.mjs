import {impactPatch,terrainImpact,impactSprites,refill} from '../../lib/graph/rupa/terrain-impact.js';
import shader from './impact.wgsl';

const $=id=>document.getElementById(id);
async function start(){
 const adapter=await navigator.gpu?.requestAdapter();
 if(!adapter)throw Error('Open this file in a browser with WebGPU enabled.');
 const device=await adapter.requestDevice(),format=navigator.gpu.getPreferredCanvasFormat();
 device.onuncapturederror=e=>$('error').textContent=e.error.message;
 const module=device.createShaderModule({code:shader});
 const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error');
 if(errors.length)throw Error(errors.map(m=>m.lineNum+' '+m.message).join(' '));
 const layout=device.createBindGroupLayout({entries:[0,1,2].map(binding=>({binding,visibility:3,buffer:{type:binding?'read-only-storage':'uniform'}}))});
 const pipe=(vert,frag,blend)=>device.createRenderPipeline({layout:device.createPipelineLayout({bindGroupLayouts:[layout]}),vertex:{module,entryPoint:vert},fragment:{module,entryPoint:frag,targets:[{format,...(blend?{blend:{color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}}}:{})}]},depthStencil:{format:'depth24plus',depthWriteEnabled:!blend,depthCompare:'less'}});
 const land=pipe('vertex','ground',false),puff=pipe('sprite','plume',true);
 const buf=(size,usage=GPUBufferUsage.STORAGE)=>device.createBuffer({size,usage:usage|GPUBufferUsage.COPY_DST});
 const ids=[];
 for(let j=0;j<80;j++)for(let i=0;i<80;i++){const k=j*81+i;ids.push(k,k+1,k+81,k+1,k+82,k+81);}
 const index=buf(ids.length*2,GPUBufferUsage.INDEX);device.queue.writeBuffer(index,0,new Uint16Array(ids));
 let tier='standard',at=[0,0],age=0,shots=0,paused=false,expose=false,last=0;
 const panels=['loam','clay','sand','ford'].map((kind,k)=>{
  const el=document.createElement('article');
  el.innerHTML='<h2>'+['Dry earth','Clay','Loose sand','Shallow ford'][k]+'</h2><canvas class="patch" width="440" height="440"></canvas><canvas width="560" height="132"></canvas><div class="row">Ground drop<b></b></div><div class="row">'+(k===3?'Water depth':'Rim height')+'<b></b></div>';
  $('tiles').append(el);
  const [canvas,chart]=el.querySelectorAll('canvas'),ctx=canvas.getContext('webgpu'),g=chart.getContext('2d');
  ctx.configure({device,format,alphaMode:'opaque'});
  const depth=device.createTexture({size:[440,440],format:'depth24plus',usage:GPUTextureUsage.RENDER_ATTACHMENT});
  const data=new Float32Array(81*81*4),ub=buf(32,GPUBufferUsage.UNIFORM),hb=buf(data.byteLength),pb=buf(4096*32);
  const group=device.createBindGroup({layout,entries:[ub,hb,pb].map((buffer,binding)=>({binding,resource:{buffer}}))});
  const labels=el.querySelectorAll('b');
  let field,event,previous,liquidTime=0;
  const reset=()=>{field=impactPatch(kind);event=null;previous=field.h;data.fill(0);liquidTime=0;};
  function strike(){
    previous=field.h;
    event=terrainImpact(field,at,tier,41+shots);
    field=event.hit.field;liquidTime=0;
  }
  canvas.onclick=e=>{
    const r=canvas.getBoundingClientRect(),x=((e.clientX-r.left)/r.width*2-1)/.51;
    let y=(1-2*(e.clientY-r.top)/r.height+.025)/.52;
    const row=Math.max(0,Math.min(80,Math.round(y*20)+40));
    const o=4*(row*81+Math.round(x*20)+40);
    y-=(data[o]+(expose?0:data[o+1]))*.303/.52;
    if(Math.abs(y)<=2)blast([x,y].map(v=>Math.round(20*Math.min(1.8,Math.max(-1.8,v)))/20));
  };
  function section(){
    const j=Math.round(at[1]*20)+40,centre=j*81+Math.round(at[0]*20)+40;
    g.clearRect(0,0,560,132);
    function profile(water,fill,line){
      g.beginPath();
      for(let i=0;i<=80;i++){
        const o=4*(81*j+i),y=50-140*(data[o]+(water?data[o+1]:0));
        g.lineTo(i*7,y);
      }
      g.lineWidth=2;g.strokeStyle=line;g.stroke();
      g.lineTo(560,125);g.lineTo(0,125);g.fillStyle=fill;g.fill();
    }
    if(k===3&&!expose)profile(true,'#7dc8c5','#2c8790');
    profile(false,['#ba916c','#b57455','#ddbc82','#997e64'][k],'#563c2d');
    g.fillStyle='#6c7065';g.fillRect(0,117,560,8);
    g.setLineDash([5,6]);g.beginPath();g.moveTo(0,50);g.lineTo(560,50);g.strokeStyle='#403f36';g.stroke();g.setLineDash([]);
    const cm=z=>Math.round(100*z)+' cm';
    labels[0].textContent=cm(Math.max(0,-data[4*centre]));
    labels[1].textContent=cm(k===3?data[4*centre+1]:data.reduce((m,v,i)=>i%4===0?Math.max(m,v):m,0));
  }
  function draw(enc){
    if(field.fluid&&event){
      const until=Math.min(age,4);
      while(liquidTime+1/30<=until+1e-7){field=refill(field,1/30);liquidTime+=1/30;}
    }
    const t=Math.min(1,age/.19),ease=1-(1-t)**3;
    for(let i=0;i<field.h.length;i++){
      const v=previous[i]+ease*(field.h[i]-previous[i]);
      data[4*i]=v;data[4*i+1]=field.fluid?.d[i]??0;
      data[4*i+2]=Math.min(1,Math.abs(v)*17);
    }
    section();
    const sprites=event&&age<3?impactSprites(event,age).slice(0,4096):[];
    device.queue.writeBuffer(ub,0,new Float32Array([age,k,event?.hit.radius??0,0,...at,0,+!expose]));
    device.queue.writeBuffer(hb,0,data);
    if(sprites.length)device.queue.writeBuffer(pb,0,new Float32Array(sprites.flat()));
    const pass=enc.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store',clearValue:[.026,.05,.046,1]}],depthStencilAttachment:{view:depth.createView(),depthLoadOp:'clear',depthClearValue:1,depthStoreOp:'discard'}});
    pass.setBindGroup(0,group);pass.setPipeline(land);pass.setIndexBuffer(index,'uint16');pass.drawIndexed(ids.length);
    if(sprites.length){pass.setPipeline(puff);pass.draw(6,sprites.length);}
    pass.end();
  }
  reset();return {draw,reset,strike,replay(){field=event.hit.field;liquidTime=0;}};
 });
 function render(){
   const enc=device.createCommandEncoder();panels.forEach(p=>p.draw(enc));device.queue.submit([enc.finish()]);
   $('status').textContent=shots+(shots===1?' impact':' impacts')+'　 /　 '+(shots?age.toFixed(2):'0.00')+' s';
   $('pause').textContent=age===4?'Replay':paused?'Resume':'Pause';
   window.study={age,shots,expose,paused};
 }
 function blast(point){
   at=point;shots++;age=0;last=0;paused=false;panels.forEach(p=>p.strike());render();
 }
 $('blast').onclick=()=>blast(at);
 $('reset').onclick=()=>{panels.forEach(p=>p.reset());shots=0;at=[0,0];age=0;paused=false;render();};
 $('bed').onclick=()=>{expose=!expose;$('bed').textContent=expose?'Show water':'Expose bed';render();};
 $('pause').onclick=()=>{if(age===4){panels.forEach(p=>p.replay());age=last=0;paused=false;render();}else if(shots){paused=!paused;last=0;render();}};
 for(const b of $('tiers').children)b.onclick=()=>{tier=b.textContent.toLowerCase();for(const el of $('tiers').children)el.classList.toggle('on',el===b);};
 function tick(now){
   if(shots&&!paused&&age<4){
     age=Math.min(4,age+(last?Math.min(.067,(now-last)/1000):0));last=now;render();
   }
   requestAnimationFrame(tick);
 }
 blast(at);
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){age=4;render();}
 requestAnimationFrame(tick);
}
start().catch(e=>$('error').textContent=e.message);
