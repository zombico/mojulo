// Both hosts edit the same seed. Only the host's Apply command commits.
export const shrineFields=`<div id="shrineFields" hidden>
<h3>Benevolent Shrine</h3>
<div class="row" id="harbourFields">
<label>Water <select id="shore-water"><option value="inlet">Inlet</option><option value="channel">Channel</option></select></label>
<label>Deck <select id="shore-material"><option value="cedar">Cedar</option><option value="stone">Stone</option></select></label>
<label>Cargo <select id="shore-cargo"><option value="moored">On the quay</option><option value="unloading">Unloading on the pier</option><option value="clear">None</option></select></label>
</div><p id="harbourNote">Apply edit to rebuild the harbour. Changing the layout resets cargo placement. Your turn and learned skills stay with you.</p>
<div id="passFields" hidden><div class="row">
<label>Crossing <select id="shore-span"><option value="high">Long pass</option><option value="short">Short pass</option></select></label>
<label>Season <select id="shore-season"><option value="snow">First snow</option><option value="autumn">Autumn</option></select></label>
<label>Offering chest <select id="shore-offering"><option value="crossing">On the path</option><option value="side">In the court</option><option value="none">Absent</option></select></label></div>
<p>Apply to rebuild Ember Pass. The chest returns to its starting position when the recipe changes. Iva keeps learned skills.</p></div></div>
<div id="envFields" hidden><h3>Environment</h3><div class="row">
<label>Region <select id="env-region"></select></label>
<label>Season <select id="env-season"><option>spring</option><option>summer</option><option>autumn</option><option>snow</option></select></label>
<label>Growth <select id="env-density"><option>light</option><option>lush</option></select></label>
<label>Detail <select id="env-infer"><option value="true">Infer from surroundings</option><option value="false">Assigned paints only</option></select></label>
<label>Seed <input id="env-seed"  type="number" min="0" max="65535"></label>
</div></div>`

export function shrineEditor(el){
  const draft=el('draft'),harbour=['water','material','cargo'],pass=['span','season','offering']
  const region=el('env-region'),settings=['season','density','seed','infer']
  for(const k of settings)el('env-'+k).onchange=()=>{
    const d=JSON.parse(draft.value),field=el('env-'+k)
    d.environments[region.value][k]=k==='seed'?Number(field.value):k==='infer'?field.value==='true':field.value
    draft.value=JSON.stringify(d,null,2)
    draft.oninput?.()
  }
  region.onchange=sync
  function sync(){
    let seed,map
    try{const d=JSON.parse(draft.value);seed=d.shrine;map=d.environments}catch{}
    const names=Object.keys(map??{}).filter(n=>map[n])
    el('envFields').hidden=!names.length
    if(names.length){
      const name=names.includes(region.value)?region.value:names[0]
      region.replaceChildren(...names.map(n=>new Option(n,n)))
      region.value=name
      for(const k of settings)el('env-'+k).value=map[name][k]??false
    }
    const alpine=seed?.kind==='pass-v1'
    const active=alpine||seed?.kind==='harbour-v1'
    const keys=alpine?pass:harbour
    el('harbourFields').hidden=el('harbourNote').hidden=alpine
    el('passFields').hidden=!alpine
    el('shrineFields').hidden=!active
    if(active)for(const k of keys)el('shore-'+k).value=seed[k]
  }
  for(const k of [...harbour,...pass]){
    const field=el('shore-'+k)
    field.onchange=()=>{
      const d=JSON.parse(draft.value)
      d.shrine[k]=field.value
      draft.value=JSON.stringify(d,null,2)
      draft.oninput?.()
    }
  }
  return sync
}
