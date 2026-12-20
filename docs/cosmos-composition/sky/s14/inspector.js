let view=2,trial=layout(),planLevel=1
const names=['Packing house','Ground cut','Gallery cut','Full hall']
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
 $('dock').innerHTML=names.map((s,i)=>'<button class="'+(view===i?'on':'')+'" onclick="app.selectView('+i+')"><span>0'+(i+1)+'</span>'+s+'</button>').join('')
 $('help').textContent=''
}
function selectView(i,reset=true){
 view=i;planLevel=i===2?1:0
 if(reset)jump(i===1?9:i===2?4:3)
}
function ledger(){
 let {model:m,capacity:n}=trial
 const f=(view?m:oldHouse).patches.find(p=>p.id===A17)
 const item=m.assignments.find(q=>q.id+'/top'===A17)
 const point=f.origin.map((a,i)=>a+f.u[i]*.55+f.v[i]*.37)
 token.position.set(...point);token.visible=!!view&&visible(item.level)&&view!==3&&!(view===2&&item.level===0)
 mark.textContent='A17 · '+(item.level?'gallery':'ground')
 $('lo').textContent=view?n:12;$('hi').textContent=view?12-n:0;$('modules').disabled=!view
 $('status').innerHTML=view?'<b>12 crates · 4 loaded trays · 36 fruit</b><br>All 52 objects retained. The two openings still connect the quay and the street.':'The original 48 m² warehouse. All cargo is on one floor. Select a hall view to transform it.'
 $('flash').textContent=view?'Slide to redistribute crates. A17 is '+(item.level?'upstairs.':'downstairs.'):'A17 starts on the top west shelf.'
 $('planbar').children[1].disabled=!view
 if(!view)planLevel=0
 plan()
}
function plan(){
 const g=$('plan').getContext('2d');g.setTransform(75,0,0,75,-8175,-5850)
 function rect(x,z,w,d,c){g.fillStyle=c;g.fillRect(x,z,w,d)}
 rect(109,78,8,6,'#e5dac6')
 const up=planLevel===1,model=trial.model
 if(!up)rect(112,78,2,6,'#8ec3b4')
 if(view){
 rect(...well,up?'#244440':'#c89657')
 for(let j=0;j<15;j++)rect(109.5,stair.end+j*stair.d,1.1,.025,'#eee3c8')
 for(let r of model.reservations.filter(a=>a.level===planLevel))rect(r.x,r.z,r.w,r.d,r.name==='rack'?'#6e8282':r.name==='pack table'?'#bc8958':'#704c3c')
 for(let a of model.assignments.filter(a=>a.level===planLevel)){
 let w=a.kind==='crate'?.7:.5;rect(a.to[0]-w/2,a.to[2]-w/2,w,w,a.id+'/top'===A17?'#ba502c':'#dbc29c')}
 }else for(let r of oldHouse.reservations)if(r.c!==3)rect(r.x,r.z,r.w,r.d,'#987b5d')
 g.font='bold .21px system-ui';g.textAlign='center';g.fillStyle='#294940';g.fillText('STREET ↑',113,78.58);g.fillText('QUAY ↓',113,83.64);if(!up)g.fillText('2 m clear',113,81)
 if(view){g.fillStyle=up?'#fcf7ec':'#422b1d';g.fillText('↑',110.05,81.09)}
 $('p0').classList.toggle('on',!up);$('p1').classList.toggle('on',up)
 if(view&&up){
  g.fillStyle='#153d3a';g.font='bold .19px system-ui';g.fillText('LANDING',110.06,78.64)
 }
 const b=budget(model)[planLevel]
 const rows=view?[[up?'Deck after opening':'Original footprint',b.deck],['Through route',b.crossing],['Stair footprint',b.stairArea],['Structure + fittings',b.structures],['Unallocated floor',b.unallocated],['Shelf and table tops',b.boards],['Cargo on supports',b.items]]:[['Original footprint',48],['Through route',12],['Walls',4.1904],['Rack and bench',8],['Unallocated floor',23.8096]]
 $('budget').innerHTML='<small>'+(up?'Gallery · opening 4.14 m²':'Ground · 8 × 6 m')+'</small>'+rows.filter(r=>r[1]>0).map(([a,b])=>'<div class=row>'+a+'<span>'+fmt(b)+' m²</span></div>').join('')+(view?'<p>Orange marks A17 on its floor. The plan shows footprints, including stacks.</p>':'')
}
$('p0').onclick=()=>{planLevel=0;plan()}
$('p1').onclick=()=>{planLevel=1;plan()}
$('modules').oninput=e=>{
 const before=trial
 trial=layout(+e.target.value)
 if(mode===1&&!valid(eye.x,eye.z)){trial=before;e.target.value=before.capacity;$('flash').textContent='This rack would overlap your position. Move into the centre aisle first.';return}
 if(mode===0){view=trial.capacity?1:2;planLevel=view-1}
 rebuild();ledger();ui()
}
$('find').onclick=()=>{
 const a=trial.model.assignments.find(q=>q.id+'/top'===A17)
 if(view){view=a.level+1;planLevel=a.level}
 let [x,y,z]=view?a.to:[109.88,5.38,79.5]
 mode=0;cut=true;orient([x+(view?-3:3),y+1.85,z+1.7],[x,y+.3,z]);rebuild();ledger();ui();sync()
 token.visible=true;dirty=true}
function download(n,v){let a=document.createElement('a');a.download=n;a.href=URL.createObjectURL(new Blob([JSON.stringify(v)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
$('download').onclick=()=>download('Sky-S14-Physical.json',view?trial.model:oldHouse)
$('save').onclick=()=>download('Sky-S14-Transfer.json',{from:oldHouse.physicalRevision,to:trial.model.physicalRevision,assignments:trial.model.assignments,ledger:budget(trial.model),stair,profile:RULE})
