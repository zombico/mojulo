if(cap)document.body.classList.add('capture')
else{
 const q=s=>document.querySelectorAll(s),press=(b,v)=>b.setAttribute('aria-pressed',!!v)
 const names={iris:'18B · On the return',still:'17 · Fixed focus',control:'Composed',proud:'Defiant',effort:'Straining'}
 const defaults={...cfg,mode:'portrait',track:'spar',side:innerWidth<625?'new':'both',angle:-9,tilt:2,light:-37,zoom:1.12,t:100/240,panels:false,mood:'focus',take:'iris',other:'control'}
 let dirty=true,run=false,last=0,drag=null,initial=true
 function sync(){
  dirty=true
  for(const id of ['mode','side','other','early','residue','hint','zoom'])$(id).value=cfg[id]
  $('left').textContent=names[cfg.other];$('right').textContent=names[cfg.take]
  for(const id of ['divider','compare','left'])$(id).hidden=cfg.side!=='both'
  $('intensity').value=Math.round(cfg.hint*100)+'%';$('lead').value=cfg.early+' f';$('linger').value=Math.round(cfg.residue*100)+'%'
  for(const b of q('[data-t]'))press(b,cfg.take===b.dataset.t)
  for(const b of q('[data-angle]'))press(b,Math.abs(cfg.angle-b.dataset.angle)<.005)
  $('play').textContent=run?'Pause':cfg.t*240>=106.99?'Replay':'Play'
  press($('tune'),!$('tuning').hidden)
 }
 function stop(){run=false;sync()}
 $('reset').onclick=()=>{Object.assign(cfg,defaults);initial=true;$('tuning').hidden=true;$('speed').value='.25';stop()}
 for(const b of q('[data-f]'))b.onclick=()=>{initial=false;cfg.t=+b.dataset.f/240;stop()}
 for(const b of q('[data-t]'))b.onclick=()=>{if(b.dataset.t===cfg.other&&cfg.take!==cfg.other)cfg.other=cfg.take;cfg.take=b.dataset.t;sync()}
 for(const b of q('[data-angle]'))b.onclick=()=>{cfg.angle=+b.dataset.angle;cfg.tilt=2;sync()}
 for(const id of ['mode','side','other'])$(id).onchange=e=>{
  if(id==='other'&&e.target.value===cfg.take)cfg.take=cfg.other==='still'?(cfg.take==='iris'?'control':'iris'):cfg.other
  cfg[id]=e.target.value;sync()
 }
 for(const id of ['early','residue','hint','zoom'])$(id).oninput=e=>{cfg[id]=+e.target.value;sync()}
 $('tune').onclick=()=>{$('tuning').hidden=!$('tuning').hidden;sync()}
 $('play').onclick=()=>{if(!run&&(initial||cfg.t*240>=106.99))cfg.t=71/240;initial=false;run=!run;last=performance.now();sync()}
 $('seek').oninput=e=>{initial=false;cfg.t=e.target.value/240;stop()}
 const el=renderer.domElement
 el.onpointerdown=e=>{drag=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId)}
 el.onlostpointercapture=()=>drag=null
 el.onpointermove=e=>{if(!drag)return
  cfg.angle-=(e.clientX-drag[0])*.42;cfg.tilt=max(-40,min(60,cfg.tilt+.27*(e.clientY-drag[1])))
  drag=[e.clientX,e.clientY];sync()
 }
 el.onwheel=e=>{e.preventDefault();cfg.zoom=min(1.65,max(.65,cfg.zoom*Math.exp(-e.deltaY*.001)));sync()}
 new ResizeObserver(()=>dirty=true).observe(stage)
 function draw(now){
  const dt=Math.max(0,min(.09,(now-last)/1000));last=now
  if(run){cfg.t=Math.min(107/240,cfg.t+dt*Number($('speed').value)/8);if(cfg.t>=107/240)stop()}
  if(run||dirty){
   show()
   const f=cfg.t*240
   for(const b of q('[data-f]'))press(b,Math.abs(+b.dataset.f-f)<.48)
   const {x,fix,breath,p}=window.cue18
   const pct=t=>Math.round(100*t)+'%'
   const phase=f<=phrase18.load+1?(x.low>.06?'Coiling':'Preparing'):x.draw>.05?'Returning':x.drive>.05?'Extending':x.out>.8?'At reach':x.low>.17?'Coiling':f<80?'Preparing':'Settling'
   $('note').innerHTML='<strong>'+phase+'</strong> &nbsp; · &nbsp; Gaze '+pct(fix)+' &nbsp; · &nbsp; Brace '+pct(x.pressure)+(cfg.take==='iris'?' &nbsp; · &nbsp; Corner '+pct(p.corner):' &nbsp; · &nbsp; Exhale '+pct(breath))
   $('phase').value='f '+Number(f.toFixed(2));$('seek').value=f
   dirty=false;window.frameReady=true
  }
  requestAnimationFrame(draw)
 }
 $('reset').click();draw(performance.now())
}
