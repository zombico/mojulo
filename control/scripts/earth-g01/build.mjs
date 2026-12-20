import {adapted,accept,direction} from './surface.mjs';
import fs from 'node:fs';
const read=f=>fs.readFileSync(f,'utf8');
const fields=JSON.parse(read('records/fields.json')),count=fields.near.length;
const anchors=JSON.parse(read('src/shared.json')).anchors;
const sparse=Object.fromEntries(Object.entries(fields).map(([name,arr])=>[name,Object.fromEntries(arr.map((v,i)=>[i,v]).filter(x=>x[1]))]));
const bind=`const histories=${JSON.stringify(sparse)};
const historyId=Object.hasOwn(histories,location.hash.slice(1))?location.hash.slice(1):'dry';
const losses=histories[historyId],anchors=${JSON.stringify(anchors)};
const select=document.getElementById('rock');select.value=historyId;
select.onchange=()=>{location.hash=select.value;location.reload()};
${accept}
${direction}
${read('apply.js')}`;
let js=adapted.slice(0,adapted.indexOf('const picker='))+bind+'\nconst geology=contract.geology=settings.shared;'+adapted.slice(adapted.indexOf('const sample='));
js=js.replace('for(let k of [.35', 'const shift=shiftAt(x,z);if(!Number.isFinite(shift))return null;h+=shift;for(let k of [.35')
 .replace('function view(j){','function view(j){')
 .replace(' dirty=true}\nfunction toggle()', ' cam=anchors[j][0].slice();dirty=true}\nfunction toggle()')
 .replace('if(ptr>v.length)',`if(cursor!==${count})throw Error('Surface registration changed');if(ptr>v.length)`);
const top=read('src/top').replace('Sky S02C','Earth G01').replace('Sky / S02　•　Sculpture','Earth G01 · Uncalibrated wear').replace(/<select aria-label="Rock structure".*?<\/select>/,'<select id=rock aria-label="Exposure">'+['Dry control','Retention alone','Cycles · 9 m','Cycles · 55 m','One soak','Uniform bond','Granite proxy'].map((v,i)=>'<option value="'+Object.keys(fields)[i]+'">'+v+'</option>').join('')+'</select>');
const output=(file,s)=>fs.writeFileSync(file,top+s+'</script></html>');
output('Gorge-Clay.html',js);
if(fs.existsSync('gpu.js')){
 let gpu=js.slice(0,js.indexOf('function program')).replace(/,gl=canvas.getContext.*\nif\(!gl\).*\n/,';\n')+read('gpu.js')+js.slice(js.indexOf('function touch'));
 gpu=gpu.replace('onresize=resize;resize();view(0);requestAnimationFrame(tick);',"onresize=resize;startGPU().then(()=>{resize();view(0);requestAnimationFrame(tick);window.ready=true}).catch(e=>{document.getElementById('hint').textContent=e.message;throw e})");
 output('Gorge-WebGPU.html',gpu);
}
