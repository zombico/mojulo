let playing=false,dirty=true,fresh=true,lastTick=0,saved=null
const names=['Graphic','Anime','Gen VII','Modern AA','Film','Inspect']
const press=(node,v)=>node.setAttribute('aria-pressed',String(v))
let split=false,part=.5,reference=null
const ductNames=['Sealed','East','West','Both']
const ventButtons=ductNames.map((name,i)=>{
 const b=document.createElement('button');b.textContent=name
 b.onclick=()=>{vents=i;if(!vents)split=false;dirty=true}
 $('ventset').append(b);return b
})
function divide(x){
 part=clamp(x,.05,.95)
 document.body.style.setProperty('--pos',part*100+'%')
}
divide(.5)
$('grip').onpointerdown=e=>$('grip').setPointerCapture(e.pointerId)
$('grip').onpointermove=e=>{if($('grip').hasPointerCapture(e.pointerId))divide(e.clientX/innerWidth)}
$('grip').onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft')divide(part+(e.key==='ArrowRight'?.03:-.03))}
$('compare').onclick=()=>{
 split=!split;if(split&&!vents)vents=3
 if(split&&fresh){go(5.6);camera(5)}
 dirty=true
}
$('delay').oninput=e=>{delay=+e.target.value;dirty=true}
$('shading').onchange=e=>{shade=e.target.checked;dirty=true}
function present(){
 $('seam').hidden=$('ref').hidden=$('compareLabel').hidden=!split
 if(split){
  const c=$('ref'),selected=vents
  vents=0;draw();reference=airflow
  if(c.width!==W||c.height!==H){c.width=W;c.height=H}
  c.getContext('2d').drawImage($('c'),0,0)
  vents=selected
 }
 draw()
}
const pct=x=>(100*x).toFixed(1)+'%'
function showAir(){
 ventButtons.forEach((el,i)=>press(el,i===vents))
 press($('compare'),split)
 $('when').textContent=delay.toFixed(1)+' s';$('delay').value=delay;$('shading').checked=shade
 const {waiting,hall,duct,east,west,transmission}=airflow
 const sky=shade?pct(transmission):'100%'
 const label=vents?(gate?ductNames[vents]+' open':ductNames[vents]+' at '+delay.toFixed(1)+' s'):'Sealed'
 $('readout').innerHTML='<div>'+label+'<b>'+pct((east+west)/parcels)+'</b>exhausted</div><div>Skylight<b>'+sky+'</b>transmitted</div>'
 if(split)$('compareLabel').innerHTML='Sealed<b>'+(shade?pct(reference.transmission):'100%')+'</b>skylight'
 $('mass').textContent=waiting+' pending · '+hall+' in hall · '+duct+' in ducts · '+east+' out east · '+west+' out west'
}
const buttons=names.map((name,i)=>{
 const b=document.createElement('button');b.textContent=name
 b.onclick=()=>{look=i;dirty=true}
 $('styles').append(b);return b
})
const fields=['Flame','Smoke','Light spill','Fragments','Streaks','Contacts']
function layers(){return [fire,smoke,spill,showPieces,showTraces,showHits]}
function setLayers(v){[fire,smoke,spill,showPieces,showTraces,showHits]=v;dirty=true}
const switches=fields.map((name,i)=>{
 const label=document.createElement('label'),el=document.createElement('input')
 el.type='checkbox';label.append(el,name);$('layers').append(label)
 el.onchange=()=>{const a=layers();a[i]=el.checked;saved=null;setLayers(a)}
 return el
})
function witness(){
 if(saved){setLayers(saved.a);trace=saved.id;saved=null}
 else{saved={a:layers(),id:trace};trace=-1;setLayers([false,false,true,false,false,true])}
}
$('witness').onclick=witness
function panel(on){
 document.body.classList.toggle('panel',on);$('panel').hidden=!on
 $('options').textContent=on?'Close':'Controls';press($('options'),on)
}
$('options').onclick=()=>panel($('panel').hidden)
$('restore').onclick=$('hide').onclick=()=>{
 panel(false);$('restore').hidden=$('ui').hidden;$('ui').hidden=!$('restore').hidden
}
function go(v){playing=false;fresh=false;t=v;dirty=true}
$('time').oninput=e=>go(+e.target.value)
$('rewind').onclick=()=>go(-.8)
$('play').onclick=()=>{
 if(fresh||t>=active.duration)t=-.8
 fresh=false;playing=!playing;dirty=true;lastTick=performance.now()
}
$('draft').oninput=e=>{wind=+e.target.value;dirty=true}
$('cam').onchange=e=>{camera(e.target.selectedIndex);dirty=true}
$('quality').onchange=e=>{budget=e.target.selectedIndex;dirty=true}
$('mat').onchange=e=>{active=compileEvent(e.target.value);dirty=true}
$('piece').oninput=e=>{if(saved)witness();trace=+e.target.value;showPieces=true;dirty=true}
$('gray').onchange=e=>{mono=e.target.checked;dirty=true}
$('ping').onclick=()=>{go(active.second+.05);camera(1);if(!saved)trace=active.trigger.id}
$('drop').onclick=()=>{go(active.firstWater+.065);camera(2);if(!saved)trace=active.contacts.find(h=>h.hit.kind==='water').id}
$('reset').onclick=()=>{
 saved=null;setLayers(fields.map(()=>true));go(1.64);fresh=true;wind=.12;vents=1;delay=3.5;shade=true;split=false;divide(.5);active=compileEvent();camera(5)
 mono=false;look=4;budget=1;trace=-1;$('speed').value='1'
}
let drag=null
$('c').onpointerdown=e=>{drag=[e.clientX,e.clientY,yaw,elev];$('c').setPointerCapture(e.pointerId)}
$('c').onpointermove=e=>{
 if(!drag)return
 yaw=drag[2]+(e.clientX-drag[0])*.005;elev=clamp(drag[3]+(e.clientY-drag[1])*.004,max(-1.34,Math.asin(clamp((.25-cameras[view][3])/cameras[view][2],-1,1))),min(1.28,Math.asin(clamp((9.33-cameras[view][3])/cameras[view][2],-1,1))));dirty=true
}
$('c').onlostpointercapture=()=>drag=null
$('c').onwheel=e=>{e.preventDefault();zoom=clamp(zoom*exp(-e.deltaY*.001),.48,2.7);dirty=true}
window.onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
 if(e.key==='Escape')panel(false)
 if(e.code==='KeyH')$('hide').click()
 if(e.code==='KeyI')witness()
 if(e.code==='Space'&&!['SELECT','BUTTON'].includes(e.target.tagName)&&e.target.type!=='checkbox'){e.preventDefault();$('play').click()}
 if(e.key>='1'&&e.key<='6'){look=+e.key-1;dirty=true}
}
window.onresize=()=>{resize();dirty=true}
function update(){
 showAir()
 const {moving,settled}=metric.counts
 $('stamp').textContent=(t>=0?'+':'−')+abs(t).toFixed(3)+' s'
 $('phase').textContent=t<0?'Containment':t<.065?'First light':t<min(active.second,active.firstWater)?'Rupture':abs(t-active.second)<.19?'East screen':t<1.55?'Rebounds':t<2.6?'Rising smoke':!gate?'Ceiling layer':airflow.hall>200?'Extraction':'Clearing'
 $('time').value=t;$('cam').selectedIndex=view;$('quality').selectedIndex=budget
 $('draft').value=wind;$('mat').value=active.material;$('gray').checked=mono
 $('play').textContent=playing?'Pause':fresh||t>=active.duration?'Replay':'Play'
 $('piece').value=trace;$('pieceID').textContent=trace<0?'Off':'#'+trace
 press($('witness'),!!saved);$('witness').textContent=saved?'Full scene':'Light only'
 switches.forEach((el,i)=>el.checked=layers()[i]);buttons.forEach((b,i)=>press(b,i===look))
 const f=active.pieces[trace]
 $('story').textContent=(f?f.matter+' · '+sample(f,t).state+' · '+f.legs.length+' contacts. ':'')+'East screen at '+active.second.toFixed(3)+' s. First water at '+active.firstWater.toFixed(3)+' s.'
 $('info').innerHTML=moving+' moving · '+settled+' settled<br>'+metric.steps+' volume steps max · '+metric.parts+' marks<br>'+metric.rebuilds+' hall passes · '+metric.shadowFaces+' shadow faces<br>'+metric.lighting+' lighting passes<br>'+(metric.uploads/1024).toFixed(1)+' KiB geometry<br>'+(metric.airUpload/1024).toFixed(0)+' KiB air field'
}
function tick(now){
 if(playing){
  t=min(active.duration,t+clamp((now-lastTick)*.001,0,.105)*Number($('speed').value))
  if(t>=active.duration)playing=false
  dirty=true
 }
 lastTick=now
 if(dirty){present();update();dirty=false}
 requestAnimationFrame(tick)
}
camera(5);t=1.64;tick(performance.now());$('msg').hidden=true;$('ui').hidden=false
