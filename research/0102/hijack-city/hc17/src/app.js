const el=id=>document.getElementById(id),view=el('view'),dialog=el('dialog'),spec=bellwater(),site=makeDistrict(spec)
let game=site.spawn(),mode='map',tool='h',hover=-1,keys={},angle=.46,elevation=.59,zoom=1,drag=null,timer,renderer,prev=0
const slot=site.format+'/save'
function note(s){
 if(dialog.open){el('message').textContent=s;return}
 el('toast').textContent=s;el('toast').hidden=false
 clearTimeout(timer);timer=setTimeout(()=>el('toast').hidden=true,3000)
}
function attempt(fn){try{return fn()}catch(e){note(e.message);return false}}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function camera(t){
 const aspect=view.clientWidth/view.clientHeight,blueprint=mode==='plan'?1:0,walking=mode==='walk'
 const yaw=blueprint?0:walking?game.walker.yaw:angle,pitch=blueprint?1.473:walking?game.walker.pitch:elevation
 const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.sin(pitch),v=Math.cos(pitch)
 const side=[c,0,-s],up=[-s*u,v,-c*u],forward=[-s*v,-u,-c*v]
 const d=Math.max(122,159/aspect)/zoom
 const A=innerWidth<=670&&innerHeight>540?123:innerHeight>540?96:60
 const B=innerHeight<=540?70:innerWidth<=980?153:111
 const fit=Math.max(37.2*innerHeight/Math.max(60,innerHeight-A-B),50/aspect)
 const eye=blueprint?[0,125,12.25+(B-A)*fit/innerHeight]:walking?[game.walker.x,1.89,game.walker.z]:forward.map((f,i)=>(i===1?3.3:0)-d*f)
 const scale=blueprint?fit:walking?.631:.475
 return {eye,side,up,forward,scale,aspect,ortho:blueprint,blueprint,night:+game.dusk,clock:t}
}
function pick(x,y,cam=camera(0)){
 const {scale,ortho,aspect,side,up,eye,forward}=cam
 const dx=(2*x/view.clientWidth-1)*scale*aspect,dy=(1-2*y/view.clientHeight)*scale
 const bias=side.map((a,i)=>a*dx+up[i]*dy)
 const start=eye.map((a,i)=>a+ortho*bias[i]),dir=forward.map((a,i)=>a+(1-ortho)*bias[i])
 if(dir[1]>-.0001)return -1
 const t=(.04-start[1])/dir[1]
 if(!ortho){
  for(let j=1;j<t;j+=.55){
   const px=start[0]+dir[0]*j,pz=start[2]+dir[2]*j,i=site.where(px,pz)
   const key=game.plan[i],half=spec.tiles[key]?.half
   if(half&&start[1]+dir[1]*j<(key==='t'?19:7)){
    const p=site.grid.cell(i)
    if(Math.abs(px-p.x)<half&&Math.abs(pz-p.z)<half)return i
   }
  }
 }
 return site.where(start[0]+dir[0]*t,start[2]+dir[2]*t)
}
function cellName(i){return String.fromCharCode(65+i%9)+(1+Math.floor(i/9))}
const icons=[
 '<path d="M3 23 11 2h10l8 21" fill="#687f7c"/><path d="M16 5v5m0 4v6" stroke="#ffe5a4" stroke-width="2"/>',
 '<path d="M5 23V10l11-8 11 8v13Z" fill="#dba36d"/><path d="M1 13 16 1l15 12h-6l-9-7-9 7Z" fill="#823d31"/><path d="M13 23v-8h6v8" fill="#254346"/>',
 '<path d="M5 23V6h22v17" fill="#558579"/><path d="M3 13 6 3h20l3 10Z" fill="#ebb660"/><path d="M11 4 9 13m7-9v9m5-9 2 9" stroke="#b74a30" stroke-width="3"/><path fill="#fbe7bf" d="M8 16h16v5H8z"/>',
 '<path d="M8 23v-6m12 6v-7" stroke="#653329" stroke-width="3"/><path d="M0 19 9 4l8 15Z" fill="#6b9c67"/><path d="M9 19 20 0l11 19Z" fill="#1f6353"/>',
 '<path d="M10 24V9h12v15Z" fill="#dda359"/><path d="m7 10 9-10 9 10Z" fill="#134853"/><circle cx="16" cy="14" r="3" fill="#fff2d6"/>',
 '<path d="M13 22 3 13 16 1l12 10-11 11Z" fill="#c58876"/><path d="m3 13 6-6 11 11-4 4h-4Z" fill="#645a58"/><path d="M19 23h11" stroke="#855a48" stroke-width="2"/>'
]
const tools=Object.keys(spec.tiles)
for(const [i,k] of tools.entries()){
 let btn=document.createElement('button');btn.id='tool'+i;btn.title=(i+1)+' · '+spec.tiles[k].name
 btn.innerHTML='<svg viewBox="0 0 32 26">'+icons[i]+'</svg><span>'+spec.tiles[k].name+'</span>'
 btn.onclick=()=>{tool=k;sync()}
 el('tools').append(btn)
}
function sync(){
 document.body.dataset.mode=mode
 for(const id of ['map','walk','plan']){el(id).classList.toggle('on',id===mode);el(id).setAttribute('aria-pressed',id===mode)}
 tools.forEach((k,i)=>{el('tool'+i).classList.toggle('on',tool===k);el('tool'+i).setAttribute('aria-pressed',tool===k)})
 el('stats').textContent=game.survey.roads+(game.survey.roads===1?' street':' streets')+' · '+(game.plan.match(/[hst]/g)||[]).length+((game.plan.match(/[hst]/g)||[]).length===1?' building':' buildings')
 el('sun').textContent=game.dusk?'Daylight':'Dusk'
 el('guide').textContent=game.destination!==null?'Walking to '+cellName(game.destination)+'   ·   Esc to stop':mode==='map'?'Drag to orbit   ·   Tap a destination to walk there':mode==='walk'?'Drag to look   ·   WASD or arrows to move':''
 position()
}
function position(){
 const i=mode==='plan'&&hover>=0?hover:site.where(game.walker.x,game.walker.z)
 const label=mode==='plan'?'Placing '+spec.tiles[tool].name:'Parcel '+cellName(i)+'   /   '+(mode==='walk'?'On foot':'Lake district')
 if(el('label').textContent!==label)el('label').textContent=label
 const name=i===spec.gate?'Boat landing':game.plan[i]==='.'?'Meadow':spec.tiles[game.plan[i]].name
 const text=mode==='plan'?cellName(i)+' · '+name:name
 if(el('place').textContent!==text)el('place').textContent=text
}
function setMode(s){el('toast').hidden=true;mode=s;keys={};hover=-1;drag=null;sync()}
function rebuild(){renderer.rebuild(landscape(site,game));sync()}
function edit(i,k){if(game.edit(i,k)){el('toast').hidden=true;rebuild()}}
function undo(reverse){game.back(reverse);rebuild()}
function changeZoom(n){zoom=clamp(zoom*n,.64,1.82)}
function save(){
 try{localStorage.setItem(slot,JSON.stringify(game.save()));note('District saved on this device.')}
 catch{if(!dialog.open)files();note('Storage unavailable. Download a file instead.')}
}
function files(){el('toast').hidden=true;keys={};el('message').textContent='';dialog.showModal()}
function switchGame(g){game=g;angle=.46;elevation=.59;zoom=1;setMode('map');rebuild();dialog.close()}
function load(text){
 if(!text)throw Error('No local save yet.')
 if(text.length>8192)throw Error('The district file is too large.')
 let raw
 try{raw=JSON.parse(text)}catch{throw Error('Unreadable district file.')}
 switchGame(site.open(raw));note('District reopened.')
}
const controls={
 map:()=>setMode('map'),walk:()=>setMode('walk'),plan:()=>setMode('plan'),
 left:()=>angle-=Math.PI/4,right:()=>angle+=Math.PI/4,minus:()=>changeZoom(.87),plus:()=>changeZoom(1.15),
 undo:()=>undo(false),redo:()=>undo(true),sun:()=>{game.toggle();sync()},save,files,saveHere:save,
 close:()=>dialog.close(),load:()=>load(localStorage.getItem(slot)),
 shuffle:()=>switchGame(site.spawn(game.seed%2147483647+1)),empty:()=>switchGame(site.spawn(game.seed,true)),
 download(){
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([JSON.stringify(game.save(),null,2)],{type:'application/json'}))
   a.download='Bellwater-'+game.seed+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 },choose:()=>el('upload').click()
}
for(let [id,fn] of Object.entries(controls))el(id).onclick=()=>attempt(fn)
el('upload').onchange=async e=>{
 const f=e.target.files[0];e.target.value=''
 if(!f)return
 if(f.size>8192)return note('The district file is too large.')
 try{load(await f.text())}catch(e){note(e.message)}
}
view.onpointerdown=e=>{
 if(drag)return
 view.setPointerCapture(e.pointerId)
 drag={x:e.clientX,y:e.clientY,d:0,id:e.pointerId}
}
view.onpointermove=e=>{
 if(drag&&e.pointerId===drag.id){
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  drag.x=e.clientX;drag.y=e.clientY;drag.d+=Math.abs(dx)+Math.abs(dy)
  if(mode==='map'){angle-=dx*.007;elevation=clamp(elevation+dy*.006,.18,1.4)}
  if(mode==='walk'){
   if(game.destination!==null){game.stop();sync()}
   game.walker.yaw-=dx*.006;game.walker.pitch=clamp(game.walker.pitch+dy*.005,-1.18,1.18)
  }
 }
 if(mode!=='walk'){hover=pick(e.clientX,e.clientY);position()}
}
view.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const click=drag.d<7;drag=null
 if(!click)return
 const i=pick(e.clientX,e.clientY)
 if(i<0)return
 attempt(()=>{
  if(mode==='plan')edit(i,tool)
  else {game.go(i);sync()}
 })
}
view.onpointerleave=()=>{hover=-1;position()}
view.onpointercancel=()=>drag=null
view.onwheel=e=>{if(mode==='map'){e.preventDefault();changeZoom(Math.exp(-.001*e.deltaY))}}
for(let btn of document.querySelectorAll('#pad button')){
 const k=btn.dataset.move
 btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);keys[k]=true}
 btn.onpointerup=btn.onlostpointercapture=btn.onpointercancel=()=>keys[k]=false
}
window.onkeydown=e=>{
 if(dialog.open||e.ctrlKey||e.altKey||e.metaKey)return
 const k=e.key.toLowerCase()
 if(k.startsWith('arrow'))e.preventDefault()
 keys[k]=true
 if(e.repeat)return
 attempt(()=>{
  if(k==='g')setMode(mode==='plan'?'map':'plan')
  else if(k==='k')save()
  else if(k==='l')files()
  else if(k==='escape'){if(game.destination!==null){game.stop();sync()}else setMode('map')}
  else if(mode==='plan'){
    if(k==='z'||k==='y')undo(k==='y')
    if(/^[1-6]$/.test(k)){tool=tools[+k-1];sync()}
  }else if(['w','a','s','d','arrowup','arrowdown'].includes(k)&&mode==='map'){setMode('walk');keys[k]=true}
 })
}
window.onkeyup=e=>keys[e.key.toLowerCase()]=false
window.onblur=()=>{keys={};drag=null}
function update(dt){
 if(dialog.open||mode==='plan')return
 const w=game.walker,was=game.destination
 if(mode==='walk'){
   const f=+(keys.w||keys.arrowup||0)-(keys.s||keys.arrowdown||0),side=+(keys.d||0)-(keys.a||0)
   const dy=(keys.arrowleft||0)-(keys.arrowright||0)
   if(dy){game.stop();w.yaw+=dy*dt*1.85}
   if(f||side){
     const speed=(keys.shift?10:5.6)*dt/Math.hypot(f,side),c=Math.cos(w.yaw),s=Math.sin(w.yaw)
     game.move((side*c-f*s)*speed,(-f*c-side*s)*speed)
   }
 }else angle+=((keys.arrowright||0)-(keys.arrowleft||0))*dt
 game.tick(dt)
 if(was!==game.destination)sync()
}
function marks(time){
 const {data,cone,box,origin,point:P,tri}=mesh(),w=game.walker
 if(mode==='plan'){
   for(let i=0;i<63;i++){
    const {x,z}=site.grid.cell(i);origin(x,z)
    const c=i===hover?'ffae28':'f4edce',width=i===hover?.53:.079
    for(let k of [-4.78,4.78]){
     box(k,24,0,width,0,9.68,c,3)
     box(0,24,k,9.68,0,width,c,3)
    }
    if(game.plan[i]==='.'){
      box(0,.19,0,2.28,0,.29,'fff0ce',3)
      box(0,.19,0,.29,0,2.28,'fff0ce',3)
    }
   }
 }
 if(mode!=='walk'){
   origin(w.x,w.z)
   const y=mode==='plan'?11:3+Math.sin(time*2.7)*.24
   cone(0,y,0,.06,1.26,2.4,'ffb526',12,3);cone(0,y+2.4,0,1.26,.63,.82,'fff0cc',12,3)
   cone(0,.1,0,.62,.46,1.31,'b64e27');cone(0,1.41,0,.42,.26,.52,'fff1be')
 }
 if(mode!=='plan')for(let p of game.path){origin(p.x,p.z);cone(0,.114,0,.21,.21,.03,'ffd45a',6,3)}
 return data
}
function frame(t){
 const dt=Math.min(.1,(t-prev)*.001);prev=t
 update(dt);position()
 renderer.frame(camera(t*.001),marks(t*.001))
 requestAnimationFrame(frame)
}
attempt(()=>{renderer=renderKit(view);rebuild();requestAnimationFrame(frame)})
