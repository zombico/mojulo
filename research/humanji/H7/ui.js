const el=id=>document.getElementById(id)
function show(i){
 document.querySelectorAll('article').forEach((a,k)=>a.hidden=k!==i)
 document.querySelectorAll('nav button').forEach((a,k)=>a.setAttribute('aria-pressed',i===k))
 window.scrollTo(0,0)
}
function refresh(){
 const v=el('view').value,t=takes[4*el('wet').checked+2*el('laugh').checked+Number(el('signal').checked)]
 const obs=witness(t,v)[0],rows=possible(t,v)
 const parts={right:'Right eye '+obs.right+'.',left:'Left eye '+obs.left+'.',cheek:obs.cheek==='dry'?'No water visible.':'A bead of water.',mouth:obs.mouth==='still'?'Mouth still.':'Corners of the mouth lift.',sound:obs.sound==='quiet'?'Quiet.':'A little laugh.'}
 el('seen').textContent=views[v].map(k=>parts[k]).join(' ')
 el('answer').textContent=rows.length+' of 8 histories fit. '+(new Set(rows.map(a=>a.signal)).size>1?'The same evidence fits an attempted wink and no attempt.':rows[0].signal?'Only an attempted wink fits within this set.':'No attempt fits this observation within the set.')
 el('options').replaceChildren()
 for(const a of rows){let li=document.createElement('li');li.textContent=[a.wet?'Wet':'Dry',a.laugh?'laugh':'quiet',a.signal?'attempt':'no attempt'].join(' · ');el('options').append(li)}
 const late=take({...t,signal:true,late:true})
 el('retry').textContent='Now give Iva a deliberate wink on beat three, whatever she did on the first beat.'
 el('timing').textContent=witness(late,v,[1,2,3,4]).map((b,i)=>(i+1)+' · '+b.right+(b.left?' / '+b.left:'')).join('     →     ')
}
document.querySelectorAll('input,select').forEach(el=>el.onchange=refresh)
show(0);refresh()
