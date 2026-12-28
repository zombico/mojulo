function halt(){}
const tabs=[...document.querySelectorAll('.tabs button')]
const v=()=>variants[choice]
const trial=()=>v().observations.runs[+$('#side').value].pair
const visit=()=>visits[+$('#home').value]
const witness=()=>visit().first[+$('#first').value][+$('#road').value].pair
const last=()=>visit().timing.at(-2)
function reset(index=choice){
 choice=index
 const studying=choice===4
 $('#timing').open=studying
 $('#test').style.display=studying?'none':'flex'
 if(studying){
  tabs.forEach(b=>{b.classList.remove('active');b.setAttribute('aria-pressed',false)})
  const row=visit(),n=row.lastRescue
  g=games.landing;s={...g.start(),x:row.x,y:row.y};history=[]
  $('#land').disabled=$('#stay').disabled=!witness()
  $('#margin').textContent='With the landing rule, '+row.sides[+$('#first').value]+' of 2 roads allow the first comparison. After the stand drops, '+(n===0?'move immediately to rescue it.':'you can wait '+n+' more turn'+(n===1?'':'s')+' and still rescue it.')
  $('#explain').textContent='Try a closer start. You gain time to test the fork but start farther from the stand at the hut.'
  render()
  return
 }
 const {proposal:p,observations:m}=v()
 g=games[p.rule];s={...g.start(),x:p.x,y:p.y};history=[]
 tabs.forEach((b,i)=>{b.classList.toggle('active',i===choice);b.setAttribute('aria-pressed',i===choice)})
 const pair=trial()
 $('#arrive').disabled=$('#wait').disabled=$('#side').disabled=!pair
 $('#status').innerHTML='<b>'+m.bumped+'</b> false signals in <b>'+m.examined.toLocaleString('en-US')+'</b> listening trials'
 $('#explain').textContent=pair?'Try landing and waiting. Both leave you on the same tile at the same time. Which one draws the father?':'You cannot reach either side road before beat three. Choose “Move start” to begin one tile closer, or test the cliff on the second walk.'
 render()
}
function take(seq){
 reset()
 for(const a of seq){history.push(s);s=g.step(s,a)}
 render()
}
tabs.forEach((b,i)=>b.onclick=()=>reset(i))
$('#reset').onclick=()=>reset()
$('#side').onchange=()=>{reset();$('#side').blur()}
for(const key of ['arrive','wait']){
 $('#'+key).onclick=()=>{
  const route=trial()[key].route
  take(route)
  const names={U:'Up',L:'Left',R:'Right',D:'Down',W:'Wait'}
  $('#explain').textContent=[...route].map(c=>names[c]).join(' · ')+'  —  Tile ('+s.x+', '+s.y+') on beat '+s.t+'. Compare the other route, or keep playing.'
 }
}
$('#cliff').onclick=()=>{
 take((v().proposal.y===5?'UULL':'WULL').padEnd(16,'W'))
 $('#explain').textContent='Press ↑ into the cliff. Then Undo and Wait. Both keep you on the same tile. A real step to the left should draw the father, and you can finish with three waits.'
}
reset()

$('#timing').ontoggle=()=>{
 if($('#timing').open&&choice!==4)reset(4)
 else if(!$('#timing').open&&choice===4)reset(3)
}
for(const id of ['home','road','first'])$('#'+id).onchange=()=>{reset(4);$('#'+id).blur()}
for(const [button,kind] of [['land','arrive'],['stay','wait']]){
 $('#'+button).onclick=()=>{
  const path=witness()[kind].route
  take(path)
  $('#explain').textContent='Beat 3, tile ('+s.x+', '+s.y+'). Replay the other approach to the same square. Watch the father’s choice.'
 }
}
$('#drop').onclick=()=>{take('W'.repeat(6));$('#explain').textContent='The stand is at the hut. Walk down to it, lift with X, and bring it to a road end. Step onto that road on turn 17 and set the stand down by turn 20.'}
$('#latest').onclick=()=>{take('W'.repeat(last().waits));$('#explain').textContent='Either farewell is still possible. Try rescuing the stand from the hut, or watch a rescue and use Undo.'}
$('#late').onclick=()=>{take('W'.repeat(last().waits+1));$('#explain').textContent='One wait beyond the last chance. The search found no way to rescue the stand from here. Undo once to reopen the choice.'}
$('#rescue').onclick=()=>{
 const route=last().wins[+$('#road').value?1:-1].path
 take(route)
 $('#explain').textContent='A rescue from the last chance. Undo to take over. '+[...route].map(a=>({R:'→',U:'↑',L:'←',D:'↓',W:'·',X:'X'})[a]).join(' ')
}
