// Build a separate playable research page from the existing 1228b export.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {recovery,balance} from './recovery.mjs'
const trial=process.argv.includes('--trial')
const [input,output]=process.argv.slice(2)
if(!input||!output||resolve(input)===resolve(output))throw Error('Use distinct Survey input and Harmony output HTML paths')
const part=name=>readFileSync(new URL(name,import.meta.url),'utf8')
let html=readFileSync(input,'utf8')
function swap(text,a,b){
 if(text.split(a).length!==2)throw Error('Survey source changed at '+a.slice(0,56))
 return text.replace(a,()=>b)
}
function edit(a,b){html=swap(html,a,b)}
function before(a,b){edit(a,b+'\n'+a)}
const materials=html.match(/^const nativeMaterials=(.*)$/m)
if(!materials)throw Error('Expected the 1228b WebGPU handoff')
const shaders=JSON.parse(materials[1])
let w=shaders.world
const inject=(a,b)=>{w=swap(w,a,b)}
inject('@fragment fn terrain',part('finish.wgsl')+'\n@fragment fn terrain')
inject(' c*=contact(p,n,fraction)',` if(s.spare.x==2.){c=quarry(p,n,c,g,h,sand);}
 c*=contact(p,n,fraction)`)
inject(' if(stone){c*=contact',` let role=bodies[v.id].props.y;
 let finish=foundry(v,c,n,E,lit,role);
 if(stone && s.spare.x==2.){
  let rock=textureSampleLevel(fractures,repeatS,p.xz*.114+p.y*.072,0.).rgb;
  c*=.76+.7*rock.r-.45*rock.g;
 }
 if(stone){c*=contact`)
inject('  if(abs(kind-3.)<.45)',`  if((role==1. && s.spare.x>0.) || (s.spare.x==2. && role>1.)){
    c+=finish-base*total;
  }
  if(abs(kind-3.)<.45)`)
inject(' return vec4f(select(c,v.tint.rgb',` if(s.spare.x==2.){
   let seam=abs(fract(uv.x*14.+uv.y*3.)-.5);
   let tint=vec3f(1.,.73,.42);
   c*=.76+.21*g+.19*top;
   c+=tint*(.07*rim+.035*top+.11*nick)*(.5+beam);
   c*=.77+.23*smoothstep(.013,.053,seam);
 }
 return vec4f(select(c,v.tint.rgb`)
if(!trial)inject('  if(abs(kind-3.)<.45)',balance+'  if(abs(kind-3.)<.45)')
shaders.world=w
edit(materials[0],'const nativeMaterials='+JSON.stringify(shaders))
before('function ship(){',part('fittings.js'))
before("function direct(t){",part('plates.js'))
edit("['High orbit',3]]","['High orbit',3],['Iron Rose',2.3],['Mast',48],['Anchor',48]]")
edit("const {shot}=direct(time);present(shot)","if(plate>=5)return foundryPlate(plate-5,time)\n const {shot}=direct(time);present(shot)")
edit('let m=mesh(a.bake(),steel);for(let s of [-1,1])glow(m,cold,28','let m=mesh(roseFit(a),steel);for(let s of [-1,1])glow(m,cold,28')
edit('const station=mesh(a.bake(),steel,p)','const station=mesh(towerFit(a,h),steel,p)')
edit('const pad=mesh(dock.bake(),steel)','const pad=mesh(anchorFit(dock),steel)')
edit('shell=mesh(set.bake(),finish,scene)','shell=mesh(canopyFit(set,W,tile),finish,scene)')
before('queue.writeBuffer(camera,0,frame)','frame[120]=treatment')
edit("name==='terrain'?+(kind.BASE_SURFACE!==1):+(kind.SURFACE===1)","name==='terrain'?+(kind.BASE_SURFACE!==1):(o.geometry.userData.craft||0)")
edit('<div id="tools">','<div id="tools"><button id="art" style="font-size:10px;background:#09131ed9;color:#ffce94;padding:7px 10px;border:1px solid #ffce945e" aria-label="Cycle art pass"></button>')
before("const returned=MojuloVisit.register({",part('control.js'))
if(!trial)recovery(edit)
edit('let plate=0','let plate=5')
before('<div id="tools">',`<style>
@media(max-width:810px){
 #tools #art{font-size:9px!important;padding:5px!important}
 #tools:not(.inFlight) #solar span{display:none}
}
@media(max-width:570px){
 #tools:not(.inFlight) #art{position:absolute;right:0;top:40px;white-space:nowrap}
 #tools.inFlight #art{position:absolute;right:0;top:32px;white-space:nowrap}
}
</style>`)
writeFileSync(output,html)
