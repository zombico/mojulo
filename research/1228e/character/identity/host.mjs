// Use the original Westward game for Westward. High Pass needs no river state.
export function worldHost(bundle,world){
 if(world==='west')return bundle
 if(world!=='pass')throw Error('No playable host for this world')
 const shell=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>High Pass</title>
 <style>body{margin:0;background:#101c27;color:ivory;font:17px/1.6 system-ui}
 main{max-width:640px;margin:10vh auto;padding:26px}h1{font:italic 54px Georgia;margin:10px 0 25px}small{color:#ebcd90;letter-spacing:.18em}
 svg{background:#b7c9c9;width:100%;border-radius:10px}button{background:#efcc8b;color:#142432;border:none;border-radius:6px;padding:11px 18px;font:inherit;cursor:pointer;margin:0 10px 10px 0}
 #copy{background:#284359;color:#eef8f6}#status{color:#a6d6cf}</style>
 <main><small>MOJULO　/　1228E</small><h1>High Pass</h1>
 <svg viewBox="0 0 640 172" aria-label="Mountain trail between the pass and the fort">
 <circle cx="466" cy="57" r="32" fill="#ffe4aa"/>
 <path fill="#839ba7" d="M0 95L90 42L127 66L209 6L342 120L409 68L474 109L563 30L640 89V172H0Z"/>
 <path fill="#51697a" d="M0 73L98 110L173 86L326 144L458 88L583 111L640 68V172H0Z"/>
 <path fill="#2b414d" d="M0 134L149 110L325 150L471 110L640 90V172H0Z"/>
 <path stroke="#f4d18d" stroke-width="3" stroke-dasharray="5 5" fill="none" d="M137 105L325 143L515 96"/>
 <path fill="#2b414d" d="M494 108V68H502V75H510V68H518V75H526V68H534V108Z"/>
 <circle id="marker" cx="137" cy="96" r="7" fill="#ffdf92" stroke="#192c37" stroke-width="3"/></svg>
 <p id="roster"></p><p>Learn the trail from the guide, then enter the fort.</p>
 <div id="actions"></div><p id="status" role="status"></p><button id="copy">Save playable copy</button></main><!--entry--></html>`
 const code=`import {openFile} from '@embedded/world/browser/runtime.mjs'
 const {world:w}=await openFile(globalThis.mojuloFile)
 const get=id=>document.getElementById(id)
 const {project,active}=JSON.parse(get('payload').textContent).bundle.characterProject
 const cast=project.bindings.filter(b=>b.world===active).map(b=>{
  const r=project.characters.find(x=>x.ref===b.ref)
  return r.name+' as '+b.slot+' · '+r.practice.length+' crossings'+(r.equipment?' · '+r.equipment.serial:'')
 })
 get('roster').textContent=cast.join('  /  ')
 let busy=false
 function show(message=''){
  const {at,context,tick}=w.current
  get('marker').setAttribute('cx',at==='Fort'?514:137)
  get('marker').setAttribute('cy',at==='Fort'?54:96)
  get('status').textContent=[at,'Turn '+tick,...context.skills,message].filter(Boolean).join('  ·  ')
  get('actions').replaceChildren()
  function action(id,label,command){
   const b=document.createElement('button')
   b.textContent=label;b.dataset.cmd=id
   b.onclick=async()=>{
    if(busy)return
    busy=true
    try{await w.act(command);show()}catch(e){show(e.message)}finally{busy=false}
   }
   get('actions').append(b)
  }
  for(const {from,skill} of context.lessons)if(!context.skills.includes(skill))action('learn-'+skill,'Learn '+skill,{op:'learn',from,skill})
  for(const to of context.exits)action('walk-'+to.toLowerCase(),'Walk to '+to,{op:'walk',to})
 }
 get('copy').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([mojuloFile.save(w.checkpoint())],{type:'text/html'}))
  a.download='High-Pass-'+w.current.tick+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 globalThis.harbourReading=()=>({checkpoint:w.checkpoint()})
 show()`
 return {...bundle,shell,modules:{...bundle.modules,'world/browser/client.mjs':code}}
}
