const views=[...$('views').children],spans=[8,homeSpan,16],options=[...$('spans').children];
let pause=true,dirty=true,lastTime=0,pending=0,drag,notifier,direction=1;
function notice(s){clearTimeout(notifier);$('notice').hidden=false;txt('notice',s);notifier=setTimeout(()=>$('notice').hidden=true,2400)}
function mark(el,x){el.setAttribute('aria-pressed',String(x))}
function controls(){
 const p=world.plan,A=state.mute?p.loss:p.normal,lit=A.filter(x=>x>=p.floorLight).length;
 $('chart').replaceChildren(...A.map((v,i)=>{let bar=document.createElement('i');bar.style.height=min(100,v/p.floorLight*28)+'%';bar.title='Section '+(i+1)+'  ·  '+v.toFixed(4);if(v<p.floorLight)bar.style.background='#fd7451';return bar}));
 txt('score',lit+' of '+A.length);
 txt('explanation',p.pairs.length+' pairs placed along '+p.span+' m. The solver checked '+p.checked+' possible intervals between posts. Each interval uses its two end pairs to establish coverage.');
 txt('gap',lit===A.length?'Every section reaches the target.':(A.length-lit)+' sections fall below the target. In CCA field they appear red.');
 txt('fixture','Pair '+(p.middle+1)+' of '+p.pairs.length+' · '+(world.mute?'dark':'lit'));
 Array.from($('offset').children).forEach((b,i)=>mark(b,world.shift===i-1));
 txt('out',state.mute?'Restore pair':'Extinguish pair');mark($('out'),state.mute);
 txt('freeze',pause?'Resume':'Pause');mark($('cca'),!!state.mode);mark($('light'),!state.mode);mark($('inspect'),!$('panel').hidden);
 views.forEach((b,i)=>mark(b,state.view===i));options.forEach((b,i)=>mark(b,state.span===spans[i]));
 $('travel').hidden=state.view!==5;
 txt('walk',state.travel?'Stop walk':state.view===5&&state.walk>0&&state.walk<1?'Continue':'Walk across');
 $('path').value=state.walk*1000;
 dirty=true
}
function select(i){
 const changed=state.view!==i||!!state.yaw||!!state.pitch||state.zoom!==1;
 state.view=i;state.travel=false;state.yaw=0;state.pitch=0;state.zoom=1;
 edit({camera:changed},views[i]?.textContent||'Walking camera')
}
function hide(){if(!ready)return;$('ui').hidden=!$('ui').hidden;if($('ui').hidden){notice('H or double-click to restore controls')}else $('notice').hidden=true}
function frame(t){
 if(!ready)return;
 requestAnimationFrame(frame);
 if(pending>=(soft?1:2)||pause&&!dirty)return;
 const dt=lastTime?min(.078,(t-lastTime)*.001):0;lastTime=t;
 if(!pause){
  state.t+=dt;state.ring=min(60,state.ring+dt);
  if(state.travel){state.walk=clamp(state.walk+direction*dt/(4+state.span/1.42),0,1);$('path').value=1000*state.walk;
   if((state.walk>=1&&direction===1)||(!state.walk&&direction===-1)){state.travel=false;controls()}
  }
 }
 if(!pause&&!viewJobs[+state.travel].includes('witness'))return;
 dirty=false;render();pending++;Q.onSubmittedWorkDone().then(()=>pending--,fail)
}
function equal(a,b){if(a.byteLength!==b.byteLength)return false;
 const x=new Uint32Array(a.buffer,a.byteOffset,a.byteLength/4),y=new Uint32Array(b.buffer,b.byteOffset,b.byteLength/4);
 for(let j=0;j<x.length;j++)if(x[j]!==y[j])return false;return true
}
async function verifyGPU(w){
 const enc=D.createCommandEncoder(),jobs=[];
 for(const [k,v] of [['buf','vertices'],['g','field'],['l','lamp']]){
  const src=w[v],dst=D.createBuffer({size:src.byteLength,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
  enc.copyBufferToBuffer(w[k],0,dst,0,src.byteLength);jobs.push({dst,src,k})
 }
 Q.submit([enc.finish()]);const res={};
 for(const {dst,src,k} of jobs){
  await dst.mapAsync(GPUMapMode.READ);res[k]=equal(new Uint32Array(dst.getMappedRange()),src);dst.unmap();dst.destroy();
 }
 return res
}
async function capture(){
 const buf=D.createBuffer({size:canvas.width*canvas.height*4,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
 render(buf);await buf.mapAsync(GPUMapMode.READ);const a=new Uint32Array(buf.getMappedRange()).slice();buf.unmap();buf.destroy();return a
}
function diff(a,b){let d=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])d++;return d}
const journal=[],reports=[],countFmt=x=>x.toLocaleString('en-US');
let story=0,ticket=0;
const viewJobs=[false,true].map(camera=>indra({plan:{span:homeSpan},shift:0},{clock:true,camera}).jobs);
const sequence=[
 ['Shift toward bell',{shift:1}],['Extinguish pair',{mute:true}],['Move while dark',{shift:-1}],['Relight pair',{mute:false}],['Return to centre',{shift:0}],['Repeat the same turn',{shift:0}]
];
function sizeLabel(n){return n>=1e6?(n/1e6).toFixed(2)+' MB':n>0?(n/1000).toFixed(1)+' kB':'0 B'}
function saveData(x,name){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(x,null,2)],{type:'application/json'}));a.download=name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2500)}
function record(s,name){
 const p=world.plan,i=p.middle;
 const before=journal.at(-1)?.next;
 const from=before?.span===p.span?before.shift:world.shift;
 const place=a=>100*(p.route[i]+6*a)/p.steps;
 $('rail').replaceChildren();
 const bar=(x,cls)=>{const b=document.createElement('i');b.style.left=x+'%';b.className=cls;$('rail').append(b)};
 if(from!==world.shift)bar(place(from),'ghost');
 p.pairs.forEach((q,j)=>bar(100*q.i/p.steps,j===i?(world.mute?'off':'on'):''));
 const label={rebuild:'Full build',patch:'Local patch',hold:'Retained',uniform:'View only'}[s.mode];
 const info={turn:ticket++,name,...s,span:p.span,lit:(world.mute?p.loss:p.normal).filter(x=>x>=p.floorLight).length,shadowRebuilt:s.shadow,display:s.mode==='hold'?'No event redraw':'Full view and reflection'};
 journal.push(info);if(journal.length>128)journal.shift();
 txt('turn','Turn '+String(info.turn).padStart(2,'0')+'  /  '+label);txt('what',name);
 txt('newtri',countFmt(s.triangles));txt('cells',countFmt(s.cells));txt('bytes',sizeLabel(s.bytes));
 txt('time',(s.cpu+s.issue).toFixed(2)+' ms');txt('which',s.mode==='hold'?'No new fact. No work requested.':s.mode==='uniform'?'Geometry, CCA and shadow retained.':s.mode==='patch'?'One pair and its supports moved. The sun shadow was redrawn.':'The span determines the whole layout. Rebuilt all groups.');
 txt('trace',s.jobs.length?s.jobs.join('  ·  '):'No dependent work');
 txt('kept',s.mode==='hold'?'100%':((1-3*s.triangles/world.worldCount)*100).toFixed(2)+'%');
 txt('checkResult','');txt('next',sequence[story][0]);
}
function edit(event,name){
 if(!ready)return;
 const prev=dirty;
 const s=commit(bifrost(world,event));controls();record(s,name);
 if(s.mode==='hold')dirty=prev;
}
function editLayer(m){const change=m!==state.mode;state.mode=m;edit({field:change},m?'Inspect CCA':'Return to light')}
function step(){
 if(!ready)return;
 pause=true;state.travel=false;$('panel').hidden=false;
 const [name,e]=sequence[story];story=(story+1)%sequence.length;
 edit(e,name);$('panel').scrollTop=0
}
async function rebuild(span){
 ready=false;$('wait').hidden=false;txt('wait','Solving the crossing…');
 await Q.onSubmittedWorkDone();await new Promise(r=>setTimeout(r,40));
 let s;
 if(world)s=commit(bifrost(world,{span}));
 else {
  const t0=clock(),w=manifest(span),t1=clock();w.mute=false;install(w);
  s={mode:'rebuild',keys:['span'],next:facts(w),jobs:binding.route(['span']).jobs,cpu:t1-t0,issue:clock()-t1,shadow:true,bytes:survey(w),cells:w.field.length,triangles:w.worldCount/3,probes:w.plan.decks.length}
 }
 story=0;state.walk=0;state.travel=false;state.ring=60;state.yaw=state.pitch=0;state.zoom=1;
 if(state.view===5)state.view=2;
 controls();record(s,span+' m crossing');
 render();dirty=false;await Q.onSubmittedWorkDone();$('wait').hidden=true;ready=true;lastTime=0;requestAnimationFrame(frame)
}
async function checkNow(){
 if(!ready)return;ready=false;pause=true;state.travel=false;
 $('wait').hidden=false;txt('wait','Comparing the same turn with a fresh build…');
 const saved=world;
 await Q.onSubmittedWorkDone();const a=await capture(),gpu=await verifyGPU(saved),f=facts(saved);
 const ref=manifest(f.span,f.shift);ref.mute=f.mute;
 const arrays=['vertices','lamp','field'].map(k=>equal(saved[k],ref[k]));
 const coverage=['normal','loss'].every(k=>saved.plan[k].every((n,i)=>n===ref.plan[k][i]));
 install(ref);const b=await capture(),changed=diff(a,b);
 const valid=coverage&&Object.values(gpu).every(Boolean)&&arrays.every(Boolean)&&changed===0&&new Set(a.subarray(0,8192)).size>1;
 reports.push({turn:ticket-1,state:{...state},gpu,arrays,coverage,changed,valid,pixels:a.length});if(reports.length>32)reports.shift();
 if(valid){useWorld(saved);release(ref)}else release(saved);
 controls();dirty=false;render();await Q.onSubmittedWorkDone();txt('checkResult',valid?'Exact. All buffers and '+countFmt(a.length)+' pixels matched.':'Check failed. Using the fresh build. '+changed+' differing pixels.');
 $('wait').hidden=true;ready=true;requestAnimationFrame(frame)
}
function events(){
 views.forEach((b,i)=>b.onclick=()=>select(i));options.forEach((b,i)=>b.onclick=()=>{if(ready&&spans[i]!==state.span)rebuild(spans[i]).catch(fail)});
 $('step').onclick=step;
 $('test').onclick=()=>checkNow().catch(fail);
 $('history').onclick=()=>saveData({seed,contract:'Displayed observations use full main, reflection and finish passes. Timings are local wall milliseconds for JavaScript and submission only. Scene traffic excludes frame uniforms and verification.',facts:facts(world),definition:dependencies,changes:journal,checks:reports},'Bellwater-Turns');
 Array.from($('offset').children).forEach((b,i)=>b.onclick=()=>edit({shift:i-1},b.textContent+' position'));
 $('walk').onclick=()=>{
  if(!state.travel){
   if(state.view!==5){select(5);state.walk=0;direction=1}
   if(state.walk>=1)direction=-1;else if(state.walk<=0)direction=1;
   pause=false
  }
  state.travel=!state.travel;controls()
 };
 $('path').oninput=()=>{state.travel=false;state.walk=+$('path').value/1000;controls()};
 $('pulse').onclick=()=>{state.ring=0;pause=false;controls()};
 $('freeze').onclick=()=>{pause=!pause;controls()};
 $('out').onclick=()=>edit({mute:!state.mute},state.mute?'Relight pair':'Extinguish pair');
 $('cca').onclick=()=>{editLayer(1)};$('light').onclick=()=>{editLayer(0)};
 $('inspect').onclick=()=>{$('panel').hidden=!$('panel').hidden;controls()};$('close').onclick=()=>$('inspect').click();
 $('hide').onclick=hide;canvas.ondblclick=hide;
 $('size').onchange=()=>{resize(+$('size').value);dirty=true};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,state.yaw,state.pitch]};
 canvas.onpointermove=e=>{if(!drag)return;state.yaw=drag[2]-(e.clientX-drag[0])*2.4/canvas.clientWidth;state.pitch=drag[3]+(e.clientY-drag[1])*1.7/canvas.clientHeight;dirty=true};
 canvas.onlostpointercapture=()=>drag=null;
 canvas.onwheel=e=>{e.preventDefault();state.zoom=clamp(state.zoom*Math.exp(e.deltaY*.001),.4,1.44);dirty=true};
 document.onkeydown=e=>{
  if(!ready||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key.toLowerCase()==='n')step();
  if(e.key==='Escape'){$('panel').hidden=true;$('ui').hidden=false;controls()}
  if(e.key.toLowerCase()==='h')hide();
  if(e.code==='Space'){e.preventDefault();$('freeze').click()}
  if('12345'.includes(e.key))select(+e.key-1)
 };
 $('save').onclick=()=>{
  const p=world.plan,doc={version:'CCA · The Inheritance of Light 01',facts:facts(world),gem,dependencies,seed,CCA,plan:p,extinguished:state.mute?p.middle:null,fieldFormat:'Sparse [linear address, flags + lamp mask shifted by 8]. X fastest. Deck and water use volumes. Other body flags sample mesh vertices and centres. Light masks are conservative spheres.',cells:[],groups:world.cuts,geometryTriangles:world.worldCount/3};
  world.field.forEach((b,i)=>{if(b)doc.cells.push([i,b])});
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(doc)],{type:'application/json'}));a.download='Bellwater-'+p.span+'m.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3500)
 }
}
(async()=>{
 await init();pause=true;if(innerWidth<950)$('panel').hidden=true;if(soft)$('size').value='640';
 resize(+$('size').value);events();await rebuild(homeSpan);
})().catch(fail)
