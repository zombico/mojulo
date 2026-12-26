// Both hosts edit the same seed. Only the host's Apply command commits.
export const shrineFields=`<div id="shrineFields" hidden>
<h3>Benevolent Shrine</h3>
<div class="row">
<label>Water <select id="shore-water"><option value="inlet">Inlet</option><option value="channel">Channel</option></select></label>
<label>Deck <select id="shore-material"><option value="cedar">Cedar</option><option value="stone">Stone</option></select></label>
<label>Cargo <select id="shore-cargo"><option value="moored">On the quay</option><option value="unloading">Unloading on the pier</option><option value="clear">None</option></select></label>
</div><p>Apply edit to rebuild the harbour. Changing the layout resets cargo placement. Your turn and learned skills stay with you.</p></div>`

export function shrineEditor(el){
  const draft=el('draft'),keys=['water','material','cargo']
  function sync(){
    let seed
    try{seed=JSON.parse(draft.value).shrine}catch{}
    const active=seed?.kind==='harbour-v1'
    el('shrineFields').hidden=!active
    if(active)for(const k of keys)el('shore-'+k).value=seed[k]
  }
  for(const k of keys){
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
