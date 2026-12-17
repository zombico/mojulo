// Run node scripts/field-observatory/current/response.mjs [output-prefix] from control.
import { writeFileSync } from 'node:fs';
import { registerMojuloLoader } from '../../register-loader.mjs';
await registerMojuloLoader();
const { assembleWorkbenchScene } = await import('../../../lib/graph/worlds/workbench.js');
const { emitThreeWorld } = await import('../../../lib/graph/scene/scene-three.js');
const { resolveTerrainWind,windPageChannel } = await import('../../../lib/graph/vegetation/wind.js');

const lathes=[];
for (const x of [-4,4]) {
  for(const [z,h,r,tint] of [[0,.23,.62,'#365364'],[.23,.1,.5,'#ebb566'],[.33,4,.21,'#507580'],[4.33,.2,.32,'#ebb566']])
    lathes.push({axisFrom:{x,y:0,z},axisTo:{x,y:0,z:z+h},tint,profile:[{t:0,radius:r},{t:1,radius:r}]});
}
lathes.push({axisFrom:{x:-4,y:0,z:4.1},axisTo:{x:4,y:0,z:4.1},tint:'#cf9e5d',profile:[{t:0,radius:.065},{t:1,radius:.065}]});
const payload=assembleWorkbenchScene({kind:'workbench',title:'Wind gate',lathes});
const textures={};
for (let i=0;i<13;i++) {
  const x=(i-6)*.56, key='silk'+i;
  const col=['#208f92','#df6946','#e7ae5a','#317888'][i%4];
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="512">
  <rect width="96" height="512" fill="${col}"/><path stroke="#ffedbd" stroke-width="5" fill="none" d="M10 0V512M86 0V512M0 18H96M0 475H96M0 488H96M48 324L76 370L48 416L20 370Z"/><circle cx="48" cy="370" r="10" fill="#fff4cf"/></svg>`;
  textures[key]='data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64');
  const p=(u,v)=>[x+(u-.5)*.39,(u-.5)*.17,4.1-(1-v)*(i%2?2.3:2.86)];
  for(let j=0;j<16;j++){
    const uv=[[0,j/16],[1,j/16],[1,(j+1)/16],[0,(j+1)/16]];
    payload.faces.push({group:'silk',corners:uv.map(pair=>p(...pair)),uv,texture:key,fill:col});
  }
}
const wind=windPageChannel(resolveTerrainWind({speed:0,seed:7,debris:{dust:6500,leaves:540,radius:20,petals:0}}));
const pack=arr=>({t:arr.constructor.name,__b64:Buffer.from(arr.buffer).toString('base64')});
const grid={nx:2,ny:2,x0:-20,y0:-20,cell:40,zlo:0,zsc:0,z:pack(new Int16Array(4)),m:pack(new Uint8Array(4))};
const liveGrass={grid,wind,field:false,cards:[]};
const sway={wind:{...wind,bend:undefined,debris:undefined},groups:{silk:{phi:1,reach:2,flutter:.03,pin:'top'}}};
const taijiFields=[{id:'crossing',path:[[-3,-.55,0],[3,-.55,0]],period:10,height:5,radius:2.4,turns:.59,
  shear:.54,lift:.66,dust:0,leaves:0,influence:{cloth:.86,dust:.88}}];
for(const camera of payload.cameras) camera.vfov=32;
const page=emitThreeWorld({...payload,inline:true,liveGrass,sway,textures,taijiFields});
const controls=`<style>#wrap{width:min(100vw,145vh);height:min(100vh,100vw)}aside button{padding:5px 10px;border-radius:6px;background:#213449;border:1px solid #3c5267;color:#e7f2ff;cursor:pointer}aside button[aria-pressed=true]{color:#10231f;background:#83dfc0}</style><aside style="position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:99;background:#121d29ee;padding:10px 16px;border-radius:8px;white-space:nowrap;color:#eee;font:14px system-ui">
Wind gate &nbsp; · &nbsp; <button id="current" aria-pressed="true">Current on</button>
<button id="leaves" aria-pressed="false">Leaves off</button>
</aside><script>
for(const [id,label,key] of [['current','Current','gateOn'],['leaves','Leaves','gateLeaves']]){
 const button=document.getElementById(id);
 window[key]=id==='current';
 button.onclick=()=>{window[key]=!window[key];button.textContent=label+(window[key]?' on':' off');button.setAttribute('aria-pressed',String(window[key]));};
}
</script>`;
// Comparison controls only change the input time and leaf gain, keeping the same scene.
const prefix=process.argv[2]||'Taiji-Wind-Gate';
writeFileSync(prefix+'.html',page.replace('</body>',controls+'</body>')
  .replace('stepWorldTaiji(w?.time ?? t/1000,w)','stepWorldTaiji(window.gateOn===false?-1:(w?.time ?? t/1000),w)')
  .replace('kind===0 ? g.leaves : kind===1 ? g.dust : g[kind]','kind===0 ? (window.gateLeaves ? .65 : 0) : kind===1 ? g.dust : g[kind]'));
writeFileSync(prefix+'.json',JSON.stringify({overrides:{taijiFields}},null,2));
