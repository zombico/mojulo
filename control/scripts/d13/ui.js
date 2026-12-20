const paneD=document.createElement('div')
paneD.innerHTML=`<style>#bar,#hud{display:none!important}#d8{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);background:#11242cf2;color:#edf9ff;width:min(835px,96vw);font:14px system-ui;border-radius:12px;padding:12px 16px;box-sizing:border-box}#d8 div{display:flex;align-items:center;gap:7px;flex-wrap:wrap}#d8 select,#d8 button{background:#1b343d;color:inherit;border:1px solid #51656d;border-radius:5px;padding:6px}#d8 b{font:600 13px monospace;color:#ffd08f;letter-spacing:2px;margin-right:auto}#d8 input{flex:1;accent-color:#42cede}#d8 output{font-variant-numeric:tabular-nums}</style>
<section id=d8><div><b>EARTH / 13</b><select aria-label="Experiment"><option>Move to floor</option><option>Dry copy on floor</option><option>Restore roof</option></select><select aria-label="View"><option>Rack</option><option>House</option><option>Aisle</option><option>Joinery</option><option>Landing</option><option>Wall</option><option>Cargo</option><option>Low</option><option>Window</option></select><select aria-label="Layer"><option>D13 finish</option><option>Retention</option><option>Rain access</option><option>D08 clay</option><option>Contact</option><option>D10 control</option><option>Materials only</option></select><button>Show shell</button></div><div style="margin:10px 0"><output></output><input aria-label="Step" type=range min=0 max=8 value=4><small></small></div><output></output></section>`
document.body.append(paneD)
const [caseD,camD,layerD]=paneD.querySelectorAll('select'),clockD=paneD.querySelector('input'),shellD=paneD.querySelector('button'),[timeD,noteD]=paneD.querySelectorAll('output'),labD=SC.d08
let cutD=false
function applyD(){
 const i=caseD.selectedIndex*9+Number(clockD.value),r=labD.frames[i],mode=layerD.selectedIndex
 Uu[71]=mode===0?2:0
 device.queue.writeBuffer(rainBuffer,0,new Uint32Array([i*labD.stride,mode,+(r.after&&!r.roof)]))
 if(hideRoof===r.roof||hideUpper!==cutD||hideSource!==(r.after&&!r.roof)){
  hideUpper=cutD;hideRoof=!r.roof;hideSource=r.after&&!r.roof;refreshShadows()
 }
 shellD.textContent=cutD?'Show shell':'Cut away'
 timeD.textContent=r.t+' s'+(r.t===60?(r.after?' · after':' · before'):'')
 paneD.querySelector('small').textContent=(r.roof?'Roof on':'Roof off')+(cutD?' · cutaway':'')+['',' · cyan = water',' · gold = direct rain',' · baseline',' · ambient visibility',' · D10',' · D13 materials'][mode]
 noteD.textContent=['crate','source','target','passage','quay'].map((k,i)=>['Crate','Source shelf','Landing floor','Passage','Quay'][i]+' '+(mode===2?(r.samples[k].access?'open':'sheltered'):r.samples[k].mm+' mm')).join('　')
 window.currentD=r
}
caseD.onchange=layerD.onchange=clockD.oninput=applyD
shellD.onclick=()=>{cutD=!cutD;applyD()}
camD.onchange=()=>setCam(camD.value)
if(QS.has('clean'))paneD.hidden=true
camD.value='Cargo';setCam('Cargo');applyD()
window.studyD=async (scenario,t,cam,mode,cut=true)=>{
 await window.presented;caseD.selectedIndex=scenario;clockD.value=t;camD.value=cam;setCam(cam);layerD.selectedIndex=mode;cutD=cut;applyD()
 if(QS.has('still'))frame(4350)
 await window.presented
}
if(QS.has('still'))window.probeD=async()=>{
 const pts=Object.values(window.currentD.samples).map(s=>[s.slot+1.125+s.u*.5,s.v]);const points=pts.map(p=>'vec2f('+p.map(x=>x.toFixed(7)).join(',')+')').join(',')
 const code=rainWGSL+'\n@group(0) @binding(1) var<storage,read_write> results:array<vec4f>; @compute @workgroup_size(1) fn main(@builtin(global_invocation_id) id:vec3u){let samples=array('+points+');results[id.x]=vec4f(heldD(samples[id.x]),0.,0.);}'
 const pipe=await device.createComputePipelineAsync({layout:'auto',compute:{module:device.createShaderModule({code}),entryPoint:'main'}})
 const size=pts.length*16,out=device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),dest=device.createBuffer({size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
 const cmd=device.createCommandEncoder(),pass=cmd.beginComputePass()
 pass.setPipeline(pipe);pass.setBindGroup(0,device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{binding:29,resource:{buffer:rainBuffer}},{binding:1,resource:{buffer:out}}]}))
 pass.dispatchWorkgroups(pts.length);pass.end();cmd.copyBufferToBuffer(out,0,dest,0,size);device.queue.submit([cmd.finish()])
 await dest.mapAsync(GPUMapMode.READ)
 const result=Array.from(new Float32Array(dest.getMappedRange()));dest.unmap();out.destroy();dest.destroy();return result
}
