// From control run node scripts/field-observatory/current/materials.mjs [output-prefix]
import {writeFileSync} from 'node:fs';
import {registerMojuloLoader} from '../../register-loader.mjs';
await registerMojuloLoader();
const {emitThreeWorld}=await import('../../../lib/graph/scene/scene-three.js');
const {resolveFire,firePageChannel}=await import('../../../lib/graph/fire/fire.js');
const {normalizeJets}=await import('../../../lib/graph/materials/jet.js');
const {vayoEnvelope,vayoPoints}=await import('../../../lib/graph/rupa/vayo.js');
const {solveLooseDebris,sampleLooseDebris}=await import('../../../lib/graph/rupa/loose-debris.js');
const {mountChips,chipMatter}=await import('../../../lib/graph/scene/channels/status-debris.js');
const {carryChips}=await import('../../../lib/graph/scene/channels/taiji-materials.js');

const taijiFields=[{id:'fork',at:[0,.62,-1.12],height:.36,radius:2.1,turns:.77,shear:.46,
  lift:1.1,dust:0,leaves:0,influence:{fire:.87,fountain:.93,debris:1},
  branches:[-1,1].map(x=>({axis:[x*.34,0,1],radius:1.65,height:4.95,turns:.87,chirality:x===1?'right':'left'}))}];
const jets=normalizeJets([-1,1].flatMap(side=>[0,1,2].map(i=>({
  at:[side*(.32+i*.2),.12*i,.14],dir:[side*(.095+i*.014),-.045,1],
  radius:.011,flow:2.8-i*.31,fall:.12,aerated:true,controls:false
}))));
const fire=firePageChannel(resolveFire({sources:[-1,1].map(x=>({kind:'brazier',at:[-5.2+x*.69,0,.05],size:1.9}))}));
const hydraulics={mists:[-1,1].map(x=>({env:vayoEnvelope([x*1.66,0,.09],{floor:.04,n:24}),
  spray:{flow:'smoke',count:80,life:.61,size:.055,r:.26,v:1.3,drag:2}}))};
const cameras=[{name:'front',worldFraming:{cameraPosition:[0,-21,6.8],lookAt:[0,0,1.52],horizontalFov:41.5}}];
const page=emitThreeWorld({title:'Taiji · Material study',inline:true,viewBox:{width:1280,height:598},
  bg:'#08121d',cameras,taijiFields,fire,jets,hydraulics});

// Place each receiver in the same local coordinates for a controlled comparison.
// Only the exhibit translates the three display platforms. A world uses world space.
function exhibit(T,scene,envelope,points,solve,sample,mount,matter,carry){
  window.__aqWater={bedAt:()=>.02,query:()=>null};
  const wind=window.__mojTaijiWind;
  let strength=Number(document.getElementById('gain')?.value??100)/100,rev=1,last=-1,group;
  const read=(u,x,y,z,key)=>{
    if(!strength)return;
    const dx=key==='fire'?-5.2:key==='debris'?5.2:0;
    const a=[0,0,0];
    wind(a,x-dx,y,z,key);
    for(let k=0;k<3;k++)u[k]+=strength*a[k];
  };
  window.__mojTaijiWind=read;
  scene.add(new T.HemisphereLight(0xd4ebff,0x304054,2.4));
  const accent=new T.PointLight(0xffdb98,29,5);accent.position.set(5.2,-1.3,2.6);scene.add(accent);
  const lamp=new T.DirectionalLight(0xffe4c5,2.4);
  lamp.position.set(-3,-5,9);scene.add(lamp);
  for(const x of [-5.2,0,5.2]){
    const color=x<0?0xff9155:x>0?0xe6bf80:0x61dbed;
    for(const [radius,z,h,tint] of [[2.26,-.23,.29,0x172737],[2.24,-.065,.04,color],[2.2,-.025,.055,0x2d4454],[1.99,.006,.01,x===0?0x155372:0x162632]]){
      const m=new T.Mesh(new T.CylinderGeometry(radius,radius,h,96),new T.MeshStandardMaterial({color:tint,roughness:.65}));
      m.rotation.x=Math.PI/2;m.position.set(x,0,z);scene.add(m);
    }
  }
  const env=envelope([5.2,0,.06],{floor:.025,n:40});
  const opts=window.study={set(value){strength=value;rev++;}};
  return seconds=>{
    if(last!==rev){
      group?.dispose();
      const tracks=solve(env,carry(points,read,'lift',matter.stone.density),'lift',matter.stone,[],8);
      group=mount(T,scene,tracks,sample,'stone',[1,.72,.33]);
      opts.tracks=tracks;last=rev;
    }
    group.draw((seconds+.64)%2.6,1,true);
  };
}
const rig='const stepStudy=('+exhibit+')(THREE,scene,'+
  [vayoEnvelope,vayoPoints,solveLooseDebris,sampleLooseDebris,mountChips,JSON.stringify(chipMatter),carryChips].join(',')+');';
const ui=`<style>
body{background:#08121d;color:#ebf2fc;font-family:system-ui}#wrap{width:min(100vw,170vh);height:auto;aspect-ratio:2.14;margin-top:9vh}.hud,.hint{display:none}
header,footer{width:min(96vw,155vh);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px}header{position:absolute;top:3vh}strong{font:clamp(18px,2.6vw,36px) Georgia}small{font:12px monospace;letter-spacing:2px;color:#87cfcc}
footer{justify-content:center;gap:24px;font-size:14px;margin-top:1em}button{font:inherit;color:#cfebf4;background:#153042;border:1px solid #33536b;padding:9px 18px;border-radius:19px;cursor:pointer}button[aria-pressed=true]{background:#81dfd0;color:#0b2331}input{vertical-align:middle;accent-color:#81dfd0}output{display:inline-block;width:45px}
#labels{position:absolute;top:82%;width:92%;left:4%;display:flex;text-align:center;pointer-events:none;font-size:clamp(12px,1.5vw,20px)}#labels div{width:33.333%}#labels span{display:block;font-size:clamp(10px,1vw,14px);color:#9eb3c7;margin-top:.35em}
@media(max-width:680px){small,#labels span{display:none}footer{gap:10px}#labels{top:85%}}
</style><header><strong>One current, three materials</strong><small>MOJULO / FIELD OBSERVATORY 04</small></header>
<footer><button id="still" aria-pressed="false">Original</button><button id="fork" aria-pressed="true">Branching current</button>
<label>Strength <input id="gain" type="range" min="0" max="100" value="100"><output id="percent">100%</output></label></footer>
<script>
document.getElementById('wrap').insertAdjacentHTML('beforeend','<div id="labels"><div>Fire<span>Air bends the flames</span></div><div>Fountain<span>The landing stays fixed</span></div><div>Stone<span>Wind at release, then gravity</span></div></div>');
const control=document.getElementById('gain');
function setGain(v){control.value=v;document.getElementById('percent').textContent=v+'%';window.study?.set(v/100);for(const id of ['fork','still'])document.getElementById(id).setAttribute('aria-pressed',String((v>0)===(id==='fork')))}
control.oninput=()=>setGain(+control.value);
document.getElementById('still').onclick=()=>setGain(0);
document.getElementById('fork').onclick=()=>setGain(100);
</script>`;
const prefix=process.argv[2]||'Taiji-Materials';
const html=page.replace('const FIRE =',()=>rig+'\nconst FIRE =')
  .replace('stepWorldTaiji(w?.time ?? t/1000,w);','stepWorldTaiji(w?.time ?? t/1000,w); stepStudy(t/1000);')
  .replace('</body>',()=>ui+'</body>');
if(!html.includes('stepStudy(t/1000)')||!html.includes('const stepStudy='))throw Error('Missing exhibit hook');
writeFileSync(prefix+'.html',html);
writeFileSync(prefix+'.json',JSON.stringify({overrides:{taijiFields}},null,2));
