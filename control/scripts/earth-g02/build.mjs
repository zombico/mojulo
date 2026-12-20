import {adapted,accept,direction} from './surface.mjs';
import fs from 'node:fs';
const read=f=>fs.readFileSync(f,'utf8');
const fields=JSON.parse(read('records/fields.json')),count=fields.flood.length;
const anchors=JSON.parse(read('src/shared.json')).anchors;
const sparse=Object.fromEntries(Object.entries(fields).map(([name,arr])=>[name,Object.fromEntries(arr.map((v,i)=>[i,v]).filter(x=>x[1]))]));
const bind=`const histories=${JSON.stringify(sparse)};
const historyId=Object.hasOwn(histories,location.hash.slice(1))?location.hash.slice(1) :'flood';
const beds=${read("records/beds.json")},domain=${JSON.stringify((( {nx,ny,x0,z0,left,right} )=>({nx,ny,x0,z0,left,right}))(JSON.parse(read("records/summary.json"))))};
const losses=histories[historyId],anchors=${JSON.stringify(anchors)};
const select=document.getElementById('rock');select.value=historyId;
select.onchange=()=>{location.hash=select.value;location.reload()};
${accept}
${direction}
${read('apply.js')}`;
let js=adapted.slice(0,adapted.indexOf('const picker='))+bind+'\nconst geology=contract.geology=settings.shared;'+adapted.slice(adapted.indexOf('const sample='));
js=js.replace('for(let k of [.35', 'const shift=shiftAt(x,z);if(!Number.isFinite(shift))return null;h+=shift;for(let k of [.35')
 .replace("mark('boulders');",`mark('boulders');
 const bedStart=ptr;
 for(let j=0;j<domain.ny;j++)for(let x=domain.left[j];x<=domain.right[j];x++){
   const z=j+domain.z0,y=-2+beds[historyId][j*domain.nx+x-domain.x0];
   quad([x-.5,y,z-.5],[x-.5,y,z+.5],[x+.5,y,z+.5],[x+.5,y,z-.5]);
 }
 mark('riverBed');`)
 .replace(' dirty=true}\nfunction toggle()', ' cam=anchors[j][0].slice();dirty=true}\nfunction toggle()')
 .replace('if(ptr>v.length)',`if(cursor!==${count})throw Error('Surface registration changed');if(ptr>v.length)`);
const top=read('src/top').replace('Sky S02C','Earth G02').replace('Sky / S02　•　Sculpture','Earth G02 · After the flood').replace(/<select aria-label="Rock structure".*?<\/select>/,'<select id=rock aria-label="Exposure">'+['Still water','Flow only','Flood','Reverse flow','Granite proxy','No settling'].map((v,i)=>'<option value="'+Object.keys(fields)[i]+'">'+v+'</option>').join('')+'</select>');
const output=(file,s)=>fs.writeFileSync(file,top+s+'</script></html>');
output('River-Clay.html',js);
if(fs.existsSync('gpu.js')){
 let gpu=js.slice(0,js.indexOf('function program')).replace(/,gl=canvas.getContext.*\nif\(!gl\).*\n/,';\n')+read('gpu.js')+js.slice(js.indexOf('function touch'));
 gpu=gpu.replace('onresize=resize;resize();view(0);requestAnimationFrame(tick);',"onresize=resize;startGPU().then(()=>{resize();view(0);requestAnimationFrame(tick);window.ready=true}).catch(e=>{document.getElementById('hint').textContent=e.message;throw e})");
 output('River-WebGPU.html',gpu);
}
