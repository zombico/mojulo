import {setup} from './scale-run.js';
import {sizes, names, paths, crossover} from './scale-core.js';
const $=id=>document.getElementById(id);
const colors=['#f4c17d','#ae9bff','#78e4d4','#f4c17d','#78e4d4'];
const label=n=>n/1024+'K';
let lab,controller,results=[];
function chart(rows) {
  const canvas=$('chart'), ctx=canvas.getContext('2d'), w=canvas.clientWidth;
  canvas.width=w*2;
  canvas.height=440;
  canvas.style.height='220px';
  ctx.scale(2,2);
  const ids=$('plot').value==='draw'?[3,4]:[0,1,2];
  $('legend').innerHTML=ids.map(i=>'<span style="color:'+colors[i]+'">● '+paths[i]+'</span>').join('');
  const times=rows.flatMap(r=>ids.map(i=>r.ms[i])).filter(x=>x>0);
  const bottom=Math.floor(Math.log10(Math.min(.1,...times)));
  const top=Math.ceil(Math.log10(Math.max(1,...times)));
  const x=i=>54+i*(w-82)/7;
  const y=v=>184-(Math.log10(v)-bottom)*162/(top-bottom);
  ctx.font='12px monospace';
  ctx.fillStyle='#9ab2c2';
  ctx.strokeStyle='#263541';
  for(let i=bottom;i<=top;i++) {
    const height=y(10**i);
    ctx.fillText((10**i).toFixed(Math.max(0,-i)),0,height+4);
    ctx.beginPath();ctx.moveTo(50,height);ctx.lineTo(w-14,height);ctx.stroke();
  }
  ctx.textAlign='center';
  sizes.forEach((n,i)=>ctx.fillText(label(n),x(i),208));
  for(const id of ids) {
    ctx.strokeStyle=ctx.fillStyle=colors[id];
    ctx.lineWidth=2;
    ctx.beginPath();
    rows.forEach((r,i)=>{if(r.ms[id]>0)ctx.lineTo(x(i),y(r.ms[id]));});
    ctx.stroke();
    rows.forEach((r,i)=>{
      if(r.ms[id]>0) {
        ctx.beginPath();ctx.arc(x(i),y(r.ms[id]),3.6,0,Math.PI*2);ctx.fill();
      }
    });
  }
}
function show() {
  const rows=results.filter(r=>r.depth===Number($('view').value));
  chart(rows);
  $('rows').replaceChildren();
  for(const r of rows) {
    const tr=$('rows').insertRow();
    tr.insertCell().textContent=label(r.count);
    r.ms.forEach((t,i)=>{
      const win=r.valid && t===Math.min(...(i<3?r.ms.slice(0,3):r.ms.slice(3)));
      tr.insertCell().innerHTML=win?'<strong>'+t.toFixed(3)+'</strong>':t.toFixed(3);
    });
    tr.insertCell().textContent=(r.valid?'':'⚠ ')+r.maxError.toExponential(1);
  }
  const lead=(a,b)=>{const n=crossover(rows,a,b);return n?'from '+label(n):'no sustained lead';};
  $('report').textContent=rows.length===8?'Batched GPU vs CPU · Updates '+lead(0,2)+' · With drawing '+lead(3,4)+'.':'Complete all eight sizes to estimate a crossover.';
}
function preview(n,d) {
  $('caption').textContent=names[d]+' · '+n.toLocaleString('en-US')+' dust particles · GPU snapshot at 1.25 s';
}
async function run() {
  controller=new AbortController();
  results=[];
  const modes=$('mode').value==='all'?[0,1,2]:[Number($('mode').value)];
  $('view').replaceChildren(...modes.map(d=>new Option(names[d],d)));
  $('progress').max=8*modes.length;
  $('progress').value=0;
  $('view').disabled=$('stop').disabled=false;
  $('start').disabled=$('mode').disabled=$('save').disabled=true;
  show();
  try {
    for(const d of modes) for(const count of sizes) {
      controller.signal.throwIfAborted();
      $('status').textContent='Measuring '+names[d].toLowerCase()+' · '+label(count)+' · Keep this tab visible.';
      if(count===sizes[0]) $('view').value=d;
      preview(count,d);
      await new Promise(resolve=>setTimeout(resolve,15));
      const row=await lab.measure(count,d,controller.signal);
      results.push(row);
      $('progress').value=results.length;
      show();
    }
    $('status').textContent=results.every(r=>r.valid)?'Complete. Both GPU layouts agree with the CPU within 0.001 world units.':'Complete. Check flagged rows before using these timings.';
  } catch(e) {
    $('status').textContent=controller.signal.aborted?'Stopped. Completed measurements are available.':e.message;
  } finally {
    $('stop').disabled=true;
    $('start').disabled=$('mode').disabled=false;
    $('save').disabled=!results.length;
    controller=null;
  }
}
$('stop').onclick=()=>controller?.abort();
$('start').onclick=run;
$('save').onclick=()=>{
  const data={adapter:lab.name,paths,patterns:names,unit:'ms',viewport:[960,320],results};
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  link.download='Taiji-Scale.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
$('view').onchange=$('plot').onchange=show;
window.addEventListener('resize',show);
document.addEventListener('visibilitychange',()=>{if(document.hidden)controller?.abort();});
async function init() {
  show();
  try {
    lab=await setup($('preview'));
    $('device').textContent=lab.name;
    await lab.measure(8192,2,null,true);
    preview(8192,2);
    $('start').disabled=false;
    $('status').textContent='Ready. Keep the benchmark visible while it runs.';
  } catch(e) {
    $('status').textContent=e.message;
    $('preview').parentElement.hidden=true;
  }
}
init();
