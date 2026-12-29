export const guideStyles=`#direction{margin:14px 0;padding:14px;border:1px solid #35616b;background:#0c232d}
#direction summary{color:#a2e7cf}
#direction .row{margin-top:10px}
#direction select{width:100%}
#direction label:first-child{flex:1;min-width:90px}
#reserve{display:block;width:74px}
#direction button,#direction select,#direction input{font:14px/1.4 system-ui;padding:8px 10px}
#direction button{overflow-wrap:anywhere}
#bearing{border-top:1px solid #31515a;margin-top:14px;padding-top:12px}
#routePrice{color:#e9f6ee;font-weight:600;margin:4px 0}
#obstacles,#recheck{white-space:pre-line;color:#ffd198;font-size:14px;overflow-wrap:anywhere}
#routeSteps{padding-left:24px;font-size:15px}
#routeSteps li::marker{color:#92c9bd}
#routeSteps li:first-child{color:#a2e7cf}
#direction p:empty,#direction ol:empty{display:none}
`
export const guideFields=`<details id="direction" open><summary>Route guide</summary>
<div class="row"><label>Destination<select id="destination"></select></label>
<label>Reserve<input id="reserve" type="number" min="0" max="24" value="0" title="Turns to keep after arrival"></label></div>
<div class="row"><button id="findRoute">Find route</button><button id="checkNote">Check note</button>
<input type="file" hidden accept=".json" id="noteFile"></div>
<div id="bearing" hidden aria-live="polite"><small>STAR PLATINUM</small>
<p id="routePrice"></p><p id="obstacles"></p><ol id="routeSteps"></ol>
<p id="recheck" hidden></p>
<div class="row"><button class="primary" id="takeStep">Take one step</button><button id="saveNote">Save note</button></div></div>
</details>
`

// The panel owns the selected intention and its optional note. Neither is
// written to the checkpoint. Every button requests at most one paid turn.
export function routeGuide(el,run,session,redraw,save){
  const goal=el('destination'),reserve=el('reserve'),result=el('bearing')
  const check=el('findRoute'),next=el('takeStep'),file=el('noteFile')
  let owner,clock,prior,plan
  function clear(){
    plan=null
    result.hidden=true
    next.disabled=true
    check.textContent=prior?'Recheck route':'Find route'
  }
  function sync(w,world,revision,definition){
    const current=world.tick+'/'+revision
    if(owner===w&&current===clock)return
    const regions=Object.keys(definition.regions)
    if(owner!==w){
      prior=null
      reserve.value='0'
    }
    const selected=owner===w&&regions.includes(goal.value)?goal.value:
      world.exits[0]?.to??regions.find(id=>id!==world.at)??world.at
    owner=w
    clock=current
    goal.replaceChildren(...regions.map(id=>new Option(id,id)))
    goal.value=selected
    clear()
  }
  async function advise(){
    clear()
    const report=await session().guide(goal.value,{reserve:reserve.value===''?0:Number(reserve.value),prior:prior??undefined})
    plan=report
    const {status,steps,reason,gas,cost,note,adaptation}=report
    el('routePrice').textContent=status==='arrived'?'Already at '+note.region:
      status==='hold'?reason+(cost===null?'':' · Needs '+cost+' of '+gas+' turns'):
      cost+(cost===1?' turn':' turns')+' · '+(gas-cost)+' left on arrival'
    el('obstacles').textContent=note.obstacles.map(x=>x.to+' · '+x.reason).join('\n')
    el('routeSteps').replaceChildren(...steps.map(({label})=>{
      const li=document.createElement('li')
      li.textContent=label
      return li
    }))
    const memory=el('recheck')
    memory.hidden=!adaptation
    if(adaptation){
      const words={unrelated:'New starting point',confirmed:'Previous route verified',blocked:'Previous route blocked',
        shortened:'Remaining steps verified',hold:'Reserve protected',empty:'No earlier steps',superseded:'Shorter route found'}
      memory.textContent='MAHORAGA · '+words[adaptation.result]+
        (adaptation.reason?' · '+adaptation.reason:'')+
        (adaptation.changes.includes('revision')?' · Author revision changed':'')
    }
    prior=note
    next.hidden=next.disabled=status!=='ready'
    next.textContent=status==='ready'?'Take one step · '+steps[0].label:'Take one step'
    check.textContent='Recheck route'
    result.hidden=false
  }
  goal.onchange=()=>{prior=null;clear()}
  reserve.oninput=clear
  check.onclick=()=>run(advise)
  el('saveNote').onclick=()=>{if(plan)save(plan.note,'Route-'+plan.note.region+'-turn-'+plan.tick+'.json')}
  el('checkNote').onclick=()=>file.click()
  file.onchange=()=>run(async()=>{
    const input=file.files[0]
    if(!input)return
    file.value=''
    const value=JSON.parse(await input.text())
    const candidate=value?.note??value
    if(!candidate||candidate.region!==goal.value)throw Error('Select the destination in this note before checking it.')
    const old=prior
    prior=candidate
    try{await advise()}catch(error){prior=old;clear();throw error}
  })
  next.onclick=()=>run(async()=>{
    if(plan?.status!=='ready')return
    const {note,steps}=plan
    clear()
    await session().step(goal.value,note,Number(reserve.value))
    await redraw(steps[0])
    prior=null
    await advise()
  })
  return sync
}
