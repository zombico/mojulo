const $=id=>document.getElementById(id)
const text=(id,v)=>$(id).textContent=v
const {world:w,persistent}=await openFile(globalThis.mojuloFile)
let busy=false,step=0
const word=x=>x==='E'?'East':x==='W'?'West':'None'
function update(msg){
 const {tick,at,gas,desk,skills}=snapshot(w)
 const {keeper,water,accounts,pending,rev}=desk
 const won=keeper==='W'&&water==='W'&&!pending&&skills.includes('dispatch')&&accounts.Ren===null
 text('where',at==='Desk'?'River Desk':at)
 text('wallet',gas+' / 24')
 text('water',word(water));text('keeper',word(keeper));text('pending',word(pending));text('report',accounts.Ren===true?'On file':'Clear')
 text('stamp','Turn '+String(tick).padStart(2,'0')+'   ·   River '+rev+'/6')
 text('skills',skills.join('  ·  ')||'No skills yet')
 text('advice',won?'West holds duty and water. Walk back to the Tower, then return to check the river.':
 !gas||rev===6?'No more changes are available. Save a copy or restart the watch.':
 !skills.includes('signals')?'Meet Ren at the Quay. You need signals to enter the Tower.':
 !skills.includes('dispatch')?'Learn dispatch from Bea at the Tower before handling the river.':
 at!=='Desk'?'Go to the River Desk to arrange the handover.':
 pending?'An offer is waiting. Close and reopen this world before accepting to test continuity.':
 keeper==='E'?'Offer duty to the West keeper. An offer alone leaves authority with East.':
 water==='E'?'Record Ren’s report before changing the water. Watch what the change does to it.':'A report still stands. A change of flow clears earlier reports.')
 text('status',msg|| (tick?'Returned to the last saved turn.':'Start your watch at the Quay.'))
 text('store',persistent?'Autosave on this device':'Session only · save a copy before leaving')
 document.body.dataset.place=at;document.body.dataset.flow=water
 text('goal',won?'West watch established':'Transfer the watch west')
 $('actions').replaceChildren()
 if(gas)for(const [key,[label,cmd]] of Object.entries(options(w))){
  const b=document.createElement('button')
  b.textContent=label;b.dataset.cmd=key;b.onclick=async()=>{
    if(busy)return
    busy=true
    try{await w.act(cmd);update(label+' · done')}
    catch(e){update('Blocked · '+e.message)}
    finally{step++;busy=false}
  }
  $('actions').appendChild(b)
 }
}
function download(content,mime,filename){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([content],{type:mime}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
$('copy').onclick=()=>download(mojuloFile.save(w.checkpoint()),'text/html','Westward-Turn-'+w.current.tick+'.html')
$('save').onclick=()=>download(JSON.stringify(w.checkpoint(),null,2),'application/json','Harbour-Turn-'+w.current.tick+'.json')
$('restart').onclick=()=>{
 if(!confirm('Restart from the opening state of this file? Your local progress for this copy will be cleared.'))return
 if(persistent)localStorage.removeItem(w.checkpoint().format+':'+mojuloFile.id)
 location.reload()
}
update()
globalThis.harbourReading=()=>({step,snapshot:snapshot(w),checkpoint:w.checkpoint(),persistent,note:$('status').textContent})
