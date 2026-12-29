let active,trace=-1,playing=false,dirty=true,original,clock=0,selected=-1
const entries=[...presets.map(p=>compose(p)),guest]
const fields=[['Paths','paths',forms],['Motion','motion',movements],['Material','material',materials],['Release','release',departures]]
const click=(k,f)=>$(k).onclick=f
const fmt=v=>v.toFixed(2),write=(id,v)=>$(id).textContent=v
function seek(v){playing=false;t=clamp(v,0,active.total);dirty=true}
function play(){clock=performance.now();playing=true;dirty=true}
function restart(){seek(0);play()}
function toggle(){if(playing)seek(t);else if(t>=active.total-.001)restart();else play()}
function showProbe(){
 const n=active.nodes[+$('sample').value],end=n.landing.position
 write('number','#'+n.id)
 write('probe',fmt(n.release)+' s → '+fmt(n.contact)+' s · '+n.landing.material+'\nXYZ  '+end.map(fmt).join('  ')+' m')
 if(trace>=0)trace=n.id
 $('inspect').classList.toggle('sel',trace>=0)
 write('inspect',trace>=0?'Hide path':'Trace')
 dirty=true
}
function update(plan,restartAtPose=false){
 const prior=active
 active=plan
 const r=plan.r
 seek(restartAtPose||!prior||abs(t-prior.hero)<.001?plan.hero:t)
 write('title',r.title)
 $('tm').max=plan.total
 write('duration',fmt(plan.total)+' s')
 $('ticks').replaceChildren()
 for(const v of [plan.impact,plan.first,plan.last]){
  const tick=document.createElement('i')
  tick.style.left=(100*v/plan.total)+'%'
  if(v===plan.impact)tick.className='contact'
  $('ticks').append(tick)
 }
 for(const [,key,group] of fields){
  const name=Object.keys(group).find(k=>JSON.stringify(group[k])===JSON.stringify(r[key]))
  $(key).value=name||''
 }
 const {gust,carry}=r.release
 $('wind').value=gust;$('carry').value=carry
 write('speed',fmt(gust)+' m/s');write('percent',Math.round(carry*100)+'%')
 const tally={water:0,stone:0,metal:0}
 for(const n of plan.nodes)tally[n.landing.material]++
 const reuse=plan.reuseFlight?'Retained all trajectories':plan.reuseSource?'Recomputed flights':'Rebuilt paths and flights'
 write('stats',tally.water+' water · '+tally.stone+' stone · '+tally.metal+' metal\n'+reuse)
 $('sample').max=plan.nodes.length-1
 if(restartAtPose||plan.nodes.length!==prior?.nodes.length){
  const candidate=plan.nodes.filter(n=>n.landing.position[1]<0).sort((a,b)=>a.landing.position[1]-b.landing.position[1])[0]
  $('sample').value=candidate?.id??plan.nodes.length-1
 }
 showProbe()
 ;[...$('choices').children].forEach((b,i)=>b.classList.toggle('sel',i===selected))
}
function loadRecipe(r,i=-1){
 const plan=compileMotion(r,active)
 selected=i;original=structuredClone(r)
 update(plan,true)
}
function pick(i){loadRecipe(entries[i],i)}
function edit(change){
 const r=structuredClone(active.r);change(r)
 r.title=original.title.slice(0,56)+' · Remix'
 selected=-1;update(compileMotion(r,active))
}
for(const [i,r] of entries.entries()){
 const b=document.createElement('button');b.textContent=r.title
 b.onclick=()=>{pick(i);restart()}
 $('choices').append(b)
}
for(const [label,key,group] of fields){
 const l=document.createElement('label'),s=document.createElement('select')
 l.append(label,s);s.id=key
 s.add(new Option('Custom',''));s.options[0].disabled=true
 for(const name of Object.keys(group))s.add(new Option(name,name))
 s.onchange=()=>edit(r=>{r[key]=group[s.value]})
 $('selectors').append(l)
}
$('wind').oninput=e=>edit(r=>r.release.gust=+e.target.value)
$('carry').oninput=e=>edit(r=>r.release.carry=+e.target.value)
$('sample').oninput=e=>{trace=+e.target.value;showProbe()}
click('inspect',()=>{trace=trace<0?+$('sample').value:-1;showProbe()})
for(const [key,part] of [['takeoff','release'],['arrive','contact']]){
 click(key,()=>{trace=+$('sample').value;showProbe();seek(active.nodes[trace][part])})
}
click('save',()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(active.r,null,2)],{type:'application/json'}))
 link.download=(active.r.title.replace(/[^A-Za-z0-9_-]+/g,'-')||'Recipe')+'.json'
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
})
click('open',()=>$('file').click())
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 try{
  if(f.size>500000)throw Error('Recipe exceeds 500 KB')
  loadRecipe(JSON.parse(await f.text()))
  write('footnote','Opened '+f.name)
 }catch(err){write('footnote','Could not open recipe. '+err.message)}
 e.target.value=''
}
let experiment=null
function useCarry(carry){
 const r=structuredClone(entries[2]);r.release.carry=carry
 const time=t,run=playing
 trace=280
 update(compileMotion(r,active))
 $('sample').value=trace=280;showProbe()
 seek(time);if(run)play()
 const n=active.nodes[280],totals={stone:0,metal:0,water:0}
 for(const a of active.nodes)totals[a.landing.material]++
 write('effectCount',totals.water+' hit water')
 write('remaining',totals.stone+' hit stone · '+totals.metal+' hit metal')
 write('signal','Release   '+n.release.toFixed(3)+' s\nContact   '+n.contact.toFixed(3)+' s · '+n.landing.material+'\nXYZ   '+n.landing.position.map(fmt).join('  ')+' m')
 $('none').classList.toggle('sel',!carry);$('full').classList.toggle('sel',!!carry)
}
function study(on){
 if(!!experiment===on)return
 $('builder').hidden=on;$('lab').hidden=!on
 $('study').classList.toggle('sel',on)
 document.body.classList.toggle('studying',on)
 if(on){
  experiment={active,original,t,selected,trace,view,yaw,elev,zoom,rate:$('rate').value,sample:$('sample').value,open:!$('panel').hidden}
  panel(true);$('panel').scrollTop=0
  camera(0);$('viewpoint').selectedIndex=0;elev=.335;yaw=.032;zoom=.94
  $('rate').value='.5';selected=-1
  useCarry(0);seek(4.17)
 }else{
  const prev=experiment;experiment=null
  ;({selected,original,view,yaw,elev,zoom,trace}=prev)
  $('viewpoint').selectedIndex=view;$('rate').value=prev.rate
  update(prev.active);$('sample').value=prev.sample;trace=prev.trace;showProbe()
  seek(prev.t);panel(prev.open)
 }
}
click('study',()=>study(!experiment));click('return',()=>study(false))
click('none',()=>useCarry(0));click('full',()=>useCarry(1))
click('slow',()=>{$('rate').value='.5';seek(active.hero);play()})
click('freeze',()=>seek(4.17));click('before',()=>seek(active.hero));click('after',()=>seek(3.66))
function panel(on){
 if(experiment&&!on)study(false)
 $('panel').hidden=!on;document.body.classList.toggle('editing',on)
 if(on)seek(t)
 write('edit',on&&!experiment?'Close':'Compose')
}
function hud(on){panel(false);$('hud').hidden=!on;$('show').hidden=on}
click('edit',()=>{if(experiment){study(false);panel(true)}else panel($('panel').hidden)});click('close',()=>panel(false))
click('hide',()=>hud(false));click('show',()=>hud(true))
click('mono',()=>{mono=!mono;$('mono').classList.toggle('sel',mono);dirty=true})
click('spill',()=>{mode=mode===2?0:2;$('spill').classList.toggle('sel',mode===2);write('spill',mode===2?'Show source':'Hide source');dirty=true})
click('reset',()=>loadRecipe(original,entries.findIndex(r=>JSON.stringify(r)===JSON.stringify(original))))
click('go',toggle);click('restart',restart);click('preview',restart)
for(const k of ['hold','pose'])click(k,()=>seek(active.hero))
click('break',()=>seek(active.impact));click('land',()=>seek(active.first+.075))
$('tm').oninput=e=>seek(+e.target.value)
$('viewpoint').onchange=e=>{camera(e.target.selectedIndex);dirty=true}
const viewportCanvas=$('c')
let drag=null
viewportCanvas.onpointerdown=e=>{viewportCanvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,elev]}
viewportCanvas.onpointermove=e=>{
 if(!drag)return
 yaw=drag[2]+(e.clientX-drag[0])*.006;elev=clamp(drag[3]+(e.clientY-drag[1])*.005,-.15,1.32);dirty=true
}
viewportCanvas.onlostpointercapture=()=>drag=null
viewportCanvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*exp(-e.deltaY*.001),.45,3.3);dirty=true}
viewportCanvas.ondblclick=()=>{camera(0);$('viewpoint').selectedIndex=0;dirty=true}
window.onkeydown=e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||e.target.matches('select,input'))return
 const k=e.key.toLowerCase()
 if(k===' '){e.preventDefault();toggle()}
 if(k==='h')hud($('hud').hidden)
 if(k==="escape"){hud(true);trace=-1;showProbe()}
 if(k==='.'||k===',')seek(t+(k==='.'?1:-1)/60)
 if(k==='i')seek(active.hero)
 if(/^[1-5]$/.test(k)){study(false);pick(+k-1);restart()}
}
window.onresize=()=>{resize();dirty=true}
function tick(now){
 if(playing){
  t+=clamp((now-clock)/1000,0,.12)*+$('rate').value;clock=now;dirty=true
  if(t>=active.total)seek(active.total)
 }
 if(dirty){
  draw();dirty=false
  $('tm').value=t
  write('stamp',fmt(t)+' s');write('go',playing?'Pause':'Play')
  const c=metric.counts
  write('readout',c.forming+' held · '+c.flight+' flying · '+c.response+' fading')
 }
 requestAnimationFrame(tick)
}
pick(0);hud(true);tick(performance.now());$('msg').hidden=true
