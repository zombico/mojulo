const probeNames={passage:'Passage',shelfGap:'Shelf gap',crate:'Crate',coveredBench:'Fruit',clearBench:'Bench',quay:'Quay',street:'Street',frame:'Beam'}
let active='passage',model=null
const marker=new T.Group()
scene.add(marker)
function lineAt(x,z,y,upper,c){
 const line=new T.Mesh(new T.CylinderGeometry(.023,.023,Math.abs(upper-y),9),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.84}))
 line.position.set(x,(y+upper)/2,z);marker.add(line)
}
function chooser(){
 $('dock').innerHTML=Object.keys(probeNames).map(k=>'<button class="'+(k===active?'on':'')+'" onclick="app.inspect(\''+k+'\')">'+probeNames[k]+'</button>').join('')
}
function inspect(k){
 active=k;chooser()
 if(!model||model.modules!==bays||model.panels!==(roofRemoved?'removed':'intact'))model=physical({modules:bays,panels:roofRemoved?'removed':'intact'})
 const pt=model.probes[k],hits=column(model,pt),top=hits[0],p=model.patches.find(f=>f.id===top.id)
 for(let o of [...marker.children]){marker.remove(o);o.geometry.dispose();o.material.dispose()}
 const [x,z]=pt
 lineAt(x,z,top.height,14.5,0xed571d)
 lineAt(x,z,3.4,top.height,0x237981)
 for(let h of hits.filter(h=>h.up>0)){
 let dot=new T.Mesh(new T.SphereGeometry(h===top?.125:.07,12,10),new T.MeshBasicMaterial({color:h===top?0xe9511e:0x096965}))
 dot.position.set(x,h.height,z);marker.add(dot)}
 $('edit').textContent=roofRemoved?'Restore panels':'Remove panels'
 $('edit').classList.toggle('on',roofRemoved)
 $('section').textContent=cut?'Show shell':'Cutaway'
 $('panel').innerHTML='<small>Physical roof　 /　 '+(roofRemoved?'Removed':'Intact')+'</small><div class=rev>'+model.physicalRevision+'<br>'+model.patches.length.toLocaleString()+' patches · '+(cut?'Cutaway':'Full view')+'</div><hr><small>Vertical probe　 /　 '+probeNames[k]+'</small><h2>'+fmt(top.height)+' m</h2><div class=rev>'+top.id+'</div><p>First contact at X '+fmt(x)+' · Z '+fmt(z)+'. '+(cut&&!roofRemoved&&top.id.includes('/roof/')?'The hidden roof still blocks this column.':p.role==='occluder'?'This object blocks the column. Its material response is outside this test.':'Earth evaluates the material response.')+'</p><div class=stack>'+hits.filter(h=>h.up>1e-7).map(h=>'<div class=row><i style="background:'+(h===top?'#db5820':'#237981')+'"></i>'+h.id.replace('ochre/04/','')+'<span>'+h.height.toFixed(3)+'</span></div>').join('')+'</div><p class=note>Upward faces · metres above datum<br>Orange marks first contact. Teal marks surfaces below. The probe shows geometry only.</p>'
 dirty=true
}
$('edit').onclick=()=>{roofRemoved=!roofRemoved;rebuild();inspect(active)}
$('download').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(model)],{type:'application/json'}));a.download='Sky-S12-'+bays+'-'+model.panels+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
