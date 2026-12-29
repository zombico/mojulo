const presets=[['Flood',[]],['Lock',['lock']],['Shore',['shore']],['Repair',['sleeve']],['Salvage',['lock','shore','east']],['Cascade',['west']],['Lower',['west','east']]]
const commands={lock:'Lock',shore:'Shore',sleeve:'Sleeve',lift:'Lift',east:'Recover E',west:'Recover W'}
const write=(k,v)=>$(k).textContent=v,click=(k,f)=>$(k).onclick=f,fmt=n=>n.toFixed(2),kn=n=>fmt(n/1000)
let playing=false,dirty=true,last=0,total=6
function seek(u){t=clamp(u,0,total);playing=false;dirty=true}
function play(){if(t>=total-.0001)seek(0);last=performance.now();playing=true}
function replay(){seek(0);play()}
function toggle(){if(playing)seek(t);else play()}
function showLoads(on){

 study=on;$('labels').hidden=!on;$('inspect').classList.toggle('sel',on)
 write('inspect',on?'Hide loads':'Show loads');dirty=true
}
function ballast(){
 const m=+$('extra').value,l=plan.reload(m)
 write('kg',m+' kg')
 write('restLoad',(l.mode==='hold'?'Holding':l.mode==='tip'?'Unbalanced':'Overload at '+l.over.join(', '))+' · '+l.contacts.map(a=>a.id+' '+kn(a.N)+' kN').join(' · '))
 $('restLoad').style.color=l.mode==='hold'?'#91f5db':'#ff9775'
}
function choose(list,travel=2.4,clear=false,autoplay=false){
 plan=run(list,travel,clear)
 const p=plan
 total=p.settled+2.54;$('tm').max=total
 $('travel').value=travel;$('sweep').checked=clear;$('travel').disabled=p.cart!==travel||list.includes('lock')
 write('end',fmt(total)+' s');write('distance',p.cart===null?'lifted':fmt(p.cart)+' m')
 write('cost',p.cost+' / 5 units')
 $('ticks').replaceChildren()
 for(const n of [releaseAt,...(p.duration?[p.impact]:[]),...p.phases.map(a=>a.at)]){
  const tag=document.createElement('i');tag.style.left=n/total*100+'%';$('ticks').append(tag)
 }
 for(let [i,b] of [...$('orders').children].entries()){
  const c=presets[i][1];b.classList.toggle('sel',list.length===c.length&&list.every(k=>c.includes(k))&&travel===2.4&&!clear)
 }
 for(let b of $('works').children){
  const k=b.dataset.k,used=list.includes(k)
  b.classList.toggle('sel',used)
  b.disabled=!used&&(p.cost+menu[k]>5||list.includes(({east:'sleeve',sleeve:'east',lift:'lock',lock:'lift'})[k]))
 }
 const before=p.history[0]
 const a=before.contacts.map(c=>c.id.toUpperCase()+'  '+kn(c.N)+' / '+kn(c.limit)+(c.N>c.limit?'  ×':''))
 write('report',['Demand at release / capacity',...(a.length?a:['No static balance']),...p.crushed.map(k=>k+' fails at release'),...p.phases.map(r=>fmt(r.begin)+' s  '+r.lost+' fails'),p.mode==='hold'?'Level through the flood':fmt(p.settled)+' s  '+fmt(abs(p.finalAngle)*180/PI)+'° at rest'].join('\n'))
 const shock=p.joules+p.phases.reduce((sum,a)=>sum+a.energy,0)
 write('studyHint',p.mode==='hold'?'Smallest reserve is '+kn(min(...p.rest.contacts.map(q=>q.limit-q.N)))+' kN.':(p.mode==='tip'?'Pivot at x = '+fmt(p.end.pivot)+' m. ':'Both bearings released. ')+Math.round(shock/1000)+' kJ before impact'+(p.phases.length?'s combined.':'.'))
 ballast()
 if(autoplay)replay();else seek(1.21)
}
function pick(i){choose(presets[i][1],2.4,false,true)}
for(const [i,[name]] of presets.entries()){
 const b=document.createElement('button');b.textContent=name;b.onclick=()=>pick(i);$('orders').append(b)
}
for(let [key,name] of Object.entries(commands)){
 const b=document.createElement('button');b.dataset.k=key;b.textContent=name
 const n=document.createElement('span');n.textContent=menu[key];b.append(n)
 b.onclick=()=>choose(plan.commands.includes(key)?plan.commands.filter(a=>a!==key):[...plan.commands,key],+$('travel').value,$('sweep').checked)
 $('works').append(b)
}
function read(){
 const p=plan,r=p.phases.filter(q=>t>=q.at).at(-1)
 let l=t<p.impact?p.history[0]:r?.rest??p.initial
 let msg
 if(t<releaseAt){
  const x=p.cart===null?null:p.cart*smooth(0,1.16,t)
  if(t<1.16)l=bearing(x===null?[p.loads[0]]:[p.loads[0],{...p.loads[1],x}],p.seats)
  msg='Before release  ·  '+kn(l.W)+' kN  ·  centre at '+fmt(l.x)+' m'
 }else if(p.mode==='hold'){
  msg='Span held  ·  '+kn(min(...p.rest.contacts.map(q=>q.limit-q.N)))+' kN minimum reserve'
 }else if(t<p.impact){
  msg=(p.crushed.length?p.crushed.join(' + ')+' crushed  ·  ':'')+(p.mode==='drop'?'Free fall':'Tipping about x = '+fmt(p.end.pivot)+' m')
 }else if(t<p.settled){
  const step=p.phases.find(q=>q.at>t)
  msg=step.lost+' overloaded  ·  '+(t<step.begin?'catching the deck':'tipping again')
 }else{
  msg=(t<p.settled+.36?'Impact  ·  '+Math.round((r?.energy??p.joules)/1000)+' kJ':(p.phases.length+1)+' impact'+(p.phases.length?'s':'')+'  ·  '+fmt(abs(p.finalAngle)*180/PI)+'° at rest')+'  ·  '+p.rest.contacts.map(q=>q.id+' '+kn(q.N)+' kN').join(' / ')
 }
 write('caption',msg);write('play',playing?'Pause':'Play');write('now',fmt(t)+' s');$('tm').value=t
 if(!study)return
 $('labels').replaceChildren()
 const addTag=(q,label,col)=>{
  const [x,y]=projection(q),el=document.createElement('div')
  el.style.left=x+'px';el.style.top=(y-(innerWidth<650?20:34))+'px';el.style.color=col;el.textContent=label;$('labels').append(el)
 }
 if(t>=releaseAt&&t<p.impact&&p.mode==='tip')addTag([p.end.pivot,-1,deckZ],'PIVOT\n'+fmt(p.end.pivot)+' m','#ffdaa2')
 else for(let q of l.contacts)addTag([q.at,-1.04,q.top??deckZ],q.id.toUpperCase()+'\n'+kn(q.N)+' kN',q.N>q.limit?'#ff9176':q.N>q.limit*.9?'#ffda96':'#99ffdf')
}
let priorStudy=false
function panel(on){
 if(on&&$('panel').hidden)priorStudy=study
 if(!on&&!$('panel').hidden)showLoads(priorStudy)
 $('panel').hidden=!on;document.body.classList.toggle('open',on);write('open',on?'Close':'Work orders')
 if(on){seek(t);showLoads(true)}
}
function hud(on){panel(false);$('hud').hidden=!on;$('show').hidden=on}
click('open',()=>panel($('panel').hidden));click('done',()=>panel(false));click('inspect',()=>showLoads(!study))
click('play',toggle);click('again',replay);click('preview',replay)
for(let k of ['before','release'])click(k,()=>seek(releaseAt-.001))
for(let k of ['rest','final'])click(k,()=>seek(total))
click('first',()=>seek(plan.impact+.045));click('clear',()=>{$('extra').value=0;choose([])})
click('guide',()=>{$('help').hidden=!$('help').hidden;if(!$('help').hidden)$('panel').scrollTop=$('panel').scrollHeight})
click('hide',()=>hud(false));click('show',()=>hud(true))
$('sweep').onchange=()=>{let u=t;choose(plan.commands,+$('travel').value,$('sweep').checked);seek(u)}
$('extra').oninput=ballast
$('travel').oninput=e=>choose(plan.commands,+e.target.value,$('sweep').checked)
$('tm').oninput=e=>seek(+e.target.value)
$('camera').onchange=e=>{camera(e.target.selectedIndex);dirty=true}
const canvas=$('c')
let drag=null
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,angleX,alt]}
canvas.onpointermove=e=>{
 if(!drag)return
 angleX=clamp(drag[2]+(e.clientX-drag[0])*.004,-1.21,1.21)
 alt=clamp(drag[3]+(e.clientY-drag[1])*.005,-.12,1.39);dirty=true
}
canvas.onlostpointercapture=()=>drag=null
canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*exp(-e.deltaY*.001),.68,2.7);dirty=true}
canvas.ondblclick=()=>{camera(0);$('camera').selectedIndex=0;dirty=true}
window.onkeydown=e=>{
 if(e.metaKey||e.altKey||e.ctrlKey)return
 const k=e.key.toLowerCase()
 if(k==='escape'){hud(true);showLoads(false)}
 if(e.target.matches('select,input'))return
 if(k===' '){e.preventDefault();toggle()}
 if(k==='h')hud($('hud').hidden)
 if(k==='l')showLoads(!study)
 if(k===','||k==='.')seek(t+(k==='.'?1:-1)/60)
 if(/^[1-7]$/.test(k))pick(+k-1)
}
function frame(now){
 if(playing){
  t+=clamp((now-last)/1000,0,.09)*+$('rate').value;last=now;dirty=true
  if(t>=total)seek(total)
 }
 if(dirty){draw();read();dirty=false}
 requestAnimationFrame(frame)
}
window.onresize=()=>{resize();dirty=true}
choose([]);hud(true);frame(performance.now());$('msg').hidden=true
