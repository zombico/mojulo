import {transport,frames} from '../../../../lib/graph/views/bio/transport.mjs';
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const {air=12,area=1,thickness=1,flow=.5,demand=.6,step=frames}=window.lessonState||{};
$('flow').value=flow;$('demand').value=demand;$('step').value=step;
const fmt=n=>(Math.abs(n)<.005?0:n).toFixed(2);
let settings,rows,timer;
function draw(row){
 const w=canvas.clientWidth,h=canvas.clientHeight,dp=Math.min(2,devicePixelRatio);
 canvas.width=w*dp;canvas.height=h*dp;
 ctx.scale(dp,dp);ctx.translate(0,h*.46);
 function oval(x,y,rx,ry,c){
  ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
 }
 function paint(x,y,r,stops){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g;
 }
 const R=Math.min(w*.122,h*.32),l=w*.152,r=w*.848;
 function path(a,b,value){
  ctx.lineWidth=2;ctx.strokeStyle=value===0?'#526478':'#9eefe3';
  if(value<0)[a,b]=[b,a];
  ctx.beginPath();ctx.setLineDash([3,4]);ctx.moveTo(a,0);ctx.lineTo(b,0);ctx.stroke();ctx.setLineDash([]);
  if(value===0)return;
  const phase=(row.step%6)/6;
  oval(a+(b-a)*phase,0,3.4,3.4,'#eafffd');
  const d=Math.sign(b-a);
  ctx.beginPath();ctx.moveTo(b-6*d,5);ctx.lineTo(b,0);ctx.lineTo(b-6*d,-5);ctx.stroke();
 }
 const prev=rows[Math.max(0,row.step-1)];
 path(l+R+4,w*.5-R-5,row.net-prev.net);
 path(w*.5+R+4,r-R-5,row.delivered-prev.delivered);
 for(let j=0;j<8;j++){
  const a=j*2.4,x=l+Math.cos(a)*R*.55,y=Math.sin(a)*R*.54;
  oval(x,y,R*.46,R*.45,paint(x-R*.12,y-R*.1,R*.62,['#afdae7','#4c97b6','#1d405e']));
 }
 oval(l,0,R*.48,R*.47,paint(l-R*.1,-R*.12,R*.56,['#d2f9ff','#5ea4c2','#37657e']));
 ctx.save();ctx.translate(w/2,0);ctx.rotate(-.32);ctx.scale(1,.73);
 oval(0,0,R,R,paint(0,0,R,['#651e35','#9c2737','#f05047','#ff8a69','#a62d46']));
 ctx.restore();
 oval(r,0,R,R*.94,paint(r-R*.24,-R*.36,R*1.32,['#a2dddd','#428f95','#1e4965']));
 for(let i=0;i<4;i++){
  const a=i*1.57+.62;
  ctx.save();ctx.translate(r+Math.cos(a)*R*.58,Math.sin(a)*R*.56);ctx.rotate(a+.58);
  oval(0,0,R*.27,R*.115,'#ffb48d');ctx.restore();
 }
 oval(r,0,R*.32,R*.32,paint(r,-.1*R,.4*R,['#ccb5e1','#735c96']));
 ctx.fillStyle='#eaf6ff';ctx.font='500 '+(w>480?14:12)+'px system-ui';ctx.textAlign='center';
 for(const [label,x] of [['Air',l],['Blood',w/2],['Tissue',r]])ctx.fillText(label,x,h*.49);
}
function plot(row){
 const graph=$('plot'),g=graph.getContext('2d');
 const w=graph.clientWidth,h=graph.clientHeight,dpr=Math.min(2,devicePixelRatio);
 graph.width=w*dpr;graph.height=h*dpr;g.scale(dpr,dpr);
 const top=Math.max(1,Math.ceil(Math.max(...rows.map(r=>Math.max(r.net,r.used,r.time*settings.demand)))));
 const base=Math.floor(Math.min(0,...rows.map(r=>r.net)));
 const X=i=>28+(w-38)*i/frames,Y=n=>9+(h-26)*(top-n)/(top-base);
 g.font='11px system-ui';g.fillStyle='#b5bfd6';
 for(const tick of new Set([base,0,top])){
  g.fillText(tick,1,Y(tick)+4);g.strokeStyle='#345068';g.beginPath();g.moveTo(X(0),Y(tick));g.lineTo(X(frames),Y(tick));g.stroke();
 }
 g.fillText('0',X(0),h-3);g.fillText('Step 40',w-49,h-3);
 for(const [value,color] of [[r=>r.net,'#fac592'],[r=>r.used,'#83dfd3'],[r=>r.time*settings.demand,'#b5bfd6']]){
  const demand=color==='#b5bfd6';
  g.lineWidth=demand?1.4:2.4;g.strokeStyle=color;g.setLineDash(demand?[4,4]:[]);
  g.beginPath();
  for(const r of rows){
   if(!demand&&r.step>row.step)break;
   g.lineTo(X(r.step),Y(value(r)));
  }
  g.stroke();
  if(!demand){g.fillStyle=color;g.beginPath();g.arc(X(row.step),Y(value(row)),3,0,Math.PI*2);g.fill()}
 }
}
function stop(){clearInterval(timer);timer=null;$('play').textContent=+$('step').value===frames?'Replay':'Play'}
function display(){
 const i=+$('step').value,row=rows[i];
 $('tick').value=i+' / '+frames;
 $('net').textContent=fmt(row.net);$('used').textContent=fmt(row.used);$('unmet').textContent=fmt(row.unmet);$('delivery').textContent=fmt(row.delivered);
 $('setup').textContent='Air '+air+' kPa · Area '+area+'× · Wall '+thickness+'× · Initial rate '+fmt(rows[0].rate)+'×';
 $('pools').textContent='Blood O₂ '+fmt(row.p)+' kPa · Bound '+fmt(row.bound)+' · Dissolved '+fmt(row.dissolved)+' · Tissue store '+fmt(row.tissue);
 $('balance').textContent='Start '+fmt(row.initial)+' + net ('+fmt(row.net)+') ≈ blood '+fmt(row.blood)+' + tissue '+fmt(row.tissue)+' + used '+fmt(row.used);
 $('reading').textContent='Step '+i+' · '+$('setup').textContent+' · Flow '+settings.flow+' · Demand '+settings.demand+' · Delivered '+fmt(row.delivered)+' · Unmet '+fmt(row.unmet)+' · '+$('pools').textContent+' · '+$('balance').textContent+' (model units)';
 if(parent!==window)parent.postMessage({study:'transport',state:{...settings,step:i},summary:'Step '+i+' · '+fmt(row.delivered)+' delivered · '+fmt(row.used)+' used · '+fmt(row.unmet)+' unmet (model units)'},'*');
 draw(row);plot(row);
}
function update(){
 stop();
 settings={air,area,thickness,flow:+$('flow').value,demand:+$('demand').value};
 rows=transport(settings);
 $('f').value=settings.flow.toFixed(2);$('d').value=settings.demand.toFixed(1);
 display();
}
$('step').oninput=()=>{stop();display()};
$('flow').oninput=$('demand').oninput=update;
$('play').onclick=()=>{
 if(timer){stop();return}
 if(+$('step').value===frames)$('step').value=0;
 display();$('play').textContent='Pause';
 timer=setInterval(()=>{$('step').stepUp();display();if(+$('step').value===frames)stop()},150);
};
$('reset').onclick=()=>{$('flow').value=.5;$('demand').value=.6;$('step').value=frames;update()};
$('csv').onclick=()=>{
 const data=rows.map(row=>({...settings,...row})),a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([[Object.keys(data[0]).join(','),...data.map(row=>Object.values(row).join(','))].join('\n')],{type:'text/csv'}));
 a.download='Oxygen-budget.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
};
window.onresize=display;update();
