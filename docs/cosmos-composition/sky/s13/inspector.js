let destination=[...landing],trial=scenario('Removed'),recent=[]
roofRemoved=true
const stamp=new T.Mesh(new T.SphereGeometry(.055,14,10),new T.MeshBasicMaterial({color:0xffdf70}))
scene.add(stamp)
const mark=document.createElement('div');mark.id='mark';$('world').after(mark)
function placeLabel(){
 const p=stamp.position.clone().project(cam)
 mark.hidden=mode!==0||p.z>1||p.z<0||Math.abs(p.x)>.88||Math.abs(p.y)>.80||!cut
 mark.style.left=(p.x+1)*50+'%';mark.style.top=(1-p.y)*50+'%'
}
const descriptions={
 Intact:'Both panels are attached. The original crate sits on the upper shelf.',
 Removed:'This is the shared checkpoint. Two panels are detached and the original crate is still on the rack.',
 Moved:'The crate is now on the floor. All six face keys travel with it. The same local point still carries A17.',
 Replaced:'The new crate occupies the same floor position. All six face keys are new. A17 stays with the retired object.',
 Restored:'The original panels return to the checkpoint. Their 12 faces have the same keys. The crate remains on the rack.'}
function selectTrial(which,point=destination){
 let next
 try{next=scenario(which,point,mode===1?[eye.x,eye.z]:null)}catch(e){
 $('notice').textContent='Placement refused. '+e.message
 $('selection').textContent=$('notice').textContent;return false}
 destination=point.slice();trial=next;roofRemoved=next.model.panels==='removed'
 recent.push({case:which,destination,revision:next.model.physicalRevision,trace:next.trace})
 $('notice').textContent=''
 rebuild();ledger();ui();return true
}
function chooser(){
 $('dock').innerHTML=states.map((s,i)=>'<button class="'+(trial.which===s?'on':'')+'" onclick="app.selectTrial(\''+s+'\')"><span>0'+(i+1)+'</span>'+s+'</button>').join('')
}
function ledger(){
 const {trace:t,model:m,which:k}=trial,down=t.support==='floor'
 $('section').textContent=cut?'Show shell':'Cutaway'
 stamp.position.set(...(t.diff.samples[0]?.point||t.point));stamp.visible=Boolean(t.referenceToken)
 mark.textContent=t.referenceToken?'A17 · original':'New · unmarked'
 $('panel').innerHTML='<small>Case 0'+(states.indexOf(k)+1)+'　 /　 '+(roofRemoved?'Panels off':'Panels on')+'</small><h2>'+k+'</h2><div class=event>'+descriptions[k]+'</div><div class=row>Crate face keys<span>'+(t.diff.created.length?t.diff.created.length+' new':t.keys.length+' retained')+'</span></div><div class=row>Roof faces<span>'+(t.detached?'12 dormant':k==='Restored'?'12 restored':'12 active')+'</span></div><div class=row>Crate base<span>'+t.pose[1].toFixed(3)+' m</span></div><p class=note>A17 is a test mark on the top face. Select Moved and Replaced to compare the same pose.</p>'
 $('budget').innerHTML='<small>Available space　 /　 m²</small>'+[['Free floor in side bays',t.freeFloor],['Free rack surface',t.freeShelf],['Protected crossing',t.passage]].map(([n,v])=>'<div class=row>'+n+'<span>'+fmt(v)+'</span></div>').join('')+'<p>'+(down?'The floor spends 0.49 m². The rack recovers 0.49 m².':'The crate occupies 0.49 m² on the rack.')+'</p>'
 const ctx=$('plan').getContext('2d')
 ctx.setTransform(75,0,0,75,-109*75,-78*75)
 ctx.fillStyle='#e8ddca';ctx.fillRect(109,78,8,6)
 const cols={1:'#bc9166',3:'#9bc4b8',5:'#4f5852',6:'#bc512a',7:'#758495'}
 for(let a of m.reservations){ctx.fillStyle=cols[a.c];ctx.fillRect(a.x,a.z,a.w,a.d)}
 ctx.lineWidth=.018
 for(let i=0;i<4;i++){
  ctx.strokeStyle='#faf4df'
  if(!down||i>0)ctx.strokeRect(109.53,79.15+i,.7,.7)
  ctx.strokeRect(115.87,79.25+i,.5,.5)
 }
 ctx.font='bold .20px system-ui';ctx.fillStyle='#1a4b42';ctx.textAlign='center'
 ctx.fillText('STREET ↑',113,78.55);ctx.fillText('2 m clear',113,81);ctx.fillText('QUAY ↓',113,83.58)
 if(!down){ctx.fillStyle=cols[6];ctx.fillRect(109.53,79.15,.7,.7)}
 ctx.setLineDash([.059,.044]);ctx.strokeStyle='#8c3b29';ctx.lineWidth=.04
 if(!down)ctx.strokeRect(destination[0]-.35,destination[2]-.35,.70,.70)
 ctx.setLineDash([]);ctx.fillStyle='#fff6d6';ctx.fillText(t.referenceToken||'NEW',t.pose[0],t.pose[2]+.075)
 dirty=true
}
$('plan').onclick=e=>{
 const b=$('plan').getBoundingClientRect()
 let v=[+(109+8*(e.clientX-b.left)/b.width).toFixed(2),3.412,+(78+6*(e.clientY-b.top)/b.height).toFixed(2)]
 selectTrial(trial.which==='Replaced'?'Replaced':'Moved',v)}
$('standard').onclick=()=>selectTrial(trial.which,landing)
$('follow').onclick=()=>{
 let [x,y,z]=trial.trace.pose,s=x<113?1:-1
 mode=0;cut=true;orient([x+2.7*s,y+2.25,z+1.5],[x,y+.23,z]);stage(4);sync()}
function saveData(filename,value){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(value)],{type:'application/json'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
$('download').onclick=()=>saveData('Sky-S13-'+trial.which+'.json',trial.model)
$('save').onclick=()=>saveData('Sky-S13-Trace.json',{schema:'sky.branch-review/1',basis:'Independent selections. Each floor branch starts from Removed.',selected:trial.which,trace:trial.trace,history:recent})
