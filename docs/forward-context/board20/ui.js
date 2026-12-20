const $=id=>document.getElementById(id);
let spec,desc,focusId,dirty,model;
const opts=(el,items)=>el.replaceChildren(...items.map((x,i)=>new Option(x,i)));
opts($('machine'),boards.map(b=>b.name));
function reset(keep=false){
 spec=boards[+$('machine').value];desc=structuredClone(spec.description);dirty=false;
 if(!keep)opts($('goal'),Object.keys(spec.goals));
 focusId=spec.synthetic?'snapshot/1':Object.keys(spec.cat.profiles).at(-1);
 draw();
}
function draw(){
 const cat=spec.cat,goal={core:cat.core,revision:cat.revision,...Object.values(spec.goals)[+$('goal').value]};
 model=board(cat,desc,goal,dirty?null:spec.record);
 const {plan,nodes,edges,proof}=model;
 const profiles=nodes.filter(n=>n.kind==='profile');
 const output=nodes.filter(n=>n.relevant&&['operation','fact','witness'].includes(n.kind));
 output.unshift({id:'goal:request',name:'Request',kind:'binding'});
 const W=820,H=110+Math.max(7,profiles.length,output.length)*59;
 const point=new Map();
 const on='#60e8c0',off='#557582',bad='#ff9c83',warm='#ffc090';
 const place=(a,x)=>a.forEach((n,i)=>point.set(n.id,{x,y:74+(i+.5)*(H-92)/a.length,n}));
 place(profiles,90);place(output,568);
 const svg=$('pcb');svg.setAttribute('viewBox','0 0 '+W+' '+H);
 let s='<defs><pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r=".85" fill="#527376" opacity=".5"/></pattern></defs><rect width="100%" height="100%" fill="url(#dots)"/>';
 function text(x,y,t,c='#a3bfc5',size=13){return '<text x="'+x+'" y="'+y+'" style="fill:'+c+';font-size:'+size+'px">'+t+'</text>'}
 s+=text(90,43,'01   PROFILE SOCKETS')+text(359,43,'02   BUS')+text(568,43,'03   REQUEST');
 const traces=[];
 let left=0,right=0,middle=0;
 for(const e of edges){
  const a=point.get(e.from),b=point.get(e.to);if(!a||!b)continue;
  const both=a.x===b.x;
  let x=a.x+(a.x===90&&both?0:180),z=b.x+(b.x===568&&both?180:0);
  let m=both?(a.x===90?74-10*(left++%6):760+9*(right++%6)):300+(middle++*37)%236;
  const missing=a.n.installed===false||b.n.installed===false;
  const active=plan.ok&&(a.n.kind!=='profile'||a.n.selected)&&(b.n.kind!=='profile'||b.n.selected);
  const c=missing?bad:active?on:off;
  const d='M'+x+' '+a.y+' H'+m+' V'+b.y+' H'+z;
  traces.push([active,'<g><title>'+a.n.name+' → '+b.n.name+' · '+e.role+'</title><path d="'+d+'" stroke="'+c+'" fill="none" stroke-width="'+(active?2.6:1.3)+'" '+(missing?'stroke-dasharray="4 5"':'')+'/><circle cx="'+m+'" cy="'+b.y+'" r="3.4" fill="#12272b" stroke="'+c+'"/><path d="M'+z+' '+b.y+' l'+(m<z?-8:8)+' -4 v8Z" fill="'+c+'"/></g>']);
 }
 s+=traces.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('');
 for(const {x,y,n} of point.values()){
  const prof=n.kind==='profile',c=prof?(n.selected?on:n.installed?'#96aeba':bad):warm;
  const focus=prof&&n.name===focusId;
  s+='<g '+(prof?'role="button" tabindex="0" data-id="'+n.name+'" aria-label="Inspect '+n.name+'"':'')+'><title>'+n.name+'</title>';
  for(let j=-1;j<=1;j++)for(const side of [x-4,x+180])s+='<rect x="'+side+'" y="'+(y+j*11-2)+'" width="4" height="4" fill="'+c+'"/>';
  s+='<rect x="'+x+'" y="'+(y-21)+'" width="180" height="42" rx="6" fill="'+(n.selected?'#124941':prof?'#13252f':'#292a29')+'" stroke="'+(focus?'white':c)+'" stroke-width="'+(focus?2.6:1)+'"/>';
  s+=text(x+12,y+5,(prof?(n.installed?n.selected?'● ':'○ ':'× '):'')+n.name,c,n.name.length>14?12:15)+'</g>';
 }
 svg.innerHTML=s;
 for(const el of svg.querySelectorAll('[data-id]')){
  el.onclick=()=>{focusId=el.dataset.id;draw()};
  el.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();el.onclick();svg.querySelector('[data-id="'+focusId+'"]').focus()}};
 }
 const selected=profiles.find(n=>n.name===focusId);
 $('status').textContent=plan.ok?'Binding ready · '+plan.bind.profiles.length+' profiles':'Blocked · '+plan.error;
 $('status').className=plan.ok?'good':'bad';
 $('stats').textContent=desc.value.profiles.length+' / '+profiles.length+' installed · '+edges.length+' graph edges';
 $('kind').textContent=(spec.synthetic?'Synthetic':dirty?'Modified':'Archived')+'  /  '+cat.revision;
 $('name').textContent=focusId;
 const list=a=>a.map(x=>'<span class="chip">'+x+'</span>').join('')||'None';
 $('inspect').innerHTML='Provides<br>'+list(selected.provides)+'<p>Requires<br>'+list(selected.requires)+'</p>';
 const consumers=edges.filter(e=>e.from===selected.id&&e.role==='requires').map(e=>e.to.split(':')[1]);
 if(consumers.length)$('inspect').innerHTML+='<p>Required by<br>'+list(consumers)+'</p>';
 if(selected.excludes?.length)$('inspect').innerHTML+='<p>Does not establish<br>'+list(selected.excludes)+'</p>';
 $('toggle').textContent=(selected.installed?'Remove ':'Install ')+focusId;
 $('route').innerHTML=plan.ok?list(plan.bind.profiles):'<span class="bad">'+(Array.isArray(plan.detail)?plan.detail.join(' → '):plan.detail.fact||JSON.stringify(plan.detail))+'</span>';
 $('proof').textContent=proof.state==='unverified'?'Unverified · No matching test attached.':'Study 19 · '+proof.instance+' · '+proof.state;
 $('proof').className=proof.state==='failed'?'bad':proof.state==='passed'?'good':'';
 $('tip').textContent=spec.synthetic?(Object.keys(spec.goals)[+$('goal').value]==='History + receipt'?'Try removing snapshot/1, then signer/1, then audit/1. Reset to restore the original route.':'Select any supplier and remove it to test the remaining routes. Changes are simulated.'):dirty?'Simulation only. Reset the machine to reload archived evidence.':'These wires show prerequisites. A binding can succeed even when the witness fails. Changes are simulated.';
 $('raw').textContent=JSON.stringify(model,null,2);
}
$('toggle').onclick=()=>{
 const ids=new Set(desc.value.profiles);if(!ids.delete(focusId))ids.add(focusId);
 desc.value.profiles=Object.keys(spec.cat.profiles).filter(id=>ids.has(id));dirty=true;draw();
};
$('machine').onchange=()=>reset();$('goal').onchange=draw;$('reset').onclick=()=>reset(true);
$('save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('raw').textContent],{type:'application/json'}));a.download='Mojulo-Board.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
reset();
