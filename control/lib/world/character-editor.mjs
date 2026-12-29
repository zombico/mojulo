// Keep event handlers self-contained for the Studio document and the offline player.
export const characterStyles=`
#characterPanel{padding:14px 0;border:0;border-block:1px solid #8da89f66;border-radius:0;overflow-wrap:anywhere}
#characterPanel label,#characterPanel small{display:block}
#characterPanel input,#characterPanel select{display:block;width:100%;margin:4px 0 8px;box-sizing:border-box}
#characterPanel button{width:100%;margin-bottom:10px}
#characterPanel small{font:inherit;font-size:14px;letter-spacing:normal;text-transform:none}
#characterSwatches{display:flex;gap:4px;margin:8px 0 12px}
#performancePanel{padding:12px 0;margin:10px 0;overflow-wrap:anywhere}
#performancePanel canvas{width:100%;margin:8px 0;background:#132b32}
#performancePanel label{margin-top:8px}
#performancePanel input[type=range]{padding:0}
#characterSwatches span{flex:1;height:12px;border:1px solid #8888;border-radius:3px}
`
export const characterFields=`<details id="characterPanel">
<summary>Character Creator</summary>
<p id="characterInfo"></p>
<div id="newCharacter">
<label>Starting character <select id="characterBase"><option value="sola">Sola</option><option value="iri">Iri</option><option value="brann">Brann</option></select></label>
<button id="characterCreate">Assign to resident</button>
<small>This choice stays with this save.</small></div>
<div id="editCharacter">
<label>Name <input id="characterName" maxlength="40"></label>
<button id="characterRename">Rename</button>
<p id="characterSwatches" aria-label="Current outfit colours"><span id="fabric0"></span><span id="fabric1"></span><span id="fabric2"></span></p>
<label>Outfit <select id="characterFit"><option value="0">Sola’s set</option><option value="1">Iri’s set</option><option value="2">Brann’s set</option></select></label>
<button id="characterDress">Wear preset</button>
<small>A preset replaces tailoring. Character edits cost no turns.</small>
<details id="performancePanel"><summary>Performances</summary>
<label>Clip <select id="takeClip"><option value="brace">Guard</option><option value="reach">Signal</option><option value="pair15">Crossing</option><option value="wait03">At rest</option><option value="spiral">Turn</option><option value="squat">Lower</option><option value="first">First step</option></select></label>
<label>New take ID <input id="takeName" maxlength="48"></label>
<button id="takeApprove">Approve current performance</button>
<div id="takeSaved"><label>Approved take <select id="takeList"></select></label>
<canvas id="takeRig" width="480" height="400" aria-label="Joint positions from the approved pose"></canvas>
<output id="takeStatus"></output>
<label>Frame <input type="range" min="0" step="1" id="takeFrame"></label>
<label>New shot <select id="takeCamera"><option value="front">Front · Cel</option><option value="profile">Profile · Maquette</option><option value="portrait">Portrait · Cel</option></select></label>
<button id="takeCut">Cut at this frame</button></div></details></div>
</details>`

export function characterEditor(el,save,sample){
  let serial=0,timer,pending,actor
  function draw({pose,view}){
    const ctx=el('takeRig').getContext?.('2d')
    if(!ctx)return
    ctx.clearRect(0,0,480,400)
    const a=view.yaw*Math.PI/180,scale=view.camera==='wide'?.209:.36
    const project=([x,y,z])=>[240-scale*(x*Math.cos(a)+y*Math.sin(a)),36-scale*z]
    const line=(points,color,width)=>{
      ctx.beginPath()
      points.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](...project(p)))
      ctx.strokeStyle=color
      ctx.lineCap=ctx.lineJoin='round'
      ctx.lineWidth=width
      ctx.stroke()
    }
    const {legs,arms}=pose
    const middle=(a,b)=>a.map((v,k)=>(v+b[k])/2)
    const neck=middle(arms[0].root,arms[1].root)
    const base=middle(legs[0].hip,legs[1].hip)
    const head=[neck[0],neck[1],neck[2]+195]
    const yaw=pose.head[0]*Math.PI/180
    const near=view.register==='cel'?'#ffd08f':'#c1f0ec'
    line([legs[0].hip,base,legs[1].hip],'#87aeb4',15)
    line([base,neck,head],'#87aeb4',22)
    line([head,[head[0],head[1],head[2]+52]],near,scale*175)
    line([head,[head[0]+110*Math.sin(yaw),head[1]+110*Math.cos(yaw),head[2]]],'#ef805e',6)
    for(const [i,l] of legs.entries())line([l.hip,l.knee,l.ankle,l.toe],i?near:'#69a5a9',15)
    for(const [i,r] of arms.entries())line([neck,r.root,r.elbow,r.wrist],i?'#fb8b66':near,12)
  }
  return state=>{
    serial++
    clearTimeout(timer)
    const role=state.context.resident
    const r=state.character?.record
    el('newCharacter').hidden=!!r
    el('editCharacter').hidden=!r
    if(!r){
      actor=pending=undefined
      el('characterInfo').textContent='Choose who plays '+role+'.'
      el('characterCreate').onclick=()=>save({op:'create',role,base:el('characterBase').value,ref:'person-'+crypto.randomUUID()})
      return role
    }
    const edit=edit=>save({op:'edit',ref:r.ref,revision:r.revision,edit})
    el('characterInfo').textContent=[r.body.actor+' base',r.practice.length+' practice samples',r.equipment?.serial,state.character.hero?.ref].filter(Boolean).join(' · ')
    el('characterName').value=r.name
    el('characterFit').value=String(r.appearance.kit.fit)
    r.appearance.kit.fabric.forEach((rgb,index)=>{
      const color='#'+rgb.map(v=>Math.round(255*v).toString(16).padStart(2,'0')).join('')
      const chip=el('fabric'+index)
      chip.title=color
      chip.style='background:'+color
    })
    el('characterRename').onclick=()=>edit({op:'rename',name:el('characterName').value.trim()})
    el('characterDress').onclick=()=>edit({op:'dress',fit:Number(el('characterFit').value)})
    const takes=state.character.takes??[]
    const panel=el('performancePanel'),list=el('takeList'),slider=el('takeFrame')
    const previous=actor===r.ref?list.value:undefined
    actor=r.ref
    const target=pending??previous
    pending=null
    list.replaceChildren(...takes.map(t=>new Option(t.id,t.id)))
    list.value=takes.some(t=>t.id===target)?target:takes.at(-1)?.id??''
    el('takeSaved').hidden=!takes.length
    const selected=()=>takes.find(t=>t.id===list.value)
    const saveTake=change=>save({ref:r.ref,revision:r.revision,...change})
    let n=takes.length+1
    while(takes.some(t=>t.id==='take-'+n))n++
    el('takeName').value='take-'+n
    el('takeApprove').onclick=()=>{
      const clip=el('takeClip').value,id=el('takeName').value.trim()
      pending=id
      return saveTake({op:'approve',take:{id,fps:24,clips:[{clip,frames:['wait03','pair15'].includes(clip)?180:106}],
        shots:[{start:0,camera:'wide',yaw:20,rigRegister:'cel'}]}})
    }
    async function preview(){
      const t=selected(),ticket=++serial
      if(!t||!panel.open)return
      const status=el('takeStatus')
      try{
        const f=await sample(t.id,Number(slider.value))
        if(ticket!==serial)return
        draw(f)
        status.textContent=t.record.name+' · '+f.clip+' · frame '+f.frame+' / '+(f.frames-1)+' · pose '+f.sourceFrame
      }catch(e){if(ticket===serial)status.textContent=e.message}
    }
    function select(reset){
      const t=selected()
      if(!t)return
      slider.max=t.clips.reduce((sum,c)=>sum+c.frames,0)-1
      if(reset)slider.value=String(Math.floor(t.clips[0].frames/2))
      return preview()
    }
    slider.oninput=()=>{serial++;clearTimeout(timer);timer=setTimeout(preview,90)}
    list.onchange=()=>select(true)
    panel.ontoggle=preview
    el('takeCut').onclick=()=>{
      const t=selected(),start=Number(slider.value),mode=el('takeCamera').value
      const shot={start,camera:mode==='portrait'?'portrait':'wide',yaw:mode==='profile'?90:0,rigRegister:mode==='profile'?'world':'cel'}
      return saveTake({op:'recut',id:t.id,shots:[...t.shots.filter(s=>s.start!==start),shot].sort((a,b)=>a.start-b.start)})
    }
    select(previous!==list.value)
    return r.name+' as '+role
  }
}
