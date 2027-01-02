const el=id=>document.getElementById(id),coastView=coast(el('view'))
let game=expedition(),opening=true,mode=0,keys={},useKey=false,last=0,acc=0,paused=false,tab='',now=0
el('loading').hidden=true
function draw(){coastView.draw(game,mode,now,opening)}
draw()
const saveId='artesia.ceres.ar06'
let stored='',persistent=true,heading=0,grid=null
try{stored=localStorage.getItem(saveId)||'';if(stored)expedition(stored)}catch{stored='';persistent=false}
const paintings={hero:art,atlas}
const titleOf=k=>locations[k][0]
const loc=()=>game.reef.inside?'reef':zone(game.hero.p)
const goal=()=>game.reef.inside?reefGoal(game):!game.has('ramba')?'Free Ramba in the ruins':!game.has('storm')?'Break the chains at Storm Reef':!game.all()?'Release the three outer drakes':!game.has('crown')?'Find Casval at the palace':game.flags.home?'Home  ·  The roads are open':'Follow the wings back to the waystone'
function save(){
 if(opening||screening||game.dialog)return
 stored=game.saveData()
 try{localStorage.setItem(saveId,stored);persistent=true}catch{persistent=false}
}
function resumeState(){
 el('resume').hidden=!stored
 el('begin').textContent='From the coast'
 el('saveInfo').textContent=stored?'Continue · '+(JSON.parse(stored).reef?.inside?'Storm Reef':titleOf(zone(JSON.parse(stored).p))):'From the coast begins the full journey.'
}
resumeState()
function begin(resume=false,dive=false){
 closeShow()
 if(!resume&&stored&&!confirm('Begin again and replace the saved journey?'))return
 game=dive?reefStart():expedition(resume?stored:null);keys={};useKey=false;mode=0;opening=false;paused=false;last=0;acc=0
 el('hud').hidden=false;el('book').hidden=true;el('cover').hidden=true
 if(!resume&&!dive){game.notice='North to Salt Gull Quay   ·   Northeast across the ford';game.until=305}
 save();render()
}
el('begin').onclick=()=>begin()
el('dive').onclick=()=>begin(false,true)
el('resume').onclick=()=>begin(true)
function chart(canvas,mini){
 if(game.reef.inside)return reefSurvey(canvas,mini,game)
 const g=canvas.getContext('2d'),h=game.hero
 if(!grid){
  grid=document.createElement('canvas');grid.width=640;grid.height=640
  const q=grid.getContext('2d')
  q.fillStyle='#245a71';q.fillRect(0,0,640,640)
  for(let j=0;j<320;j++)for(let i=0;i<320;i++){
   const x=i/2-80,z=j/2-85,m=field(x,z)
   if(m.rim<-2)continue
   q.fillStyle=m.rim<0?'#3b9096':m.rim<1?'#f4d696':m.d<1.34?'#f2ce8e':z<-48?'#bddadd':z<4&&x>23?'#d28855':'#65945c'
   q.fillRect(i*2,j*2,2,2)
  }
 }
 const scale=mini?5:canvas.width/160
 const xy=([x,z])=>mini?[150+(x-h.p[0])*scale,150+(z-h.p[1])*scale]:[(x+80)*scale,(z+85)*scale]
 g.fillStyle='#245a71';g.fillRect(0,0,canvas.width,canvas.height)
 g.drawImage(grid,...xy([-80,-85]),160*scale,160*scale)
 if(game.has('crown')){
  g.lineWidth=mini?12:8;g.strokeStyle='#f5b85d';g.beginPath();g.moveTo(...xy(points.cove));g.lineTo(...xy(points.city));g.stroke()
 }
 const spot=(p,r,c)=>{
  g.fillStyle=c;g.strokeStyle='#241d32';g.lineWidth=2
  g.beginPath();g.arc(...xy(p),r,0,Math.PI*2);g.fill();g.stroke()
 }
 const state=game.read()
 for(const [id,p] of Object.entries(points)){
  const [x,z]=xy(p)
  spot(p,mini?8:6,state.state(id)==='done'?'#79fff1':state.state(id)==='open'?'#ff7952':'#ffe1a0')
  if(!mini){
   g.font='bold 17px Georgia';g.textAlign='center';g.lineWidth=4;g.lineJoin='round'
   g.strokeText(titleOf(id),x,z-14);g.fillStyle='#fff3ce';g.fillText(titleOf(id),x,z-14)
  }
 }
 if(mini)for(const e of game.foes)if(e.hp>0)spot(e.p,6,'#fa7354')
 g.save();g.translate(...xy(h.p));g.rotate(-h.a)
 g.beginPath();g.moveTo(0,14);g.lineTo(-10,-10);g.lineTo(0,-6);g.lineTo(10,-10);g.closePath();g.lineWidth=3;g.strokeStyle='#42213c';g.stroke();g.fillStyle='#fff';g.fill();g.restore()
}
function book(page){
 paused=true;keys={};useKey=false;tab=page;el('book').hidden=false;el('leaf').scrollTop=0
 for(const b of document.querySelectorAll('[data-tab]'))b.classList.toggle('active',b.dataset.tab===page)
 const r=game.read(),key=loc(),entry=locations[key]
 const info='<small>'+entry[1]+'</small><h2>'+entry[0]+'</h2>'
 const report={
   cove:game.has('crown')?'The post road stands high and dry. The winged compass still points to the palace.':r.changes.cove,
   harbour:game.has('storm')?'Carys has reopened the ferry. Look for her red pennant at the quay.':r.changes.harbour,
   ruins:game.has('athlan')?'Use the fen lamp beneath the northern arch. The watch chart shows how to riposte.':game.has('ramba')?'Ramba has returned. The old arch still holds its secret.':'Rescue Ramba from the lantern. Look for the rope on the west side.',
   reef:game.has('letzo')?'Use the echo at the bronze bell on the south shore.':r.changes.reef,
   town:game.has('storm')?'Speak to Carys for the ferry west.':'Stand at the wheel and catch the surge on your ward to speed up the grounding of the chains.',
   athlan:game.has('athlan')?r.changes.athlan:'Turn the sluices with E. Begin in the east, then cross to the opposite bank.',
   letzo:game.has('letzo')?r.changes.letzo:'Strike the bells with J in order of rising pitch. Start with Low.',
   khabar:game.has('khabar')?'You have the copper vane. A skiff waits where you first came ashore.':'Hold K to catch the gust beside each vane. Start at north and move clockwise.',
   city:game.has('crown')?'Casval is free. The old post road is above water again.':r.changes.city
 }
 const chamber=reefRoom(game.hero.p),r6=game.reef
 const path=r6.inside?(halls[chamber]?.[5]||'Follow the inlay to the next room. The red lines on your chart are locked gates.'):game.flags.home?'The causeway is open and Casval is free. Explore the coast for anything you missed.':game.has('crown')?'The causeway has risen. Follow the winged stones from the palace to the beach and read the waystone again.':!game.has('ramba')?'Travel east from the beach or southeast from the quay. Defeat the captain and both escorts. Listen to the soldier in the lantern.':!game.has('storm')?'Follow the northeast road from the ruins. Turn southeast at Lagoon Town. Look for the brass arch. Descend the Salt Stair and follow its cables to the storm drake.':game.all()?'Take the central road to the Imperial City. Use the three gifts in order and cut the crystal tether.':'Take the high roads north of the harbour or Lagoon Town. The three outer drakes can be freed in any order. Guard against their pulse.'
 let html=''
 if(page==='roads'&&r6.inside){
  html='<canvas id="chart" width="680" height="680"></canvas><article><small>Storm Reef　/　'+r6.seen.toString(2).replaceAll('0','').length+' of 7 rooms</small><h2>'+(halls[chamber]?.[0]||'Crossing')+'</h2><p>'+path+'</p><hr><small>'+reefGoal(game)+'</small><p>Western mirror　'+(r6.west?'Lit':'Dark')+'<br>Eastern bell　'+(r6.east?'Sounded':'Silent')+'<br>Pearl of rain　'+(r6.pearl?'Equipped':'Missing')+'</p><hr><p>White arrow · You<br>Red bar · Locked<br>Gold disc · Active plate</p></article>'
 }else if(page==='roads'){
  html='<canvas id="chart" width="680" height="680"></canvas><article>'+info+'<p>'+(report[key]||r.changes[key])+'</p><hr><small>Next crossing</small><p>'+path+'</p><p>White arrow · You<br>Coral · Open quest<br>Turquoise · Restored</p><hr><small>Royal Amber　'+r.count+' / 4</small><p>'+(r.gifts.join('　·　')||'No equipment recovered yet.')+'</p></article>'
 }else if(page==='hero'||page==='atlas'){
  html='<img alt="'+(page==='hero'?'Artesia, commander in exile':'Ceres seen from the coast')+'" src="data:image/png;base64,'+paintings[page]+'"><article>'+(page==='hero'?'<small>Royal Guard   /   In exile</small><h2>Artesia</h2><p>The old compass is sewn through three layers of cloth. She knows what the mark means, even when the road it points to has been swallowed by the sea.</p><p>The guard’s chart shows the roads as they were. Look for the same wings on stones along the way.</p><hr><small>Back on the road</small><p>Press C to look toward the palace. Press again to inspect the uniform. Walking restores the adventure view.</p>':'<small>The island kingdom</small><h2>Ceres</h2><p>Someone wearing Prince Casval’s face ordered your exile. The real prince lies in crystal beneath the city. Olric commands four dragons through the shattered Royal Amber.</p><p>Break their restraints. The dragons carry the pieces you need to return home.</p><hr><small>The old survey</small><p>This painting predates the flood. The Roads page follows your present position.</p>')+'</article>'
 }else{
  html='<article class="full"><small>Storm Reef　 /　 AR06</small><h2>'+goal()+'</h2><p>'+path+'</p><p><b>WASD or arrows</b> move. Hold <b>J</b> for a three-cut string. <b>Space</b> rolls. Hold <b>K</b> to guard after Ramba joins. <b>E</b> speaks, examines and operates. Use <b>C</b> for views, <b>M</b> for the map and <b>P</b> for this book.</p><p>Rest near the Salt Gull or talk to Morwen in Lagoon Town. Defeat returns you to the last refuge with discoveries intact.</p><hr><small>Things remembered</small><p>'+[game.flags.carys?'Carys’s warning':'',game.flags.chest?'Honed sword':'',game.flags.gate?'Sea gate':'',game.flags.arch?'Watch chart':'',game.flags.bell?'Beacon':'',game.flags.skiff?'Royal dispatch':''].filter(Boolean).join(' · ').replace(/^$/,'The old patrol chart')+'</p><p>'+(!persistent?'Browser storage unavailable. Export before closing.':'Progress saves on this device between conversations. Export a copy to travel between browsers.')+'</p><div class="row"><button id="export">Export save</button><button id="import">Load save</button><input hidden id="file" type="file" accept=".json"><button id="title">Title screen</button></div><p id="status"></p></article>'
 }
 el('spread').innerHTML=html
 if(page==='roads')chart(el('chart'),false)
 if(page==='help'){
  el('export').disabled=opening&&!stored||!!game.dialog
  el('export').onclick=()=>{
   const url=URL.createObjectURL(new Blob([opening?stored:game.saveData()],{type:'application/json'}))
   const a=document.createElement('a');a.download='Ceres-save.json';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  el('title').onclick=()=>{save();opening=true;mode=0;game=expedition();el('cover').hidden=false;el('hud').hidden=true;resumeState();leave()}
  el('import').onclick=()=>el('file').click()
  el('file').onchange=async()=>{
   try{const x=el('file').files[0];if(x.size>8500)throw Error()
    const data=await x.text();expedition(data)
    if(stored&&!confirm('Load this journey in place of the current one?'))return
    stored=data;begin(true)
   }catch{el('status').textContent='This file could not be opened as an AR06 save.'}
  }
 }
}
function leave(){paused=false;last=0;acc=0;el('book').hidden=true;keys={};tab=''}
function cycle(){mode=(mode+1)%3;keys={}}
el('cam').onclick=cycle
el('watch').onclick=screen
el('nextRoom').onclick=()=>cue(scenes.find(n=>walkthrough.stops[n]>cursor+1)||'stair')
el('take').onclick=takeOver
el('endShow').onclick=stopShow
el('play').onclick=()=>{paused=!paused;el('play').textContent=paused?'Play':'Pause';last=0;acc=0}
window.addEventListener('pointerdown',enableSound,{once:true})
window.addEventListener('keydown',enableSound,{once:true})
el('survey').onclick=()=>book('atlas')
el('map').onclick=()=>book('roads')
el('pause').onclick=()=>book('help')
el('close').onclick=leave
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>book(b.dataset.tab)
el('next').onclick=el('hint').onclick=()=>useKey=true
function key(k){
 if(screening){
  if(k==='escape')stopShow()
  if(k==='p'||k===' ')el('play').click()
  if(k==='enter')takeOver()
  return
 }
 if(paused){if(['escape','p','m'].includes(k))leave();return}
 if(k==='m'){book('roads');return}
 if(['p','escape'].includes(k)){book('help');return}
 if(opening){if(['enter','e',' '].includes(k))begin(!!stored,!stored);return}
 if(k==='c'){cycle();return}
 if(k==='e'||k==='enter'){useKey=true;return}
 if('wasdjk '.includes(k)){mode=0;keys[k]=true}
}
const normalize=e=>({ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'})[e.key]||e.key.toLowerCase()
window.onkeydown=e=>{
 if(e.metaKey||e.altKey||e.ctrlKey)return
 const k=normalize(e);if(['w','a','s','d','j','k',' ','m','p','e','enter','escape','c'].includes(k)){e.preventDefault();if(!e.repeat)key(k)}
}
window.onkeyup=e=>keys[normalize(e)]=false
window.onblur=()=>{keys={};if(screening){if(!paused)el('play').click();return}if(!opening&&!paused){save();book('help')}}
window.addEventListener('pagehide',save)
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);key(b.dataset.key)}
 b.onlostpointercapture=()=>keys[b.dataset.key]=false
}
function hud(){
 const s=game,h=s.hero
 function set(id,text){const e=el(id);if(e._v!==text){e.innerHTML=text;e._v=text}}
 set('life','♥'.repeat(Math.ceil(h.hp/4))+'♡'.repeat(5-Math.ceil(h.hp/4)))
 set('bag',h.hp+'/20　·　'+(s.has('ramba')?'Ward':'Sealed')+'　·　'+s.read().count+'/4')
 set('place',titleOf(loc()));set('goal',goal())
 const dia=s.dialog
 el('speech').hidden=!dia;el('touch').hidden=!!dia;el('keys').hidden=!!dia
 if(dia){set('who',dia.who);el('words').textContent=dia.lines[0]}
 const q=s.prompt()
 el('hint').hidden=!q||!!dia
 if(q)set('hint',(['hold','cut'].includes(q[0])?'':'E　')+q[1])
 el('notice').hidden=!!mode||!!dia||s.t>=s.until;set('notice',s.notice)
 const marks=[]
 const label=(p,y,msg,cl='')=>{
  const [x,z,ok]=coastView.xy(p,y,s.reef.inside)
  if(ok)marks.push('<span class="label '+cl+'" style="left:'+x+'%;top:'+z+'%">'+msg+'</span>')
 }
 if(s.reef.inside){
  reefHud(s,set,label,mode)
  set('labels',dia||mode?'':marks.join(''));chart(el('mini'),true);return
 }
 if(distance(h.p,[51,36])<11&&distance(h.p,[51,36])>=3)label([51,36],3.7,'Salt Stair')
 if(s.has('storm')&&distance(h.p,[-38,28])<9&&distance(h.p,[-38,28])>2.65)label([-38,28],2.1,'Ferry')
 const a=s.arena()
 el('boss').hidden=!a||!!dia
 if(a){
  const d=shrines[a],n=s.stage(a),lit=d.key.slice(0,n)
  const note=a==='storm'?s.has('ramba')?'Hold K by the glowing post':'Find Ramba first':a==='athlan'?'E · Sunrise, sunset, then north':a==='letzo'?'J · Ring from low to high':a==='khabar'?'K · North, then clockwise':'Lamp → Echo → Vane'
  set('boss','<small>'+d.title+'　·　'+n+' / 3</small>'+(n===3?'J  ·  Cut the central tether':note+'<i style="width:'+Math.floor((s.phase||0)*100)+'%"></i>'))
  if(n<3)anchors(a).forEach((p,i)=>label(p,1.99,lit.includes(i)?'✓':d.marks[i],lit.includes(i)?'ok':(a==='storm'||a==='crown')&&d.key[n]===i?'hot':''))
 }
 for(const e of s.foes)if(e.hp>0&&distance(e.p,h.p)<10)label(e.p,e.id==='C'?1.97:1.44,(e.id==='C'?'Captain':e.id==='G'?'Sentry':'Escort')+'<i style="width:'+Math.ceil(e.hp/e.max*100)+'%"></i>',e.wind?'hot':'')
 for(const [id,x,z] of assets){
  const p=id==='Carys'&&s.has('storm')?[31,19]:[x,z]
  if(distance(p,h.p)<8&&distance(p,h.p)>2.6&&['Carys','town','stone','inn','gate','chest','bell','rope'].includes(id)&&!(id==='rope'&&(s.flags.rope||s.has('ramba')))&&!(id==='chest'&&s.flags.chest))label(p,id==='Carys'||id==='town'?2:1.65,({stone:'Waystone',town:'Morwen',inn:'Salt Gull',gate:'Sea gate',chest:'Chest',bell:'Sea bell',rope:'Rope'})[id]||id)
 }
 set('labels',dia||mode?'':marks.join(''))
 chart(el('mini'),true)
}
function render(){
 draw();if(!opening)hud()
 if(screening){
  el('progress').textContent=cursor===walkthrough.record.length?'Back ashore':'Replay'
  el('play').textContent=paused?'Play':'Pause'
 }
}
function tick(i){
 const prev=game.hist.length,was=!!game.dialog
 const r=game.reef,oldBell=r.east,oldLock=r.live+r.west+r.warden,oldStep=r.steps,oldGlow=game.hero.glow
 game.tick(i)
 if(r.inside){
  if(r.east!==oldBell)effect('bell')
  else if(game.strike?.t===game.t&&!game.dialog)effect('strike')
  else if(oldLock!==r.live+r.west+r.warden||oldStep!==r.steps)effect('gate')
  else if(i.use&&!game.dialog)effect('glass')
  else if(game.hero.glow>0&&!oldGlow||game.fx.some(v=>v.t===game.t))effect('metal')
  else if(game.hero.cd===22)effect('blade')
 }
 if(game.t%180===1||was&&!game.dialog||prev!==game.hist.length||i.use)save()
}
function loop(ts){
 now=ts
 if(!paused){
  acc+=last?Math.max(0,Math.min(180,ts-last)):0
  if(!opening){
   while(acc>=1000/60){
    if(screening)screenStep();else tick({x:(+!!keys.d)-(+!!keys.a),z:(+!!keys.s)-(+!!keys.w),roll:keys[' '],attack:keys.j,guard:keys.k,use:useKey})
    useKey=false;acc-=1000/60
   }
  }else acc=0
  render()
 }
 last=ts;requestAnimationFrame(loop)
}
window.review={get game(){return game},paint:render,tick,begin,book,leave,cycle,save,get replay(){return screening},get cursor(){return cursor},screenStep}
requestAnimationFrame(loop)
