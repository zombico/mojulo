import {taijiPresets,taijiStamp} from '../../../lib/graph/effects/taiji-presets.js';
import {makeWorldTaiji,readWorldTaiji} from '../../../lib/graph/effects/world-taiji.js';

const $=id=>document.getElementById(id);
const names=Object.keys(taijiPresets);
const titles=names.map(n=>n[0].toUpperCase()+n.slice(1).replaceAll('-',' '));
const tiles=names.map((name,i)=>{
  const b=document.createElement('button');
  b.className='tile';
  b.innerHTML='<span class="num">0'+(i+1)+'</span><canvas width="600" height="450"></canvas><b><span class="arrow">+</span>'+titles[i]+'</b><span class="info"></span>';
  $('tiles').append(b);
  b.onclick=()=>edit(i);
  return {b,canvas:b.querySelector('canvas'),override:{}};
});
let dirty=true;
let shared=false,spin=false,seed=27,selected=0,time=1.8,previous=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
function build(i) {
  dirty=true;
  const tile=tiles[i], preset=names[i];
  const recipe={id:'current',at:[0,0,0],seed};
  if(shared) Object.assign(recipe,{radius:1.32,height:4.2,dust:240,turns:.32,shear:.65,lift:1.15,
    appearance:{...taijiPresets[preset].appearance,...tile.override}});
  else {
    recipe.preset=preset;
    if(preset==='falling-petals') recipe.at[2]=4.5;
    if(Object.keys(tile.override).length)recipe.appearance=tile.override;
  }
  if(spin) {
    recipe.chirality='left';
    if(!shared && taijiPresets[preset].branches)
      recipe.branches=taijiPresets[preset].branches.map(b=>({...b,chirality:b.chirality==='left'?'right':'left'}));
  }
  const [f]=readWorldTaiji([recipe]);
  const appearance=f.appearance;
  const stamp=taijiStamp(appearance);
  const sprite=document.createElement('canvas');
  sprite.width=sprite.height=64;
  sprite.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(stamp.pixels.buffer),64,64),0,0);
  const count=f.dust+f.leaves;
  Object.assign(tile,{recipe,sprite,stamp,field:makeWorldTaiji(f),xyz:new Float32Array(count*3),appearance});
  tile.b.style.setProperty('--tone',appearance.color);
  tile.b.style.setProperty('--wash',appearance.color+'15');
  tile.b.querySelector('.info').textContent=appearance.shape+' · '+count+' tracers';
}
function rebuild(){
  names.forEach((_,i)=>build(i));
  $('native').setAttribute('aria-pressed',!shared);
  $('same').setAttribute('aria-pressed',shared);
  $('flip').setAttribute('aria-pressed',spin);
  $('note').textContent=shared?'All eight use identical positions, timing and seed. Only their appearance changes.':'Each preset pairs a current with a particle style. Select a tile to edit the look and copy its recipe.';
  $('count').textContent='Seed '+seed+'   /   '+(spin?'Reversed':'Original')+' winding';
  $('play').textContent=$('pause').textContent=paused?'Play':'Pause';
}
function paint(i,canvas) {
  const {xyz,field,sprite,stamp,appearance}=tiles[i];
  field.write(time,null,xyz);
  const ctx=canvas.getContext('2d'), w=canvas.width,h=canvas.height;
  ctx.clearRect(0,0,w,h);
  const tilt=!shared && i===7 ? .45 : .22;
  const scale=h*(!shared&&i===6 ? .147 : !shared&&i===7 ? .203 : .166);
  const centerX=!shared&&i===5?2.4:0;
  const centerZ=shared?2.1:[2.3,2.5,2.05,0,2.25,0,2.15,.17][i];
  ctx.globalAlpha=.28;
  ctx.strokeStyle=appearance.color;ctx.lineWidth=1;
  ctx.beginPath();ctx.ellipse(w/2,h*.91,w*.28,h*.045,0,0,Math.PI*2);ctx.stroke();
  ctx.globalCompositeOperation=appearance.glow>.25?'lighter':'source-over';
  for(let j=0;j<xyz.length;j+=3){
    const depth=xyz[j+1], z=xyz[j+2]-centerZ;
    const x=w*.5+(xyz[j]-centerX)*scale, y=h*.51-(z-depth*tilt)*scale;
    const size=stamp.size*scale*(1-depth*.095);
    ctx.globalAlpha=appearance.opacity*Math.min(1,.84-.14*depth);
    if(appearance.shape==='petal') {
      ctx.save();ctx.translate(x,y);
      ctx.rotate(time+j);
      ctx.drawImage(sprite,-size/2,-size/2,size,size);ctx.restore();
    } else ctx.drawImage(sprite,x-size/2,y-size/2,size,size);
  }
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
}
function frame(ms){
  if(!paused)time+=Math.min(.07,(ms-previous)/1000);
  previous=ms;
  if(paused && !dirty)return requestAnimationFrame(frame);
  dirty=false;
  if($('panel').open)paint(selected,$('focus'));
  else tiles.forEach((tile,i)=>paint(i,tile.canvas));
  requestAnimationFrame(frame);
}
function refresh(){
  const tile=tiles[selected];
  $('code').textContent=JSON.stringify(tile.recipe,null,2);
  $('copy').textContent='Copy JSON';
  for(const [key,val] of Object.entries(tile.appearance)){
    $(key).value=val;
    if($(key+'Value'))$(key+'Value').value=val;
  }
}
function edit(i){
  dirty=true;
  selected=i;$('title').textContent=titles[i];refresh();$('panel').showModal();
}
for(const name of ['dot','mist','spark','diamond','petal'])$('shape').add(new Option(name,name));
for(const [key,min,max,step] of [['size',.005,2,.005],['opacity',0,1,.01],['glow',0,1,.01],['streak',1,8,.1],['taper',0,1,.01],['angle',-360,360,1]]){
  const label=document.createElement('label');
  label.innerHTML=key+'<input type="range" id="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'"><output id="'+key+'Value"></output>';
  $('sliders').append(label);
}
$('panel').oninput=e=>{
  const input=e.target;
  tiles[selected].override[input.id]=input.type==='range'?input.valueAsNumber:input.value;
  build(selected);refresh();
};
$('copy').onclick=async()=>{
  try {await navigator.clipboard.writeText($('code').textContent);$('copy').textContent='Copied';}
  catch {getSelection().selectAllChildren($('code'));$('copy').textContent='Press ⌘C or Ctrl+C';}
};
$('restore').onclick=()=>{tiles[selected].override={};build(selected);refresh();};
$('panel').onclose=()=>{dirty=true;};
$('close').onclick=()=>$('panel').close();
$('same').onclick=()=>{shared=true;rebuild();};
$('native').onclick=()=>{shared=false;rebuild();};
$('seed').onclick=()=>{seed++;rebuild();};
$('play').onclick=$('pause').onclick=()=>{paused=!paused;$('play').textContent=$('pause').textContent=paused?'Play':'Pause';};
$('flip').onclick=()=>{spin=!spin;rebuild();};
$('reset').onclick=()=>{shared=spin=false;seed=27;time=1.8;tiles.forEach(t=>t.override={});rebuild();};
rebuild();requestAnimationFrame(frame);
