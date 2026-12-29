const methods=['Room only','Linked','Selective','Full']
let moving=null,pending=false,drag=null
function update(){
 $('world').selectedIndex=space
 $('cam').selectedIndex=view
 $('open').value=Math.round(gate*100)
 $('percent').value=$('open').value+'%'
 $('toggle').textContent=gate>=.5?'Close':'Open'
 $('lamp').textContent=on?'Lamp on':'Lamp off'
 $('lamp').classList.toggle('on',on)
 $('lamp').setAttribute('aria-pressed',String(on))
 $('play').textContent=moving?'Ⅱ Pause':'▶︎ Cycle'
 $('step').textContent=pose>=.5?'Return':'Step'
 $('stats').textContent=stats.reason+'  ·  '+stats.tiles+' / 256 tiles'+(method===2&&stats.tiles!==256?'  ·  96 limit':'')
 Array.from($('methods').children).forEach((b,i)=>{b.classList.toggle('on',i===method);b.setAttribute('aria-pressed',String(i===method))})
}
function request(){if(!pending){pending=true;requestAnimationFrame(tick)}}
function stopMove(){moving=null;request()}
function ease(t){t=clamp(t,0,1);return t*t*(3-2*t)}
function cycle(t){
 gate=ease((t-.5)/1.95)-ease((t-6.55)/1.87)
 pose=ease((t-4.75)/1.28)*(1-ease((t-8.76)/1.09))
 on=t<3.18||t>4.04
}
function tick(now){
 pending=false
 if(moving){
  let {type,start,from,to,duration}=moving
  let a=clamp((now-start)/duration,0,1)
  if(type==='cycle')cycle((now-start)*.001%10)
  else{
   let val=from+(to-from)*ease(a)
   if(type==='door')gate=val;else pose=val
   if(a===1){if(type==='door')gate=to;else pose=to;moving=null}
  }
 }
 draw();update();if(moving)request()
}
function animate(type,from,duration){
 moving={type,start:performance.now(),from,to:from>=.5?0:1,duration};request()
}
function choose(m){if(m!==method){method=m;invalidate();request()}}
methods.forEach((s,i)=>{let b=document.createElement('button');b.textContent=s;b.onclick=()=>choose(i);$('methods').appendChild(b)})
$('open').oninput=e=>{gate=Number(e.target.value)/100;stopMove()}
$('lamp').onclick=()=>{on=!on;stopMove()}
$('play').onclick=()=>moving?stopMove():animate('cycle',0,10000)
$('step').onclick=()=>animate('step',pose,1120)
$('toggle').onclick=()=>animate('door',gate,1390)
$('world').onchange=e=>{space=e.target.selectedIndex;bay();request()}
function camera(v){view=v;az=el=0;request()}
$('cam').onchange=e=>camera(e.target.selectedIndex)
$('reset').onclick=()=>{moving=null;gate=1;pose=0;on=true;camera(0);choose(2)}
$('restore').onclick=$('hide').onclick=()=>{$('hud').hidden=!$('hud').hidden;$('restore').hidden=!$('hud').hidden}
$('help').onclick=()=>{stopMove();$('info').showModal()}
$('back').onclick=()=>$('info').close()
$('c').onpointerdown=e=>{drag=[e.clientX,e.clientY,az,el];$('c').setPointerCapture(e.pointerId)}
$('c').onpointermove=e=>{if(!drag)return;az=clamp(drag[2]+(drag[0]-e.clientX)*1.34/innerWidth,-.62,.62);el=clamp(drag[3]+(e.clientY-drag[1])*.94/innerHeight,-.47,.45);request()}
$('c').onlostpointercapture=()=>drag=null
$('c').ondblclick=()=>camera(view)
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||$('info').open)return
 const k=e.key.toLowerCase()
 if(k===' '&&e.target.matches('button,select'))return
 let id={' ':'toggle',l:'lamp',m:'step',h:'hide',r:'reset','?':'help'}[k]
 if(id)$(id).click()
 else if(k==='c')camera((view+1)%3)
 else if(/^[1-4]$/.test(k))choose(+k-1)
 else return
 e.preventDefault()
})
addEventListener('resize',request)
bay();draw();update();$('wait').hidden=true;$('hud').hidden=false
