// Keep event handlers self-contained for the Studio document and the offline player.
export const characterStyles=`
#characterPanel{padding:14px 0;border:0;border-block:1px solid #8da89f66;border-radius:0;overflow-wrap:anywhere}
#characterPanel label,#characterPanel small{display:block}
#characterPanel input,#characterPanel select{display:block;width:100%;margin:4px 0 8px;box-sizing:border-box}
#characterPanel button{width:100%;margin-bottom:10px}
#characterPanel small{font:inherit;font-size:14px;letter-spacing:normal;text-transform:none}
#characterSwatches{display:flex;gap:4px;margin:8px 0 12px}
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
<small>A preset replaces tailoring. Character edits cost no turns.</small></div>
</details>`

export function characterEditor(el,save){
  return state=>{
    const role=state.context.resident
    const r=state.character?.record
    el('newCharacter').hidden=!!r
    el('editCharacter').hidden=!r
    if(!r){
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
    return r.name+' as '+role
  }
}
