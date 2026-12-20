let index=2,view=3,trial=layout(1),requested=0
const names=['Packing house',...briefs.map(b=>b.name)]
function visible(group){return group!=='outside'&&(group===0||group==='stair'||group===1&&view>=2||group===2&&view===3)}
function renderHall(){
 for(const f of trial.model.patches){
 const {group,name,category}=trial.meta[f.id]
 if(!visible(group))continue
 set(name.replace('ochre/04/',''),({cargo:1,deck:3,step:4,frame:0,support:7,cover:5})[category])
 color(trial.palettes[f.id]);const [a,b,c,d]=f.corners
 tri(a,b,c);if(d)tri(a,c,d)
 }}
const mark=document.createElement('div');mark.id='mark';$('world').after(mark)
const token=new T.Mesh(new T.SphereGeometry(.065,12,10),new T.MeshBasicMaterial({color:0xffdd70}))
scene.add(token)
function placeLabel(){
 const p=token.position.clone().project(cam)
 mark.hidden=!token.visible||mode!==0||p.z>1||p.z<0||Math.abs(p.x)>.84||Math.abs(p.y)>.77
 mark.style.left=(p.x+1)*50+'%';mark.style.top=(1-p.y)*50+'%'
}
function chooser(){
 $('dock').innerHTML=names.map((s,i)=>'<button class="'+(index===i?'on':'')+'" onclick="app.choose('+i+')"><span>0'+(i+1)+'</span>'+s+'</button>').join('')
}
function choose(i,side,opening){
 if(i)try{trial=layout(i-1,side,opening)}catch(e){$('message').textContent=e.message+' Previous plan retained.';return false}
 index=i;view=i?3:0;requested=i?trial.model.decision.requested:0
 $('message').textContent='';jump(i===3?4:3);return true
}
function selectView(i,reset=true){
 if(!index)return
 view=i;if(reset)jump(i===1?9:i===2?4:3)
}
function ledger(){
 const m=trial.model,d=m.decision,level=+(view>=2&&d.storeys===2),multi=!!(view&&m.stairs)
 const f=(view?m:oldHouse).patches.find(p=>p.id===A17)
 const item=m.assignments.find(q=>q.id+'/top'===A17)
 const point=f.origin.map((a,i)=>a+f.u[i]*.55+f.v[i]*.37)
 token.position.set(...point);token.visible=view===1
 mark.textContent='A17 · '+(item.rotationQuaternionXYZW[1]?'180°':'0°')
 $('title').textContent=names[index]
 $('goal').textContent=view?d.brief.goal:'The inherited warehouse, with 12 crates and four loaded trays. Select a brief below to transform it.'
 $('climb').disabled=$('up').disabled=$('top').disabled=!multi
 $('gnd').disabled=$('ext').disabled=$('mirror').disabled=$('save').disabled=!view
 $('places').options[6].disabled=$('places').options[7].disabled=!multi
 ;['gnd','top','ext'].forEach((n,i)=>$(n).classList.toggle('on',view===i+1))
 $('stats').innerHTML=view?'<b>'+d.feasible+' of '+d.attempts+' candidates fit</b><br>'+d.down+' ground crates · '+(12-d.down)+' upstairs<br>A17 · '+(item.rotationQuaternionXYZW[1]?'180° turn':'No turn')+' · same surface key':'Original 48 m² parcel · 12 m² crossing'
 $('void').hidden=index!==3
 $('sizes').innerHTML=[3.6,5.4,7.2,10.8].map(n=>'<button class="'+(n===requested?'on':'')+'" onclick="app.choose(3,'+d.side+','+n+')">'+n+' m²</button>').join('')
 $('reasons').innerHTML=view?Object.entries(d.rejects).map(([n,v])=>'<div class=row>'+n+'<span>'+v+'</span></div>').join('')+'<p>Counts show the first failing test for each rejected candidate.</p>':'The packing house is the control.'
 $('xyz').textContent='A17 world XYZ · '+point.map(n=>n.toFixed(3)).join(' / ')+' m'
 if(view){
  const runner=d.alternatives[0]
  const why=['','Keeping the table at street level selects the single hall in this family.','Six crates fit per shelf. A six–six split uses one shelf per floor and removes the imbalance penalty.','The smallest permitted opening meets the daylight request and keeps '+(48-4.14-d.voidWidth*3).toFixed(2)+' m² of gallery.'][index]
  $('reasons').innerHTML='<p>'+why+'</p><p>'+(runner?'Next option · '+runner.down+' crates downstairs, '+(runner.voidWidth*3).toFixed(1)+' m² opening. Cost '+runner.score.toFixed(1)+' versus '+d.score.toFixed(1)+' selected.':'Only one candidate passed.')+'</p>'+$('reasons').innerHTML
 }
 let g=$('plan').getContext('2d');g.setTransform(75,0,0,75,-8175,-5850)
 const rect=(x,z,w,h,c)=>{g.fillStyle=c;g.fillRect(x,z,w,h)}
 rect(109,78,8,6,'#e8ddc8')
 if(!level)rect(112,78,2,6,'#9fc3b4')
 if(m.well&&view){rect(...m.well,'#a57d54');for(let i=0;i<15;i++)rect(m.stairs.x-.53,m.stairs.end+i*.23,1.06,.023,'#fff2d8')}
 if(level&&m.voidRect)rect(...m.voidRect,'#48767b')
 for(let r of (view?m:oldHouse).reservations)if(view?r.level===level:r.c!==3)rect(r.x,r.z,r.w,r.d,r.name==='rack'?'#748783':'#775b47')
 if(view)for(let a of m.assignments.filter(a=>a.level===level)){
 let w=a.kind==='crate'?.7:.5;rect(a.to[0]-w/2,a.to[2]-w/2,w,w,a.id+'/top'===A17?'#bd532f':'#d0aa7a')}
 g.font='bold .22px system-ui';g.textAlign='center';g.fillStyle='#173b3a';g.fillText('STREET ↑',113,78.58);g.fillText('QUAY ↓',113,83.64)
 if(!level)g.fillText('2 m clear',113,81)
 else if(m.voidRect){g.fillStyle='white';g.fillText('Open',113,81)}
 const b=budget(m)[level]
 $('budget').innerHTML='<small>'+(level?'Upper deck':'Ground floor')+' · m²</small>'+(view?[['Floor surface',b.deck],['Protected passage',b.crossing],['Stair run',b.stairArea],['Structure + fittings',b.structures],['Unallocated floor',b.unallocated],['Usable support tops',b.boards],['Cargo footprint',b.items]]:[['Original floor',48],['Protected passage',12]]).filter(a=>a[1]>0).map(([n,v])=>'<div class=row>'+n+'<span>'+fmt(v)+'</span></div>').join('')
}
$('gnd').onclick=()=>selectView(1);$('top').onclick=()=>selectView(2);$('ext').onclick=()=>selectView(3)
$('mirror').onclick=()=>choose(index,-trial.model.decision.side,requested)
$('find').onclick=()=>{
 const a=trial.model.assignments.find(q=>q.id+'/top'===A17)
 if(index)view=1
 let [x,y,z]=index?a.to:[109.88,5.38,79.5]
 mode=0;cut=true;orient([x+(x>113?-2.8:2.8),y+1.8,z+1.35],[x,y+.3,z])
 rebuild();ledger();ui();sync();token.visible=true;mark.textContent='A17 · '+(index&&a.rotationQuaternionXYZW[1]?'180°':'0°');dirty=true}
function download(n,v){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(v)],{type:'application/json'}));a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
$('download').onclick=()=>download('Sky-S15-Physical.json',view?trial.model:oldHouse)
$('save').onclick=()=>download('Sky-S15-Transfer.json',{from:oldHouse.physicalRevision,to:trial.model.physicalRevision,assignments:trial.model.assignments,ledger:budget(trial.model),decision:trial.model.decision})
