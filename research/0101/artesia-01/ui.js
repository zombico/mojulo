const $=id=>document.getElementById(id),K=buildGameStoreKernel(),game=desk(f,buildBus(),K,questView)
let tab=0,ruinsKeys='',caveKeys='',contact=null,notice=''
function reset(){
 tab=0;ruinsKeys='';caveKeys='';contact=null;notice='';paint()
}
function choose(n){tab=n;contact=null;notice='';paint()}
$('change').onchange=()=>{tab=0;contact=null;notice='Replayed the same inputs with the selected cue.';paint()}
$('reset').onclick=reset
Array.from($('tabs').children).forEach((b,i)=>b.onclick=()=>choose(i))
function option(id,label,value,fn,disabled=false){
 const b=document.createElement('button')
 b.id=id;b.textContent=label
 const span=document.createElement('span');span.textContent=value;b.append(span)
 b.disabled=disabled;b.onclick=fn;$('options').append(b)
 return b
}
function paint(){
 const branch=$('change').value
 const s=game.ruins(branch)
 for(const key of ruinsKeys)s.step(key)
 const v=s.see(),c=game.cave(s.reopen())
 for(const key of caveKeys)c.step(key)
 const a=c.see(),done=a.dead||a.shard
 Array.from($('tabs').children).forEach((b,i)=>{b.classList.toggle('on',tab===i);b.setAttribute('aria-pressed',i===tab)})
 $('lamp').style.display=v.speaking||v.companion?'none':''
 $('fairy').style.display=v.speaking||v.companion?'':'none'
 $('fairy').setAttribute('transform',v.companion?'translate(581 365)':'translate(1146 523)')
 $('lightLabel').textContent=v.companion?'Ramba · Joined':v.speaking?'Lantern broken':'Ramba · Captive'
 $('quote').textContent='“'+c.talk().text+'”'
 const labels=[['Quest',v.quest?'Complete':'Free Ramba',v.quest],['Ward',v.ward?'Available':'Sealed',v.ward],['Storm shard',a.shard?'Held':'Missing',a.shard]]
 $('marks').innerHTML=labels.map(([k,t,on])=>'<div><small>'+k+'</small><b class="'+(on?'yes':'')+'">'+t+'</b></div>').join('')
 $('history').textContent='Ruins '+(ruinsKeys||'—')+'　 Lair '+(caveKeys||'—')
 $('options').replaceChildren();$('beats').replaceChildren();$('health').replaceChildren()
 const next=$('next')
 next.disabled=false;next.hidden=false
 if(tab===0){
  $('kicker').textContent=branch==='ruins'?'01　 /　 Published rule':'01　 /　 Alternate rule'
  $('title').textContent=v.ward?'The ward returns':v.speaking?'“Commander?”':'Free Ramba'
  $('lead').textContent=v.ward?'The blue light follows Artesia. Read what Carys says now, then test the ward.':v.speaking?'The lantern has broken. Ramba speaks before the ward returns.':
   branch==='ruins'?'The captain holds Ramba in a lantern. Record the band’s defeats in any order and watch when the light moves.':'The lantern breaks as soon as the captain falls. Try him first and leave his escorts standing.'
  if(v.speaking){
   for(const b of f.scene.beats.filter(b=>b.line)){
    const p=document.createElement('div');p.textContent=b.line.say;$('beats').append(p)
   }
  }else{
   for(const [key,name,down] of [['C','Captain',v.captain],['A','Escort 1',v.first],['B','Escort 2',v.second]]){
    option(key,name,down?'Defeated':'Defeat  →',()=>{
     ruinsKeys+=key;notice='';paint()
    },down)
   }
  }
  next.textContent=v.ward?'Test the ward  →':v.speaking?'Finish the conversation  →':'Try to raise the ward'
  next.onclick=()=>{
   if(v.speaking){ruinsKeys+='E';notice='';paint()}
   else if(v.ward)choose(1)
   else{notice='No ward yet. The guard input is still locked.';paint()}
  }
 }else if(tab===1){
  $('kicker').textContent='02　 /　 Recorded melee test'
  $('title').textContent=v.ward?'Ramba’s ward':'A sealed ward'
  $('lead').textContent='One frontal strike against a 100 HP test body. Choose how long Artesia holds guard before contact.'
  for(const frames of [3,30]){
   const b=option('hold'+frames,frames+' frames',frames===3?'0.05 seconds':'0.50 seconds',()=>{contact=frames;paint()})
   if(contact===frames)b.className='ready'
  }
  if(contact){
   const r=contacts.find(t=>t.freed===v.ward&&t.frames===contact)
   $('beats').textContent=({parry:'Parry',block:'Block',hit:'Hit'})[r.contact]+' · '+r.hp+' / 100 HP'
  }
  next.textContent=v.ward?'Open the lair test  →':'Return to the rescue  →'
  next.onclick=()=>choose(v.ward?2:0)
 }else{
  $('kicker').textContent='03　 /　 Independent lair test'
  $('title').textContent=a.shard?'The drake is free':a.dead?'The last heart':'The storm drake'
  $('lead').textContent=a.shard?'The shard is in the bag. The harbour has a new line. Athlan remains beyond the demo.':a.dead?'The fifth unanswered drake blow ends this trial.':'Supply individual combat events. Each heart holds four points. The draught restores two hearts.'
  $('health').innerHTML='♥'.repeat(Math.floor(a.hp/f.heart))+(a.hp%f.heart?'½':'')+' <span>'+a.hp+' / 20 HP　 ·　 '+a.doses+' draught'+(a.doses===1?'':'s')+'</span>'
  const apply=k=>{caveKeys+=k;notice=k==='D'&&!a.doses?'No healing draught left.':k==='P'&&!a.niche?'The niche is empty.':'';paint()}
  if(!done){
   for(const [k,n,val] of [['B','Drake blow','−4 HP'],['H','Goblin blow','−2 HP'],['P','Visit the niche',a.niche?'+1 draught':'Empty'],['D','Drink a draught','+8 HP']])option(k,n,val,()=>apply(k))
   next.textContent='Record the drake’s defeat  →';next.onclick=()=>apply('K')
  }else{
   next.textContent='Restart lair test';next.onclick=()=>{caveKeys='';notice='';paint()}
  }
 }
 $('feedback').textContent=notice
}
reset()
