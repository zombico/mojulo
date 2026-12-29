// Optional renderer from the C handoff. Accept the exact reviewed distribution
// only. No scripts are loaded from a save, a take or an imported player.
import {hash} from 'node:crypto'
import {activeCues,findTake,performancePlayer,order2D} from './performance.mjs'

const renderer='2e25cb7f6d824c1d6fc58f6a4f4963e1af7ee26ce719d15584807cc5948d6a8a'
export function screeningHTML(checkpoint,id,source){
  if(hash('sha256',source)!==renderer)throw Error('Expected the original CLOSE 05 The-Right-to-Inhabit.html renderer')
  const ids=id.split(',')
  if(new Set(ids).size!==ids.length)throw Error('Duplicate take in screening')
  const takes=ids.map(name=>findTake(checkpoint.character,name))
  const total=takes.reduce((n,t)=>n+t.clips.reduce((sum,c)=>sum+c.frames,0),0)
  if(total>18000)throw Error('Export fewer takes per screening')
  const reels=takes.map(take=>{
    const sample=performancePlayer(take),order=order2D(take)
    const frames=Array.from({length:order.order.events[0].frames},(_,i)=>{
      const {view,clip,t,sourceFrame,pose}=sample(i,false)
      return {view,clip,t,sourceFrame,pose}
    })
    return {id:take.id,frames,order}
  })
  const data=JSON.stringify({checkpoint,reels}).replaceAll('<','\\u003c')
  const header=source.slice(0,source.indexOf('<section id=pass04>'))
    .replace('The Right to Inhabit · Neri','One Character, Many Performances')
  const stage=source.slice(source.indexOf('<div hidden><main>'),source.indexOf(';(()=>{\n const $=k=>document.getElementById(k+\'05\')'))
    .replace(/const receipts05=.*\n/,'')
    .replace('const {body,h}=performance08(cfg)','const {body,h}=performance08(cfg); if(activePose){h.head=activePose.head.slice();h.gaze=activePose.gaze.slice();h.state={...activePose.face}}')
  if(!stage.includes('if(activePose)')||stage.includes('receipts05'))throw Error('Missing renderer interface')
  const credits=source.slice(source.lastIndexOf('</script><!--'))
  const html=header+panel+'<script type="application/json" id="payload">'+data+'</script>'+
    stage+'\nlet activePose\n;('+screen.toString()+')('+activeCues.toString()+')\n'+credits
  if(Buffer.byteLength(html)>16*1024*1024)throw Error('Screening exceeds the portable size limit')
  return html
}

const panel=`
<style>
#pass04{max-width:1360px;padding-top:22px}
#pass04 .layout{grid-template-columns:minmax(0,1fr) 326px;margin-block:16px}
#pass04 #scene04{height:min(66vh,760px);min-height:480px}
#pass04 .log button{padding:12px 10px;grid-template-columns:24px 1fr auto}
#pass04 .log{gap:6px}
#pass04 .transport{display:grid;grid-template-columns:auto auto 1fr auto;gap:12px;align-items:center}
#pass04 .transport input{width:100%;min-width:0;margin:0;accent-color:#f0c78b}
#pass04 .transport output{font:14px monospace;white-space:nowrap}
#pass04 .hint{font-size:13px;gap:8px;margin-top:12px}
#pass04 .data{overflow-wrap:anywhere}
#pass04 #screenTake{max-width:78%;color:#f0c78b;background:#20282b;font:inherit;border:1px solid #ffffff30;padding:5px 10px;border-radius:5px}
#pass04 #screenName{font-size:38px;overflow-wrap:anywhere}
#pass04 #screenCue{min-height:22px}
#pass04 button:focus-visible{outline:2px solid #f0c78b}
@media(max-width:800px){#pass04 #scene04{height:48vh;min-height:290px}#pass04 .transport{grid-template-columns:auto auto 1fr}#pass04 .transport input{grid-row:1;grid-column:1/-1}#pass04 .transport output{text-align:right}#pass04 aside{padding:16px}#pass04 .log{grid-template-columns:1fr 1fr}#pass04 .log button{grid-template-columns:auto 1fr}#pass04 .log b{display:none}}
</style>
<section id=pass04>
<header><div><small>MOJULO　 /　 1228E　 ·　 E03B</small><h1>One Character, Many Performances</h1></div>
<nav><button id=saveWorld>Save world</button><button id=saveOrder>2D order</button></nav></header>
<div class=layout><div id=scene04><canvas id=mountains04></canvas><canvas id=figure04 aria-label="Performance viewer"></canvas>
<div class=plaque><small id=screenShot></small><br><strong id=screenClip>Preparing the rig…</strong></div>
<div class=stageLabel id=screenView>WebGL 2</div></div>
<aside><label><small>Take　</small><select id=screenTake></select></label><h2 id=screenName></h2><div id=screenInfo class=data></div>
<div class=line></div><small>Performance</small><div class=log id=clipList></div>
<div class=line></div><small>Camera</small><nav class=tools><button id=asCut>As cut</button><button id=frontView>Front</button><button id=sideView>Profile</button></nav>
<div class=data id=screenCue></div><div id=soundFiles hidden><label>Local audio <input type=file accept="audio/*" multiple id=audioInput></label></div></aside></div>
<div class=transport><button id=screenPlay class=go>Play</button><nav><button id=prevFrame aria-label="Previous frame">−1</button><button id=nextFrame aria-label="Next frame">+1</button></nav>
<input id=scrub aria-label="Screen frame" type=range min=0 step=1><output id=screenTime></output></div>
<div class="row hint"><span>Drag to orbit. The camera and finish can change while the performance holds.</span>
<nav><button id=finishSwitch>Change finish</button><button id=sizeSwitch>Change framing</button></nav></div></section>
<script>window.addEventListener('error',e=>document.getElementById('screenClip').textContent=e.message||'WebGL 2 required')</script>
`

// This controller is embedded as code once. Take names and cue references
// reach only textContent, download filenames or exact local file lookups.
function screen(activeCues){
  const el=id=>document.getElementById(id)
  const {checkpoint,reels}=JSON.parse(el('payload').textContent)
  const menu=el('screenTake')
  for(const reel of reels)menu.add(new Option(reel.id,reel.id))
  let take,actor,id,frames,order,last,poster
  const names={brace:'Guard',reach:'Signal',pair15:'Crossing',wait03:'At rest',first:'First step',spiral:'Turn',squat:'Lower'}
  const card=el('figure04'),slider=el('scrub')
  let i,angle,clay,wide,running=false,origin,request,hq
  const choices=[],sounds=new Map()
  el('audioInput').onchange=e=>{
    pause()
    for(const file of e.target.files){
      if(!take.cues.some(c=>c.ref===file.name))continue
      const old=sounds.get(file.name)
      if(old)URL.revokeObjectURL(old.src)
      sounds.set(file.name,new Audio(URL.createObjectURL(file)))
    }
  }
  function syncAudio(cues){
    for(const [ref,a] of sounds){
      const cue=cues.find(c=>c.ref===ref)
      if(!running||!cue){a.pause();continue}
      const time=cue.offset/take.fps
      if(time>=a.duration){a.pause();continue}
      if(a.ended||Math.abs(a.currentTime-time)>.12)a.currentTime=time
      if(a.paused)a.play().catch(()=>{})
    }
  }
  function paint(fast=false){
    const f=frames[i],yaw=angle??f.view.yaw,maquette=clay??(f.view.register==='world'),full=wide??(f.view.camera==='wide')
    activePose=f.pose
    const pose=solveFrame(actor,{clip:f.clip,t:f.t,yaw,fast,gear:true,shaped:true,beacon:false,zoom:full?7:5})
    paint04(card,pose,full,maquette,yaw,fast)
    el('screenShot').textContent='SHOT '+String(f.view.index+1).padStart(2,'0')+'  /  '+(full?'Wide':'Portrait')
    el('screenClip').textContent=names[f.clip]
    el('screenView').textContent=(maquette?'Maquette':'Cel')+'  /  '+Math.round(yaw)+'°  /  Pose '+f.sourceFrame
    const cues=activeCues(take.cues,i)
    el('screenCue').textContent=cues.map(c=>c.kind+' · '+c.ref).join(' · ')||'Clip time  '+f.t.toFixed(2)+' s'
    el('screenTime').textContent=String(i).padStart(3,'0')+' / '+last+'  ·  '+(i/take.fps).toFixed(2)+' s'
    slider.value=i
    choices.forEach(({button,start,end})=>button.setAttribute('aria-pressed',i>=start&&i<end))
    for(const [key,x] of [['asCut',undefined],['frontView',0],['sideView',90]])el(key).setAttribute('aria-pressed',angle===x)
    syncAudio(cues)
  }
  function pause(){
    running=false
    clearTimeout(hq)
    cancelAnimationFrame(request)
    for(const a of sounds.values())a.pause()
    el('screenPlay').textContent='Play'
  }
  function seek(n,fast=false){
    pause()
    poster=false
    i=Math.min(last,Math.max(0,n))
    paint(fast)
    if(fast)hq=setTimeout(()=>paint(),180)
  }
  function tick(){
    const next=Math.min(last,Math.floor((performance.now()-origin)*take.fps/1000))
    if(next>=last)return seek(last)
    if(next!==i){i=next;paint(true)}
    request=requestAnimationFrame(tick)
  }
  el('screenPlay').onclick=()=>{
    if(running)return seek(i)
    clearTimeout(hq)
    if(poster||i===last){i=0;poster=false;paint(true)}
    running=true
    el('screenPlay').textContent='Pause'
    origin=performance.now()-i*1000/take.fps
    syncAudio(activeCues(take.cues,i))
    request=requestAnimationFrame(tick)
  }
  function loadTake(reel){
    pause()
    for(const a of sounds.values())URL.revokeObjectURL(a.src)
    sounds.clear()
    el('audioInput').value=''
    id=reel.id
    menu.value=id
    frames=reel.frames
    order=reel.order
    take=checkpoint.character.takes.find(t=>t.id===id)
    actor=take.record
    last=frames.length-1
    slider.max=last
    angle=wide=clay=undefined
    i=Math.floor(take.clips[0].frames*.48)
    poster=true
    el('screenName').textContent=actor.name
    el('screenInfo').textContent=checkpoint.character.role+' · revision '+actor.revision+' · '+take.fps+' fps'
    el('soundFiles').hidden=!take.cues.length
    el('clipList').replaceChildren()
    choices.length=0
    let start=0
    for(const [k,c] of take.clips.entries()){
      const button=document.createElement('button'),end=start+c.frames,mid=start+Math.floor(c.frames*.48)
      for(const [tag,text] of [['em',String(k+1).padStart(2,'0')],['span',names[c.clip]],['b',start+' – '+(end-1)]]){
        const node=document.createElement(tag)
        node.textContent=text
        button.append(node)
      }
      button.onclick=()=>seek(mid)
      el('clipList').append(button)
      choices.push({button,start,end})
      start=end
    }
    paint()
  }
  menu.onchange=()=>loadTake(reels[menu.selectedIndex])
  slider.oninput=()=>seek(Number(slider.value),true)
  el('prevFrame').onclick=()=>seek(i-1)
  el('nextFrame').onclick=()=>seek(i+1)
  el('asCut').onclick=()=>{angle=wide=clay=undefined;seek(i)}
  el('frontView').onclick=()=>{angle=0;seek(i)}
  el('sideView').onclick=()=>{angle=90;seek(i)}
  el('finishSwitch').onclick=()=>{clay=!(clay??(frames[i].view.register==='world'));seek(i)}
  el('sizeSwitch').onclick=()=>{wide=!(wide??(frames[i].view.camera==='wide'));seek(i)}
  let down,first
  card.onpointerdown=e=>{card.setPointerCapture(e.pointerId);down=e.clientX;first=angle??frames[i].view.yaw}
  card.onpointermove=e=>{if(card.hasPointerCapture(e.pointerId)){angle=(first+e.clientX-down+1980)%360-180;seek(i,true)}}
  function save(data,suffix){
    const a=document.createElement('a')
    a.download=id+suffix+'.json'
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),2000)
  }
  el('saveWorld').onclick=()=>save(checkpoint,'-world')
  el('saveOrder').onclick=()=>save(order,'-2d')
  window.addEventListener('resize',()=>seek(i,true))
  landscape04(el('mountains04'),checkpoint.at==='Fort')
  loadTake(reels[0])
}
