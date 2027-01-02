const el=id=>document.getElementById(id),coastView=coast(el('view')),game=desk(f,buildBus(),buildGameStoreKernel(),questView)
let which,s,watch=false,pause=false,wide=false,keys={},use=false,dirty=true,started=false,last=0,acc=0
let trial=false,priorPause=false
const castText={
 hero:['Artesia','Chief of the royal guard','Home from exile, with a sword and a familiar blue light to follow.'],
 folk:['Carys','Lagoona harbour','She knows the lamps on this shore. None of them burn that shade of blue.'],
 ramba:['Ramba','Casval’s fairy','An old soldier held in a lantern. He still calls Artesia his commander.'],
 captain:['The captain','The drowned ruins','The lantern hangs from his left hand. His escorts can outlast him.'],
 escort:['Goblin escort','The shore road','Two members of the band stand between Artesia and the return of her ward.']
}
function inspect(id){
 if(!inspectCast&&id){priorPause=pause;pause=true;keys={}}
 if(inspectCast&&!id)pause=priorPause
 inspectCast=id;angle=-.32
 el('actors').hidden=!id;el('stage').classList.toggle('showcast',!!id)
 el('cast').textContent=id?'Close cast':'Cast'
 if(id){
  const [name,role,text]=castText[id]
  el('person').textContent=name;el('role').textContent=role;el('characterText').textContent=text
  for(const b of document.querySelectorAll('[data-person]'))b.classList.toggle('live',b.dataset.person===id)
 }
 dirty=true
}
el('cast').onclick=()=>inspect(inspectCast?'':'hero')
el('exit').onclick=()=>inspect('')
for(const b of document.querySelectorAll('[data-person]'))b.onclick=()=>inspect(b.dataset.person)
el('left').onclick=()=>{angle-=Math.PI/4;dirty=true}
el('right').onclick=()=>{angle+=Math.PI/4;dirty=true}
el('distance').onclick=()=>{if(inspectCast)inspect('');detail=!detail;el('distance').textContent=detail?'Pull back':'Move closer';started=true;dirty=true}
el('view').onpointerdown=e=>{if(inspectCast)el('view').setPointerCapture(e.pointerId)}
el('view').onpointermove=e=>{if(inspectCast&&el('view').hasPointerCapture(e.pointerId)){angle+=e.movementX*.015;dirty=true}}
el('costume').onchange=async()=>{
 const key=el('costume').value
 el('costume').disabled=true
 try{for(const id of outfitsFor[key])await materialize(id);uniform=key;dirty=true}
 finally{el('costume').disabled=false;el('costume').blur()}
}
const pretty=id=>id[0].toUpperCase()+id.slice(1)
const living=()=>s.foes.filter(e=>e.hp>0)
const label=id=>id==='C'?'Captain':id[0]==='G'?'Sentry':'Escort '+id
function paint(){
 const h=s.hero,v=s.story.see(),r=s.route,talking=s.lines.length>0,over=s.done||s.lost
 coastView.draw(s,wide,!started&&!trial&&!wide)
 const set=(id,html)=>{if(el(id)._content!==html){el(id).innerHTML=html;el(id)._content=html}}
 set('hp','♥'.repeat(Math.ceil(h.hp/4))+'♡'.repeat(5-Math.ceil(h.hp/4))+' <span style="font:12px system-ui;color:#fff">'+h.hp+'/20</span>')
 set('ward',v.ward?'✧ Ward ready':'Ward sealed')
 set('sword','Sword '+h.power)
 const remaining=living().filter(e=>e.id.length===1).length
 set('goal','<small>'+[!s.met&&!v.ward?'Harbour village':v.ward?'Rescue complete':'Free Ramba'][0]+'</small>'+(s.done?'Home in Lagoona':v.speaking?'Hear Ramba out':v.ward?'Return to Carys':!s.met?'Find Carys at the quay':s.rule==='early'?'Defeat the captain':'Defeat the band · '+(3-remaining)+' / 3'))
 const tags=[]
 function tag(p,y,title,life){
  let [x,z,visible]=coastView.xy(p,y)
  if(life&&dist(h.p,p)<2.4&&Math.abs(x-50)<6)x+=10
  if(visible&&x>0&&x<100&&z>0&&z<100)tags.push('<span class="tag" style="left:'+x+'%;top:'+z+'%">'+title+(life?'<i style="width:'+Math.ceil(life*100)+'%"></i>':'')+'</span>')
 }
 if(!talking&&!wide&&started){
  if(dist(h.p,r.carys)<18)tag(r.carys,1.98,'◆ Carys')
  for(const e of living())if(dist(h.p,e.p)<11)tag(e.p,e.id==='C'?1.97:1.47,label(e.id),e.hp/e.max)
  for(const t of r.tokens)if(!s.tokens.includes(t.id)&&dist(h.p,t.at)<9)tag(t.at,1.65,'◇ '+t.name)
 }
 set('labels',tags.join(''))
 const dot=(p,r,c)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" fill="'+c+'"/>'
 set('chart',s.bridges.map(b=>'<path stroke="#818d80" stroke-width="'+(b.width*.55)+'" d="M'+b.a.join(' ')+' L'+b.c.join(' ')+'"/>').join('')+
 r.islands.map(i=>dot(i.at,i.r,'#57716a')).join('')+dot(r.carys,1.24,'#ffdb71')+living().map(e=>dot(e.p,e.id==='C'?1.41:.98,'#ff7959')).join('')+r.tokens.filter(t=>!s.tokens.includes(t.id)).map(t=>dot(t.at,.94,'white')).join('')+dot(h.p,1.53,'#123451')+dot(h.p,1.09,'#62eaff'))
 set('place',r.islands.find(i=>dist(i.at,h.p)<i.r)?.name||'Crossing')
 const prompt=s.prompt()
 el('prompt').hidden=!prompt||talking||over||watch||pause
 if(prompt)set('prompt','E　'+prompt.name)
 el('notice').hidden=!trial&&!pause&&(s.frame>=s.until||talking||over)
 set('notice',trial?'Sentry incoming · Hold K or roll':pause?'Paused · P to resume':s.alert)
 el('dialog').hidden=!talking&&!over
 el('touch').hidden=talking||over||watch||pause
 if(talking||over){
  set('who',over?(s.done?'Lagoona · Homecoming':'The coast road'):s.who)
  set('line',s.done?'Ramba is free. Carys has seen the last of the blue lantern.':s.lost?'Artesia fell before she could make it home.':s.lines[0])
  set('hint',over?Math.round(s.meters)+' m　·　'+s.damage+' damage　·　'+(s.blocks+s.parries)+' guarded':watch?'Watching · E to take over':'')
  set('next',over?'Restart':s.lines.length>1?'Continue　E':'Finish　E')
 }
 el('author').hidden=trial||started||over||talking
 set('author','<small>'+pretty(which)+'　 /　 '+r.sun+'</small><h2>'+r.name+'</h2><p>'+r.thesis+'</p>')
 set('readout',(watch?'Watching':'Manual')+'　·　'+Math.round(s.meters)+' m　·　'+s.blows+' cuts　·　'+(s.blocks+s.parries)+' guarded')
 set('pause',pause?'Resume':'Pause');set('wide',wide?'Follow':'Overview');set('watch',watch?'↻ Replay':'▶ Watch route')
 dirty=false
}
function reset(name=which,run=false){
 if(inspectCast)inspect('')
 const rebuild=name!==which
 trial=false;which=name;s=expedition(routes[name],game,f,el('rule').value);report();keys={};use=false;started=run;watch=run;pause=false;wide=false;last=0;acc=0
 el('test').hidden=!s.foes.some(e=>e.id==='G1')
 for(const b of el('routes').children)b.classList.toggle('live',b.dataset.id===name)
 if(rebuild)coastView.make(s)
 paint()
}
function take(){if(inspectCast)inspect('');trial=false;watch=false;pause=false;started=true;dirty=true}
function next(){if(s.done||s.lost)reset();else{take();use=true}}
function press(k){
 if(inspectCast){if(k==='escape'||k==='p')inspect('');return}
 if(k==='p'){if(trial){take();return}pause=!pause;dirty=true;keys={};return}
 if(k==='e'){next();return}
 if('wasdjk '.includes(k)){take();keys[k]=true}
}
for(const name of Object.keys(routes)){
 const b=document.createElement('button');b.dataset.id=name;b.textContent=pretty(name);b.title=routes[name].name;b.onclick=()=>reset(name);el('routes').append(b)
}
function report(){el('report').innerHTML='<table><tr><th>Designer</th><th>Path</th><th>Distance</th><th>Defeat order</th><th>Damage</th><th>Ward</th><th>Guarded</th></tr>'+results.filter(r=>r.rule===el('rule').value).map(r=>'<tr><td>'+pretty(r.name)+'</td><td>'+(r.key==='walk'?'West':'Stone')+'</td><td>'+r.meters+' m</td><td>'+r.events.filter(e=>e[1].startsWith('down')).map(e=>e[1].slice(5)).join(' → ')+'</td><td>'+r.damage+'</td><td>'+r.alive+'</td><td>'+r.events.filter(e=>['block','parry'].includes(e[1])).length+'</td></tr>').join('')+'</table>'}
let resumeBook=false
el('book').onclick=()=>{
 resumeBook=!pause;pause=true;keys={}
 const v=s.story.see()
 el('lamp').style.display=v.speaking||v.companion?'none':''
 el('fairy').style.display=v.speaking||v.companion?'':'none'
 el('fairy').setAttribute('transform',v.companion?'translate(581 365)':'translate(1146 523)')
 el('entry').textContent=pretty(which)+' · '+(v.quest?'Ramba freed':v.speaking?'A familiar voice':'Find Ramba')
 el('memory').textContent=v.speaking?s.lines[0]:s.done?'Carys — “'+s.story.talk().text+'”':v.ward?'The ward is mine again. I should tell Carys what became of that blue light.':s.met?'Carys — “'+s.story.talk().text+'”':'A blue light burns in the drowned ruins. Ask Carys at the harbour about the lantern.'
 el('equipment').textContent='Sword '+s.hero.power+'  ·  '+(v.ward?'Ward restored':'Ward sealed')+'  ·  '+s.hero.hp+' / 20 HP'
 el('journal').showModal()
}
el('close').onclick=()=>el('journal').close()
el('journal').onclose=()=>{pause=!resumeBook;dirty=true}
el('test').onclick=()=>{
 reset(which,true)
 for(let n=0;n<3600&&!s.done&&!s.lost;n++){
  if(s.foes.find(e=>e.id==='G1')?.wind===18)break
  advance()
 }
 watch=false;trial=true;started=false;keys={};paint()
}
el('take').onclick=take;el('reset').onclick=()=>reset();el('watch').onclick=()=>reset(which,true);el('pause').onclick=()=>press('p')
el('next').onclick=el('prompt').onclick=next
el('wide').onclick=()=>{if(inspectCast)inspect('');wide=!wide;dirty=true}
el('rule').onchange=()=>{reset(which,watch);el('rule').blur()}
el('path').onchange=()=>{if(watch||trial)reset(which,watch);el('path').blur()}
const normalize=e=>({ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'})[e.key]||e.key.toLowerCase()
window.onkeydown=e=>{if(el('journal').open||e.target.tagName==='SELECT'||e.metaKey||e.ctrlKey||e.altKey)return
 const k=normalize(e);if(['w','a','s','d','j','k',' ','p','e','escape'].includes(k)){e.preventDefault();if(!e.repeat)press(k)}}
window.onkeyup=e=>keys[normalize(e)]=false
window.onblur=()=>{keys={};if(started&&!s.done&&!s.lost){pause=true;dirty=true}}
window.onresize=()=>dirty=true
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.key)}
 b.onlostpointercapture=()=>keys[b.dataset.key]=false
}
function advance(){
 if(trial||pause)return
 const input=watch?s.pilot(s.route[el('path').value]):{x:(+!!keys.d)-(+!!keys.a),z:(+!!keys.s)-(+!!keys.w),guard:keys.k,roll:keys[' '],attack:keys.j,use}
 use=false;s.tick(input)
 if(s.done||s.lost)watch=false
}
function loop(now){
 acc+=last?Math.min(200,now-last):0;last=now
 if(!inspectCast&&!pause&&!s.done&&!s.lost&&started){
  while(acc>=1000/60){advance();acc-=1000/60;dirty=true}
 }else acc=0
 if(dirty)paint()
 requestAnimationFrame(loop)
}
reset('reed')
el('loading').hidden=true
window.review={get costume(){return uniform},reset,paint,advance,get state(){return s},get watching(){return watch},get paused(){return pause}}
requestAnimationFrame(loop)
