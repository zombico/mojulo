import {readDesign,objectFit} from '../object.mjs'
import {printLayout,printObject,objectPlate} from '../object-forms.mjs'
import {drawObject,deckPlan} from './object-view.mjs'

export const objectStyles=`
body:has(#objectWorkshop:not([hidden])){overflow:hidden}
#objectWorkshop{position:fixed;inset:0;z-index:20;overflow:auto;background:#f7f5ee;color:#183936;font:15px/1.5 system-ui}
#objectWorkshop .desk{margin:auto;max-width:1460px;padding:22px 4vw 32px}
#objectWorkshop .bar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}
#objectWorkshop .band{border-bottom:1px solid #b8c3ba;padding-bottom:14px}
#objectWorkshop small,#objectWorkshop label{font:600 12px/1.5 monospace;color:#47625b;letter-spacing:.05em}
#objectWorkshop .brand{font:bold 18px Georgia;letter-spacing:.08em}
#objectWorkshop .brand b{color:#b3471b}
#objectWorkshop h1{color:#183936;font:normal clamp(36px,5vw,69px)/1.1 Georgia;margin:18px 0 6px;letter-spacing:-.04em;overflow-wrap:anywhere}
#objectWorkshop .cols{display:grid;grid-template-columns:minmax(0,1fr) 308px;gap:24px;margin:18px 0 12px}
#objectWorkshop .pane{min-width:0;background:radial-gradient(ellipse at 49% 40%,#faf8ee,#dfdfd3);border:1px solid #ced1c4;border-radius:5px;display:flex;flex-direction:column;justify-content:space-between}
#objectWorkshop .inset{padding:15px 20px}
#objectWorkshop .group{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
#objectWorkshop button,#objectWorkshop select,#objectWorkshop input{font:500 14px/1.4 system-ui;border:1px solid #acb9ad;color:#163c35;padding:9px 13px;background:#fafaf5;border-radius:5px;max-width:100%}
#objectWorkshop button:enabled:hover,#objectWorkshop button[aria-pressed=true],#objectWorkshop button.accent{color:white;background:#173e38;border-color:#173e38}
#objectWorkshop button:disabled{opacity:.52}
#objectWorkshop input,#objectWorkshop select{width:100%;min-width:0}
#objectWorkshop input[type=color]{padding:3px;height:40px;cursor:pointer}
#objectWorkshop input[type=range]{accent-color:#b44b1b;width:122px;padding:0}
#objectWorkshop .pairs{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:12px 0}
#objectWorkshop .triple{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
#objectWorkshop .triple input{padding:9px 6px}
#objectWorkshop .rule{border-top:1px solid #c6cdbf;margin:16px 0 12px;padding-top:13px}
#objectWorkshop #obModel{width:100%;margin:0;cursor:grab;touch-action:none}
#objectWorkshop #obModel:active{cursor:grabbing}
#objectWorkshop #obSet,#objectWorkshop #obSheet{touch-action:none;cursor:crosshair}
#objectWorkshop svg{display:block;width:100%;height:auto}
#objectWorkshop #obBed{max-width:480px;margin:auto;width:100%}
#objectWorkshop .size{font:normal 26px Georgia;letter-spacing:-.01em}
#objectWorkshop #obMessage{color:#99421e;min-height:24px;margin-top:8px}
#objectWorkshop .parts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
#objectWorkshop .parts button{flex:auto;text-align:left;padding:9px 12px;overflow-wrap:anywhere}
#objectWorkshop .parts span{display:block;font:12px monospace;margin-top:5px;opacity:.85}
#objectWorkshop .parts i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:7px}
@media(max-width:850px){#objectWorkshop .cols{grid-template-columns:minmax(0,1fr);gap:14px}#objectWorkshop .inset{padding:12px}#objectWorkshop .desk{padding-top:12px}#objectWorkshop .brand{font-size:15px}#objectWorkshop .size{font-size:21px}}
`

const panel=`<div class="desk">
<div class="bar band"><div class="brand"><b>◩</b>　MOJULO　<small>OBJECT WORKSHOP　/　E03C</small></div>
<div class="group"><button id="obExit">Enter world</button><button id="obSave" class="accent">Save HTML</button></div></div>
<div class="bar"><div><h1 id="obTitle"></h1><small id="obInfo"></small></div>
<div class="group"><button id="obModelButton">Assembly</button><button id="obSetButton">Set</button><button id="obSheetButton">Drawing</button><button id="obBedButton">Print bed</button></div></div>
<div class="cols"><div class="pane">
<div class="inset bar"><small id="obLegend"></small><small id="obHint"></small></div>
<canvas id="obModel" aria-label="Rotating assembly"></canvas><div id="obSet" hidden></div><div id="obSheet" hidden></div><div id="obBed" hidden></div>
<div class="inset bar"><div class="size" id="obSize"></div>
<label id="obSpreadLabel">EXPLODE　<input id="obSpread" type="range" min="0" max="180" value="0"></label>
<button id="obUndo" hidden>Undo ink</button><label id="obPlateLabel" hidden>PLATE<select id="obPlate"></select></label></div>
</div><div>
<div class="bar"><small>COMPONENT</small><small id="obCount"></small></div>
<div class="pairs" style="grid-template-columns:minmax(0,1fr) 64px"><select id="obPart" aria-label="Part"></select><input id="obPaint" type="color" aria-label="Finish"></div>
<div class="triple"><label>W · MM<input type="number" min="1" max="10000" id="obW"></label><label>D · MM<input type="number" min="1" max="10000" id="obD"></label><label>H · MM<input type="number" min="1" max="10000" id="obH"></label></div>
<div class="rule bar"><small id="obFloor"></small><small>SET ANCHOR</small></div>
<div class="triple"><label>X · M<input id="obX" type="number" step=".01"></label><label>Y · M<input id="obY" type="number" step=".01"></label><label>TURN · °<input id="obTurn" type="number" step="5"></label></div>
<div class="pairs"><label>PRINT · 1 TO<input id="obScale" type="number" min="1" max="100"></label><label>ASSEMBLY<select id="obRegion"></select></label></div>
<div class="group"><button id="obApply" class="accent">Apply revision</button><button id="obReset">Reset draft</button></div>
<div id="obMessage" role="status"></div>
<div class="rule group"><button id="obSvg">SVG</button><button id="obStl">STL</button><button id="obJson">World JSON</button></div>
<small id="obNote"></small></div></div>
<div class="bar rule"><small>PARTS　 /　 SELECT TO EDIT</small><small id="obDelta"></small></div><div class="parts" id="obParts"></div>
</div>`
const dimensions=['obW','obD','obH']
const dims=a=>a.map(n=>+n.toFixed(3)).join(' × ')
export function objectEditor(el,world,commit){
  const root=el('objectWorkshop'),trigger=el('objectOpen')
  const views=['Model','Set','Sheet','Bed']
  let region,report,source,selected,base,locate,view='Model',angle=-32,dirty=false,timer
  globalThis.addEventListener?.('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
  const part=()=>source.parts.find(p=>p.id===selected)
  const message=t=>el('obMessage').textContent=t
  const regions=()=>Object.keys(world().constitution.recipes??{}).filter(r=>world().constitution.recipes[r].object)
  function draw(quick=false){
    clearTimeout(timer)
    if(view==='Model'){
      drawObject(el('obModel'),source,angle,Number(el('obSpread').value)/100,selected,quick)
      if(quick)timer=setTimeout(()=>draw(),100)
    }
    if(view==='Set')locate=deckPlan(el('obSet'),base,source)
    if(view==='Sheet')el('obSheet').innerHTML=objectPlate({...report,source})
  }
  function plate(plan){
    const n=Number(el('obPlate').value)
    const shapes=plan.placements.filter(p=>p.plate===n).map(({part,bounds:[x,y,X,Y]})=>{
      const paint=source.parts.find(p=>p.id===part).paint
      return '<rect x="'+x+'" y="'+(220-Y)+'" width="'+(X-x)+'" height="'+(Y-y)+'" rx=".25" fill="'+paint+'" stroke="#173e38" stroke-width=".24"/>'
    })
    el('obBed').innerHTML='<svg viewBox="-2 -2 224 224"><defs><pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#f5f5ec" stroke="#bbc7b9" stroke-width=".25"/></pattern></defs><rect width="220" height="220" fill="url(#grid)" stroke="#446358" stroke-width=".5"/>'+shapes.join('')+'</svg>'
  }
  function refresh(){
    const {size,bom,blocks}=readDesign(source)
    const r=report.revision
    el('obSize').textContent=dims(size)+' mm'
    el('obInfo').textContent=region+'  /  '+report.ref+'  /  R'+r+'  /  '+source.instances.length+' components'+(dirty?'  /  DRAFT':'')
    el('obLegend').textContent={Model:'01   /   ASSEMBLY',Set:'02   /   FLOOR '+source.anchor.floor,Sheet:'03   /   ORTHOGRAPHIC',Bed:'04   /   220 × 220 × 250 MM'}[view]
    el('obHint').textContent={Model:'DRAG TO ROTATE',Set:'TAP TO PLACE · METRES',Sheet:'DRAW TO ANNOTATE',Bed:'MODEL   1:'+source.scale}[view]
    for(const name of views){
      el('ob'+name).hidden=name!==view
      el('ob'+name+'Button').setAttribute('aria-pressed',name===view)
    }
    el('obSpreadLabel').hidden=view!=='Model'
    el('obUndo').hidden=view!=='Sheet'
    el('obUndo').disabled=!source.ink.length
    el('obPlateLabel').hidden=view!=='Bed'
    el('obApply').disabled=el('obReset').disabled=!dirty
    for(const key of ['obSvg','obStl','obSave','obJson'])el(key).disabled=dirty
    const rows=bom.map(row=>{
      const prev=report.parts.find(p=>p.part===row.part)
      const changed=dirty?dims(row.size)!==dims(prev.size):prev.status==='revised'
      const b=document.createElement('button'),dot=document.createElement('i'),info=document.createElement('span')
      dot.style.background=row.paint
      info.textContent=dims(row.size)+(changed?' •':'')
      b.append(dot,row.part+' × '+row.quantity,info)
      b.setAttribute('aria-pressed',row.part===selected)
      b.onclick=()=>choose(row.part)
      return b
    })
    el('obParts').replaceChildren(...rows)
    const was=dirty?report.size:report.previousSize
    el('obDelta').textContent=was?'PREVIOUS   /   '+dims(was)+' MM':'DIMENSIONS IN MM'
    el('obCount').textContent=bom.find(p=>p.part===selected).quantity+' IN SET'
    el('obFloor').textContent='FLOOR '+source.anchor.floor
    message(dirty?'Apply the draft before exporting.':'')
    try{
      const plan=printLayout(source)
      const menu=el('obPlate'),last=Number(menu.value)||1
      menu.replaceChildren(...Array.from({length:plan.plateCount},(_,i)=>new Option((i+1)+' / '+plan.plateCount,i+1)))
      menu.value=String(Math.min(last,plan.plateCount))
      const {overlaps,detached,offDeck}=objectFit(blocks,source.anchor,base[source.anchor.floor-1])
      const note=offDeck.length?offDeck.length+' off deck · '+offDeck[0]:overlaps.length?overlaps.length+' overlaps · '+overlaps[0].join(' / '):detached.length?detached.length+' detached · '+detached[0]:'All parts reach base'
      el('obNote').textContent=note+' · '+plan.plateCount+' plate'+(plan.plateCount>1?'s':'')+' · STL in mm · strength untested'
      if(view==='Bed')plate(plan)
    }catch(e){
      el('obStl').disabled=true
      el('obNote').textContent=e.message
      el('obBed').textContent=e.message
      el('obPlateLabel').hidden=true
    }
    draw()
  }
  function choose(id){
    selected=id
    el('obPart').value=id
    el('obPaint').value=part().paint
    dimensions.forEach((key,i)=>el(key).value=part().size[i])
    refresh()
  }
  function load(at){
    region=at
    report=world().object(at)
    source=structuredClone(report.source)
    const current=world().current
    const blocks=current.at===at&&current.context.recipe?.blocks||world().constitution.recipes[at].manifest.blocks
    base=blocks.slice(0,-source.instances.length)
    dirty=false
    el('obTitle').textContent=source.title
    el('obRegion').replaceChildren(...regions().map(r=>new Option(r,r)))
    el('obRegion').value=region
    el('obPart').replaceChildren(...source.parts.map(p=>new Option(p.id,p.id)))
    loadInputs()
    choose(source.parts.find(p=>p.id===selected)?.id??source.parts.at(-1).id)
  }
  function edit(){
    const next=structuredClone(source)
    const p=next.parts.find(row=>row.id===selected)
    p.size=dimensions.map(key=>el(key).valueAsNumber)
    p.paint=el('obPaint').value
    next.anchor.xy=[el('obX').valueAsNumber,el('obY').valueAsNumber]
    next.anchor.turn=el('obTurn').valueAsNumber
    next.scale=el('obScale').valueAsNumber
    try{readDesign(next)}catch(e){choose(selected);loadInputs();message(e.message);return}
    source=next
    dirty=JSON.stringify(source)!==JSON.stringify(report.source)
    refresh()
  }
  function loadInputs(){
    const {anchor,scale}=source
    el('obX').value=anchor.xy[0];el('obY').value=anchor.xy[1]
    el('obTurn').value=anchor.turn;el('obScale').value=scale
  }
  function download(data,name,type){
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([data],{type}))
    a.download=report.ref+'-r'+report.revision+name
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  }
  function open(at){
    root.hidden=false
    root.innerHTML=panel
    root.scrollTop=0
    load(at)
    for(const key of [...dimensions,'obX','obY','obTurn','obScale','obPaint'])el(key).onchange=edit
    el('obPart').onchange=e=>choose(e.target.value)
    el('obRegion').onchange=e=>{
      if(!dirty||confirm('Discard the current draft?'))load(e.target.value)
      else e.target.value=region
    }
    for(const name of views)el('ob'+name+'Button').onclick=()=>{view=name;refresh()}
    el('obSet').onclick=e=>{
      const [x,y]=locate(e)
      el('obX').value=x
      el('obY').value=y
      edit()
    }
    el('obPlate').onchange=refresh
    el('obSpread').oninput=()=>draw(true)
    el('obReset').onclick=()=>load(region)
    el('obApply').onclick=async()=>{
      root.inert=true
      try{
        await commit(region,{op:'revise',ref:report.ref,revision:report.revision,source})
        load(region)
        message('Revision '+report.revision+' saved locally.')
      }catch(e){message(e.message)}
      finally{root.inert=false}
    }
    el('obExit').onclick=()=>{if(!dirty||confirm('Discard the current draft?')){dirty=false;root.hidden=true;trigger.focus()}}
    el('obSave').onclick=()=>el('html').click()
    el('obSvg').onclick=()=>download(objectPlate(report),'.svg','image/svg+xml')
    el('obJson').onclick=()=>download(JSON.stringify(world().checkpoint()),'.json','application/json')
    el('obStl').onclick=()=>{
      const n=Number(el('obPlate').value)
      try{download(printObject(report,n).bytes,'-plate-'+n+'.stl','model/stl')}catch(e){message(e.message)}
    }
    const canvas=el('obModel'),sheet=el('obSheet')
    let start,initial,stroke
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);start=e.clientX;initial=angle}
    canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle=initial+(e.clientX-start)*.5;draw(true)}}
    function point(e){
      const b=sheet.getBoundingClientRect()
      return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height].map(x=>Math.round(Math.max(0,Math.min(1,x))*1000)/1000)
    }
    sheet.onpointerdown=e=>{
      if(source.ink.length>=32){message('Undo an annotation before adding another.');return}
      sheet.setPointerCapture(e.pointerId)
      stroke=[point(e)]
    }
    sheet.onpointermove=e=>{
      if(!stroke||!sheet.hasPointerCapture(e.pointerId)||stroke.length>=96)return
      stroke.push(point(e))
      sheet.innerHTML=objectPlate({...report,source:{...source,ink:[...source.ink,stroke]}})
    }
    sheet.onpointerup=e=>{
      if(!stroke)return
      if(stroke.length<96)stroke.push(point(e))
      source.ink.push(stroke)
      stroke=null
      edit()
    }
    sheet.onpointercancel=()=>{stroke=null;draw()}
    el('obUndo').onclick=()=>{source.ink.pop();edit()}
  }
  return {
    sync(at){
      const list=regions()
      trigger.hidden=!list.length
      trigger.onclick=()=>open(list.includes(at)?at:list[0])
    },
    openFirst(){if(regions().length)trigger.onclick()}
  }
}
