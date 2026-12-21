// Loaded inside the board only. Recorded steps are ordered aggregates, never a clock.
let recIndex=0, cursor=-1, timer=null
function stopPlayback(){
  clearInterval(timer)
  timer=null
  $('#play').textContent='Play'
}
function selectRec(i,step=-1){
  stopPlayback()
  recIndex=i
  $('#record').value=i
  display(step)
}
function focusChip(i){
  stopPlayback()
  if(i<0)return display(-1)
  const seq=records[recIndex].events
  const steps=seq.map((e,k)=>operations[e.op][0]===i?k:-1).filter(k=>k>=0)
  if(!steps.length){
    $('#pick').value=i
    $('#guide').textContent=names[i]+' has no instrumented operation in this recording. Open PCB for its proposed role.'
    return
  }
  display(steps.find(k=>k>cursor)??steps[0])
}
function display(at){
  cursor=at
  const r=records[recIndex], e=r.events[at], meta=e&&operations[e.op], counts={}
  const focus=meta?meta[0]:-1
  for(const {op} of r.events){let i=operations[op][0];counts[i]=(counts[i]||0)+1}
  board({focus,counts,rev:'R'+r.revision})
  parent.report(['execution',recIndex+1,...(e?[at+1]:[])])
  $('#pick').value=focus
  $('#pick').options[0].textContent='Recording overview'
  $('#timeline').innerHTML=r.events.map(({op,count},j)=>{
    const [i,label]=operations[op]
    return '<button class="'+(j===at?'on':'')+'" onclick="stopPlayback();display('+j+')"><span style="color:'+M[i][1]+'">'+(j+1)+'　'+names[i]+'</span>'+label+' × '+count+'</button>'
  }).join('')
  const failed=r.case==='abort',narrow=r.case==='narrow'
  const note=failed?'A forced journal failure cancelled every staged write. Revision 2 remains authoritative.':
    narrow?'The rule keeps the seed and both approved probes but omits East arch and East gate. It executes faithfully and still fails the creator check.':
    r.revision===10?'A new authority repeats an earlier commission. Every lookup returned a cached value.':
    r.revision===7?'The escort expired. The welcome returned at both gates while their passage duty remained active.':
    r.revision===12?'No affected rows. The revision committed without looking up a single decision.':
    'Only affected decisions enter the lookup. Full verification runs separately after the transaction.'
  $('#guide').textContent=meta?meta[3]:note
  const metrics=(pairs)=>'<div class=meters>'+pairs.map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>'
  const verdict=r.parity.length?'Diverged':failed?'Rolled back':r.wrong.length?'Intent mismatch':'Matched replay'
  let html='<div class=bar><small>'+(r.case==='normal'?'REVISION '+r.revision:'CONTROL · R'+r.revision)+'</small><span style="color:'+(failed||narrow?'#ff9880':mint)+'">'+verdict+'</span></div><h2>'+r.title+'</h2>'
  if(meta)html+='<article class=field><small>'+names[focus]+'　/　 '+(at+1)+' OF '+r.events.length+'</small><h3>'+meta[1]+' × '+e.count+'</h3><span>'+meta[2]+'</span></article>'
  else html+='<p>'+note+'</p>'
  html+=metrics([['LOOKUPS',r.lookups],['HITS',r.hits??'—'],['EVALUATED',r.evaluated]])
  html+=field('PUBLICATION　 /　 HEAD '+r.head,r.writes+' staged · '+r.changed.length+' changed after commit'+(failed?' · cache writes discarded':''))
  html+=field('ACTIVE AT HEAD',r.active.join(' · ')+(r.expired.length?'<br>Expired · '+r.expired.join(', '):''))
  html+=field('AFTER TRANSACTION　 /　 400 ROWS',r.parity.length+' full replay differences · '+r.deviation.length+' differences from the intended program')
  html+=metrics([['CORRECT',400-r.unresolved-r.wrong.length],['WRONG',r.wrong.length],['OPEN',r.unresolved]])
  html+=field('CREATOR CHECK',r.menuErrors+' menu or passage errors'+(narrow?'<br>3 of 3 sampled approvals matched.':''))
  if(r.wrong.length)html+='<details open><summary>Wrong choices by site and step</summary><div>'+r.wrong.join(' · ')+'</div></details>'
  if(r.issued)html+='<details><summary>Submitted instruction</summary><div id=policy></div></details>'
  if(r.changed.length)html+='<details><summary>Inspect '+r.changed.length+' changed decisions</summary><p>Site and time · menu / passage / accent</p><div id=diff></div></details>'
  $('#panel').innerHTML=html
  if(r.issued)$('#policy').textContent=JSON.stringify(r.issued)
  if(r.changed.length)$('#diff').textContent=r.changed.map(([id,x,y])=>id+'　'+x.join('/')+' → '+y.join('/')).join('\n')
  if(r.changed.length)$('#diff').style.whiteSpace='pre-wrap'
}
function initRecording(i,num){
  $('header small').textContent='ALPHA 4N　 /　 EXECUTION REPLAY'
  $('#controls').innerHTML='<select id=record aria-label="Recording"></select><button id=back>←</button><button id=play>Play</button><button id=forward>→</button><button id=overview>Overview</button>'
  records.forEach((r,j)=>$('#record').add(new Option((j+1)+' · '+r.title,j)))
  $('#record').onchange=e=>selectRec(+e.target.value)
  $('#overview').onclick=()=>selectRec(recIndex)
  $('#forward').onclick=()=>selectRec(recIndex,(cursor+1)%records[recIndex].events.length)
  $('#back').onclick=()=>selectRec(recIndex,cursor<=0?records[recIndex].events.length-1:cursor-1)
  $('#play').onclick=()=>{
    if(timer)return stopPlayback()
    if(cursor===records[recIndex].events.length-1)cursor=-1
    $('#play').textContent='Pause'
    display(cursor+1)
    timer=setInterval(()=>{
      if(cursor===records[recIndex].events.length-1)return stopPlayback()
      display(cursor+1)
    },1050)
  }
  $('#pick').onchange=e=>focusChip(+e.target.value)
  $('#legend').textContent='Bright chips have recorded steps. Click a chip to cycle through its operations. Dim chips have no recorded work here.'
  $('#strip').replaceWith(Object.assign(document.createElement('div'),{id:'timeline'}))
  $('footer').textContent='Recorded SQLite operations and Python calls, mapped to logical responsibilities. Workbench checks run after the transaction. Playback shows order, not elapsed time. The model decisions are saved instructions. No live model, renderer or physical simulation ran. Switch to PCB for the proposed wiring.'
  selectRec(i-1,num?num-1:-1)
}
