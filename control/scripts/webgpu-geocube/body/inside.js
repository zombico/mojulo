// A separate print queue for each part. Keep the joint frame shared.
const parts=[],systems=[],P=['#ecd8b3','#ef995c','#ff8461','#db6b42','#8cd5c7','#ffbc7c','#eb955a','#f96649','#5ab9ff','#83ffd1','#db8361'];
function part(name,build){
 const start=count;build();parts.push({name,start,end:count});
}
parts.push({name:'Bones',start:0,end:first});
layer=0;joint=0;
part('Marrow',()=>{for(const side of ['L','R']){
 for(const [a,b] of [['shoulder','elbow'],['hip','knee'],['knee','ankle']])tube([mix(J[a+side],J[b+side],.12),mix(J[a+side],J[b+side],.88)],8,10);
}});
part('Heart',()=>form([[1242,58,69,3,3],[1284,33,51,46,41],[1331,15,46,56,48],[1363,15,42,34,26],[1368,14,41,4,6]],3,{groove:.35}));
part('Lungs',()=>{for(const s of [-1,1])form([[1186,s*91,-21,16,18],[1206,s*87,-20,63,75],[1301,s*92,-17,63,86],[1390,s*89,-19,45,61],[1426,s*82,-21,5,9]],4,{groove:.26})});
part('Kidneys',()=>{for(const s of [-1,1])oval([s*69,1102+s*11,-51],32,56,23,7)});
part('Liver',()=>form([[1080,-92,28,4,4],[1121,-66,25,63,58],[1161,-38,23,104,63],[1194,-34,15,84,44],[1205,-45,13,17,7]],11));
part('Brain',()=>{for(const s of [-1,1])oval([s*32,1715,-6],39,56,73,5,{groove:.29})});
for(const name of ['Arteries','Veins','Lymph'])parts.push({name});
parts.push({name:'Muscle',start:cut[1],end:cut[2]});
let handed=1;
function grow(){
 systems.length=0;
 for(let id=7;id<=9;id++){
  const paths=[],nodes=[],lymph=id===9,off=(id-8)*14;
  systems.push({paths,nodes,id});
  function branch(ps,width,start,duration){
   paths.push({ps,width,start,duration});
  }
  const root=lymph?[60,1440,16]:[20,1324,57],pelvis=[off,960,18],neck=[off,1440,21];
  branch([root,neck],7,0,.1);
  branch([lymph?neck:root,[off,1230,23],[off,1090,25],pelvis],lymph?4:8,0,.24);
  for(const s of [-1,1]){
   const side=s<0?'L':'R',index=s<0?0:2;
   const head=[s*32+off,lymph?1585:1652,-4];
   branch([neck,[s*29+off,1515,15],head],4,.12,.21);
   if(!lymph)for(let k=0;k<11;k++){
    const a=k*2.4;
    branch([head,[s*39,1692,25*sin(a)],[s*(36+30*cos(a)),1751+23*sin(a),50*sin(a)]],1.8,.33,.23);
   }
   for(let k=0;k<8;k++){
    const y=1005+k*49+11*sin(k*7+id+s),w=68+37*sin(1.87*k+id*.37),z=26+36*sin(k*.8+id);
    const o=mix(pelvis,[off,1230,23],(y-960)/270);
    const base=y<1230?o:mix([off,1230,23],lymph?neck:root,min(1,(y-1230)/(lymph?210:94)));
    const end=[s*w,y+39*sin(k*4+id),z];
    const angle=handed*s*(k+id);
    branch([base,add(mix(base,end,.47),[0,17*sin(angle),12*cos(angle)]),end],3.1,.26,.24);
    function fork(p,a,r,d){
     for(const sign of [-1,1]){
      const f=a+sign*(.54+.39*sin(k+sign*d+id));
      const tip=add(p,[s*r*cos(f),r*sin(f),r*.64*sin(f+angle)]);
      branch([p,add(mix(p,tip,.58),[3*sin(a),4*cos(f),0]),tip],d*.79,.5+(3-d)*.064,.064);
      if(d>1)fork(tip,f,r*.61,d-1);
     }
    }
    fork(end,1.44*sin(angle),31,3);
   }
   for(let limb=0;limb<2;limb++){
    const b=index+4*limb,near=J[(limb?'hip':'shoulder')+side],mid=J[(limb?'knee':'elbow')+side],far=J[(limb?'ankle':'wrist')+side];
    const anchor=limb?pelvis:neck;
    const hub=mix(anchor,near,.77);hub[1]-=limb?9:36;
    branch([anchor,hub,near],5,.23,.09);
    if(lymph)for(const center of [hub,[s*34,1516,17]])for(let l=0;l<7;l++)nodes.push(add(center,[17*sin(l*4),12*(l-3),13*cos(l*4)]));
    for(let n=0;n<2;n++){
     const a=n?mid:near,d=n?far:mid,field=F[b+n],start=.32+.27*n;
     const ps=field.paths[0].map((v,i)=>{
      const u=i/(field.paths[0].length-1),axis=mix(a,d,u),delta=sub(v,axis),f=(id-7)*T/3;
      const dx=delta[0],dz=delta[2]*handed;
      return add(axis,[.77*(dx*cos(f)-dz*sin(f)),0,.77*(dx*sin(f)+dz*cos(f))]);
     });
     branch(ps,lymph?3.1:4.6,start,.27);
     for(let k=2;k<ps.length-1;k+=2){
      const u=k/(ps.length-1),p=ps[k],ang=handed*(field.twist*T*u+k*1.87)+id*2;
      const rad=(limb?1.32:1)*(n?24:35)*(.57+.43*sin(u*PI));
      const tip=add(p,[rad*cos(ang),-21-14*sin(k),rad*sin(ang)]),when=start+u*.27;
      branch([p,mix(p,tip,.45),tip],1.95,when,.055);
      for(const sign of [-1,1]){
       const q=ang+sign*.96;
       branch([tip,add(tip,[rad*.59*cos(q),-19,rad*.59*sin(q)])],.97,when+.055,.055);
      }
     }
    }
    for(let k=-2;k<=2;k++)branch([far,add(far,[k*12,-56,limb?81:0]),add(far,[k*17,limb?-62:-132+abs(k)*10,limb?139:9])],1.6,.86,.14);
   }
  }
 }
}
grow();
const chips=document.createElement('section');
chips.style.cssText='position:absolute;left:5.5%;top:55%;width:31%;display:flex;flex-wrap:wrap;gap:.29cqw';
document.querySelector('main').append(chips);
const chosen=new Set(),labels=['Frame','Organs','Blood','Lymph','Together'];
const groups=[[0,1],[0,2,3,4,5,6],[2,7,8],[9],[0,1,2,3,4,5,6,7,8,9,10]];
const copy=['The bones set the axes. Gold marks marrow inside the long bones.','Each organ has its own shape and place. Tap a part below to add or remove it.','Red and blue branches share the limb axes. Reverse their winding and watch the smaller branches move.','Mint branches meet clusters of nodes. The print order shows construction, not fluid flow.','Compare the networks on one frame. Tap any part to remove it, or use Solo to study one at a time.'];
let stage=-1,solo=false,time=0,go=false,prev=performance.now(),progress=0;
const ctrl=(name,fn)=>{const b=document.createElement('button');b.textContent=name;b.onclick=fn;b.style.cssText='font:1.05cqw Arial;padding:.43cqw .55cqw;border:1px solid #53717a;border-radius:.3cqw';chips.append(b);return b};
const buttons=parts.map(({name},i)=>ctrl(name,()=>{
 go=false;if(solo)chosen.clear();if(chosen.has(i))chosen.delete(i);else chosen.add(i);progress=1;draw();
}));
const one=ctrl('Solo',()=>{solo=!solo;one.textContent=solo?'Solo ✓':'Solo';if(solo){const id=[...chosen].at(-1)??0;chosen.clear();chosen.add(id)}go=false;progress=1;draw()});
const flip=ctrl('Reverse twist',()=>{handed*=-1;grow();flip.textContent=handed===1?'Reverse twist':'Restore twist';draw()});
document.querySelector('h1').textContent='Within';
document.querySelector('aside p').textContent='Eleven layers on one frame.';
document.querySelector('hr').style.margin='1.1cqw 0';
$('help').textContent='DRAG TO TURN   ·   ARTISTIC ANATOMY';
document.querySelector('header span').textContent='FORM & MOTION   /   EXHIBIT 08';
function draw(){
 $('scrub').value=time;$('clock').textContent=time.toFixed(1)+' / 24 s';$('play').textContent=go?'Pause':time===24?'Replay':'Play';
 buttons.forEach((b,i)=>{b.style.color=chosen.has(i)?'#081920':P[i];b.style.background=chosen.has(i)?P[i]:'none'});
 const networks=systems.filter(o=>chosen.has(o.id));
 const yaw=turn+(auto?.24*sin(time*.32)-.19:0),C=cos(yaw),S=sin(yaw),sc=.358*mag;
 const project=([x,y,z])=>[935+sc*(C*x+S*z),697+(mag-1)*644-y*sc];
 const selected=Array.from(chosen).filter(i=>parts[i].end).sort((a,b)=>a-b);
 paint(time,selected,progress,parts,chosen);
 ctx.save();ctx.beginPath();ctx.rect(528,0,W,H);ctx.clip();ctx.lineCap='round';ctx.lineJoin='round';
 for(const {paths,nodes,id} of networks){
  ctx.strokeStyle=ctx.fillStyle=P[id];
  for(const {ps,width,start,duration} of paths){
   const n=cl((progress-start)/duration)*(ps.length-1);if(n<=0)continue;
   ctx.globalAlpha=width<2?.76:.98;
   ctx.beginPath();ctx.moveTo(...project(ps[0]));
   for(let i=1;i<=n;i++)ctx.lineTo(...project(ps[i]));
   if(n%1)ctx.lineTo(...project(mix(ps[floor(n)],ps[floor(n)+1],n%1)));
   ctx.lineWidth=max(1,width*sc*1.7);ctx.stroke();
   if(n<ps.length-1){ctx.fillStyle='#fff6bd';ctx.beginPath();ctx.arc(...project(mix(ps[floor(n)],ps[floor(n)+1],n%1)),2.5,0,T);ctx.fill();ctx.fillStyle=P[id]}
  }
  if(progress>.32)for(const p of nodes){ctx.globalAlpha=.85;ctx.beginPath();ctx.moveTo(...project(p));ctx.lineTo(...project(nodes[Math.floor(nodes.indexOf(p)/7)*7+3]));ctx.lineWidth=1.3;ctx.stroke();ctx.beginPath();ctx.arc(...project(p),sc*9,0,T);ctx.fill()}
 }
 ctx.restore();
}
function seek(v,play=false,force=false){
 time=min(24,max(0,v));go=play;const k=min(4,floor(time/4.8));
 if(k!==stage||force){
  stage=k;chosen.clear();groups[k].forEach(n=>chosen.add(n));solo=false;one.textContent='Solo';
  $('tag').textContent='0'+(k+1)+' / 05     ·     PARTS OF THE BODY';
  $('heading').textContent=labels[k];$('words').textContent=copy[k];
  Array.from($('stops').children).forEach((b,i)=>b.classList.toggle('on',i===k));
 }
 progress=cl((time-4.8*k)/3.5);draw()
}
labels.forEach((label,i)=>{const b=document.createElement('button');b.innerHTML='<i>0'+(i+1)+'</i>'+label;b.onclick=()=>seek(4.8*i+4.45,false,true);$('stops').append(b)});
$('scrub').oninput=e=>seek(+e.target.value);
$('play').onclick=()=>{prev=performance.now();seek(time===24?0:time,!go)};
$('restart').onclick=()=>{prev=performance.now();mag=1;turn=0;auto=true;seek(0,true,true)};
$('reset').onclick=()=>{mag=1;turn=0;auto=false;draw()};
$('zoom').onclick=()=>{mag=mag===1?2.23:1;draw()};
let drag=null;
art.onpointerdown=e=>{drag=e.clientX;art.setPointerCapture(e.pointerId)};
art.onpointermove=e=>{if(drag!==null){turn+=(e.clientX-drag)*8/art.clientWidth;drag=e.clientX;draw()}};
art.onlostpointercapture=()=>drag=null;
art.onwheel=e=>{e.preventDefault();mag=min(2.4,max(1,mag-e.deltaY*.002));draw()};
document.onpointerdown=()=>send('tour-touch');
window.addEventListener('message',e=>{if(e.source!==parent)return;if(e.data?.moj==='tour-play')seek(0,true,true);if(e.data?.moj==='tour-stop')go=false});
function tick(now){if(go){seek(time+max(0,now-prev)/1000,true);if(time===24){go=false;draw();send('tour-end')}}prev=now;requestAnimationFrame(tick)}
window.exhibit={seek,parts,systems};seek(.5,!params.has('still'));prev=performance.now();send('tour-ready');requestAnimationFrame(tick);
