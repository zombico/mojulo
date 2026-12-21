import { reach } from './reach.mjs';
import { newBrush, brushLevel, dipBrush, dragBrush, paperGrain, finishPainting, paint2D, readInk, STOCKS } from '../../lib/graph/paint-2d/index.js';

const el=id=>document.getElementById(id);
const canvas=el('work').querySelector('canvas');
const paper={seed:38,wear:.25,stock:'laid'}, ink=readInk({medium:'carbon',exposure:.1});
const initial=()=>newBrush({capacity:24000});
const cards=[...document.querySelectorAll('article')];
const pct=value=>(100*value).toFixed(1)+'%';
function meter(b){
  const {remaining,capacity,active}=brushLevel(b);
  el('reading').textContent=active+' of '+b.limits.length+' bristles charged  ·  '+pct(remaining/capacity)+' left';
  el('levels').replaceChildren(...b.limits.map((v,i)=>{
    const bar=document.createElement('i'), fill=document.createElement('span');
    if(b.pigment[i]>0)fill.style.minHeight='3px';
    fill.style.height=pct(b.pigment[i]/v);
    bar.title='Tip '+(i+1)+' · '+fill.style.height;
    bar.append(fill);
    return bar;
  }));
}
function paint(target,rgb){
  const ctx=target.getContext('2d'), frame=ctx.createImageData(target.width,target.height);
  for(let i=0;i<frame.data.length/4;i++){
    frame.data[4*i]=rgb[3*i];frame.data[4*i+1]=rgb[3*i+1];frame.data[4*i+2]=rgb[3*i+2];frame.data[4*i+3]=255;
  }
  ctx.putImageData(frame,0,0);
}
let rows;
function inspect(){
  const j=Number(el('step').value)-1;
  el('pass').textContent=(j+1)+'/8';
  cards.forEach((card,k)=>{
    const target=card.querySelector('canvas');
    paint(target,rows[k].rgb);
    const ctx=target.getContext('2d'), y=40+j*60;
    ctx.fillStyle='#9d341f';
    ctx.beginPath();ctx.moveTo(5,y-6);ctx.lineTo(16,y);ctx.lineTo(5,y+6);ctx.fill();
    const {cells,spent}=rows[k].list[j];
    card.querySelector('output').textContent=pct(cells/rows[0].list[j].cells)+' coverage · '+spent.toFixed(0)+' units';
  });
  meter(rows[2].list[j].state);
}
function compare(){
  const surface=paperGrain({...paper,stock:el('stock').value},{fibres:true});
  const pressure=+el('force').value/100;
  el('pressure').textContent=pressure.toFixed(2);
  rows=cards.map((card,k)=>{
    const target=card.querySelector('canvas');
    target.width=448;target.height=504;
    let b=initial();
    const all=new Float64Array(448*608),list=[];
    for(let j=0;j<8;j++){
      if(!k||j===7)b=dipBrush(b);
      const y=40+j*60;
      const cmd={pressure,points:[[25,y],[100,y-7],[210,y+5],[333,y-6],[420,y]]};
      const {state,deposit,spent}=dragBrush(b,surface,cmd,{pooled:k===1});
      let cells=0;
      for(let i=0;i<all.length;i++){all[i]+=deposit[i];if(deposit[i]>.05)cells++}
      b=state;
      list.push({cells,spent,state});
    }
    return {list,rgb:finishPainting(surface,all,ink)};
  });
  inspect();
}
for(const [key,stock] of Object.entries(STOCKS))if(key!=='blue')el('stock').add(new Option(stock.name,key));
el('reset').onclick=()=>{el('step').value=6;el('stock').value='laid';el('force').value=80;compare()};
el('step').oninput=inspect;
el('stock').onchange=el('force').onchange=compare;
el('force').oninput=()=>el('pressure').textContent=(el('force').value/100).toFixed(2);
let session={paper,ink,brush:initial(),commands:[]}, last, points, previewFrame;
let pad=paperGrain(paper);
const gesture=()=>({points,width:+el('width').value,pressure:+el('hand').value/100});
// Paint the pending gesture from the last committed brush on every frame.
// Only pen-up appends an event. Frame count cannot change the charge.
function preview(){
  if(!points || points.length<2)return;
  try{
    const {deposit,state}=dragBrush(last.state,pad,gesture());
    const rgb=last.rgb.slice();
    for(let i=0;i<deposit.length;i++){
      if(!deposit[i])continue;
      const opacity=-Math.expm1(-4*deposit[i]);
      for(let c=0;c<3;c++)rgb[i*3+c]=rgb[i*3+c]*(1-opacity)+22*opacity;
    }
    paint(canvas,rgb);
    meter(state);
  }catch(e){el('error').textContent=e.message}
}
function redraw(next=session){
  try{
    const result=paint2D(next);
    if(next.paper!==session.paper)pad=paperGrain(next.paper);
    session=next;last=result;
    el('undo').disabled=!session.commands.length;
    el('error').textContent='';
  }catch(e){el('error').textContent=e.message}
  if(last){paint(canvas,last.rgb);meter(last.state)}
}
function append(cmd){redraw({...session,commands:[...session.commands,cmd]})}
function mode(draw){
  el('proof').hidden=el('note').hidden=draw;
  el('work').hidden=!draw;
  el('study').setAttribute('aria-pressed',String(!draw));
  el('draw').setAttribute('aria-pressed',String(draw));
  el(draw?'dock':'home').append(el('meter'));
  if(draw)redraw();else inspect();
}
el('draw').onclick=()=>mode(true);
el('study').onclick=()=>mode(false);
el('dip').onclick=()=>append({dip:1});
el('undo').onclick=()=>redraw({...session,commands:session.commands.slice(0,-1)});
el('clear').onclick=()=>redraw({...session,brush:last.state,commands:[]});
function point(e){
  const r=canvas.getBoundingClientRect();
  return [Math.round((e.clientX-r.left)*448/r.width),Math.round((e.clientY-r.top)*608/r.height)];
}
canvas.onpointerdown=e=>{
  if(!e.isPrimary)return;
  canvas.setPointerCapture(e.pointerId);
  points=[point(e)];
};
canvas.onpointermove=e=>{
  if(!points||!e.isPrimary)return;
  const p=point(e), prev=points.at(-1);
  if(Math.hypot(p[0]-prev[0],p[1]-prev[1])<2)return;
  if(points.length>=512)points=points.filter((_,i)=>i%2===0);
  points.push(p);
  cancelAnimationFrame(previewFrame);
  previewFrame=requestAnimationFrame(preview);
};
canvas.onpointerup=e=>{
  if(!points||!e.isPrimary)return;
  if(points.length<512)points.push(point(e));
  append(gesture());
  points=null;
};
canvas.onpointercancel=()=>{points=null;redraw()};
function save(url,name){
  const a=document.createElement('a');a.href=url;a.download=name;a.click();
}
el('png').onclick=()=>save(canvas.toDataURL(),'Painting.png');
el('save').onclick=()=>save('data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(session)),'Painting.json');
el('open').onclick=()=>el('file').click();
el('file').onchange=async e=>{
  try{
    const f=e.target.files[0];
    if(!f)return;
    if(f.size>4000000)throw Error('Session exceeds 4 MB');
    const loaded=JSON.parse(await f.text());
    if(loaded.paper?.stock!=='laid'||loaded.ink?.medium!=='carbon')throw Error('This pad opens laid rag and carbon ink sessions.');
    redraw(loaded);
  }catch(err){el('error').textContent=err.message}
  finally{e.target.value=''}
};
el('reset').click();
el('sample').onclick=()=>{
  if(!session.commands.length || confirm('Replace the current drawing with North Reach? Save the session first to keep it.'))redraw(reach);
};
