import * as T from 'three/webgpu'
import {vayoEnvelope,vayoPoints} from '../../../../lib/graph/rupa/vayo.js'
import {bed,waterHeight} from '../r3-bed.mjs'
import {model,cycle,areaMm2} from '../r3-thermal.mjs'
const $=s=>document.getElementById(s)
const clock=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
const grams=m=>Math.round(m*1000)+' g'
const minutes=60*model.minutes
export function cooking({section,half,vent,texture,rows}){
  const solids=new T.Group()
  section.vessel.add(solids)
  half.add(vent.clone())
  const fields=new Map()
  const grain=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshStandardMaterial({roughness:.58}),6400)
  grain.frustumCulled=false
  const under=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0xdbc298}),1100)
  under.frustumCulled=false
  solids.add(grain,under)
  const liquid=new T.Mesh(new T.CylinderGeometry(1,1,1,80,1,false,Math.PI/2,Math.PI),
    new T.MeshBasicMaterial({color:0x55afd5,transparent:true,opacity:.44,side:T.DoubleSide,depthWrite:false}))
  const pane=new T.Mesh(new T.PlaneGeometry(1,1),liquid.material)
  solids.add(liquid,pane)
  const hPlate=new T.Mesh(new T.BoxGeometry(130,6,1),new T.MeshBasicMaterial({color:0xe75014}))
  section.heater.add(hPlate);hPlate.position.set(0,-3.5,.6)
  const o=new T.Object3D(),color=new T.Color()
  let lastBed=-1,waterY=0
  function fill(s){
    const key=Math.round(80*s.absorbed/(model.riceKg*model.uptakeKgPerKg)),frac=key/80
    if(!fields.has(key))fields.set(key,bed(frac))
    const b=fields.get(key)
    if(lastBed!==key){
      let n=0,k=0,seed=93
      const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
      function kernel(x,y,z){
        o.position.set(x,y,z)
        o.scale.set((2.15+.65*frac)*(.85+.3*rnd()),1.05+.42*frac,1.1+.36*frac)
        o.rotation.set(rnd(),rnd()*Math.PI*2,(rnd()-.5)*.95)
        o.updateMatrix();grain.setMatrixAt(n,o.matrix)
        grain.setColorAt(n++,color.setHSL(.09+.043*rnd(),.37-.1*frac,.64+.21*rnd()+.07*frac))
      }
      for(let i=0;i<b.top.length;i++){
        const x=(i%b.n-22)*4,z=(Math.floor(i/b.n)-22)*4
        const y=b.top[i]*1000,lo=b.bottom[i]*1000
        if(z>0||y-lo<.65||Math.hypot(x,z)>83)continue
        o.position.set(x,(y+lo)/2,Math.min(-1.8,z))
        o.rotation.set(0,0,0);o.scale.set(4.05,y-lo,4.05);o.updateMatrix();under.setMatrixAt(k++,o.matrix)
        for(let j=0;j<3;j++)kernel(x+rnd()*3-1.5,y+rnd()*.9,z-rnd()*3)
        if(z===0)for(let h=lo+1;h<y;h+=2.1)kernel(x+rnd()*2-1,h,.35)
      }
      under.count=k;grain.count=n
      grain.instanceMatrix.needsUpdate=under.instanceMatrix.needsUpdate=true
      grain.instanceColor.needsUpdate=true
      lastBed=key
    }
    // Water in the pore space is accounted for even when no top sheet is visible.
    waterY=waterHeight(b,s.free)*1000
    const depth=Math.max(0,waterY-3)
    liquid.visible=pane.visible=depth>0
    liquid.scale.set(82,depth,82);liquid.position.y=3+depth/2
    pane.scale.set(163,depth,1);pane.position.set(0,liquid.position.y,2.1)
    hPlate.material.color.setHSL(.074,.86,.27+.33*Math.min(1,s.plate/125))
  }
  const cloud=new T.Group()
  half.add(cloud)
  const mist=texture(96,96,a=>{
    const grad=a.createRadialGradient(48,48,0,48,48,48)
    grad.addColorStop(0,'#ffffff');grad.addColorStop(.5,'#ffffff73');grad.addColorStop(1,'#ffffff00')
    a.fillStyle=grad;a.fillRect(0,0,96,96)
  })
  const spray={flow:'smoke',count:64,r:1,life:2.25,size:1.9,grow:2.8,rise:5.3,swirl:1.5,env:'ends'}
  const air=vayoEnvelope([0,0,0],{wind:[1.45,0],size:1})
  for(let i=0;i<spray.count;i++)cloud.add(new T.Sprite(new T.SpriteMaterial({map:mist,transparent:true,depthWrite:false,toneMapped:false})))
  let run,t=900,open=1,offset=0,keepWarm=true,playing=false,lastFrame=0
  function mistFrame(time){
    const s=run.samples[Math.floor(t)]
    cloud.visible=s.steam>0
    if(!cloud.visible)return
    // Vayo uses Z up in scene units. Tracer density follows the solver, never vice versa.
    const amount=Math.min(1.6,s.steam/.000054)
    const pts=vayoPoints({...spray,rise:4.2+Math.min(2,s.velocity)},air,time/1000,true)
    pts.forEach(({p,w,s},i)=>{
      const a=cloud.children[i]
      a.position.set(p[0]*11,163+p[2]*11,-55+p[1]*10)
      a.scale.setScalar(s*8);a.material.opacity=.103*w*amount
    })
  }
  function plot(){
    const line=k=>run.samples.filter(s=>s.t%15===0).map(s=>(280*s.t/minutes).toFixed(1)+','+(77-.45*s[k]).toFixed(2)).join(' ')
    $('history').innerHTML='<path d="M0 32H280 M0 77H280" stroke="#c1c2bb" stroke-dasharray="3 3"/><polyline fill="none" stroke="#b46634" stroke-width="1.7" points="'+line('plate')+'"/><polyline fill="none" stroke="#187567" stroke-width="2" points="'+line('bulk')+'"/><path id="cursor" stroke="#302f27" stroke-width="1.4"/>'
  }
  function display(){
    const s=run.samples[Math.floor(t)],sum=model.waterKg
    $('moment').value=s.t;$('when').textContent=clock(s.t)+' / 75:00'
    $('status').textContent=({Heat:'Heating',Boil:'Boiling',Warm:'Keep warm',Coast:'Cooling',Stop:'Model stopped heating'})[s.phase]
    $('cursor').setAttribute('d','M'+280*s.t/minutes+' 2v77')
    $('temps').innerHTML='<span style="color:#b46634">Plate '+s.plate.toFixed(1)+' °C</span><span style="color:#187567">Bowl '+s.bulk.toFixed(1)+' °C</span>'
    $('water').innerHTML=[s.free,s.absorbed,s.escaped].map((v,i)=>'<i style="background:'+['#68a7c1','#d9b372','#858b8d'][i]+';width:'+100*v/sum+'%"></i>').join('')
    $('ledger').innerHTML=['Free','Absorbed','Vented'].map((label,i)=>'<span>'+label+'<br><b>'+grams([s.free,s.absorbed,s.escaped][i])+'</b></span>').join('')
    $('flow').innerHTML=rows([['Vent flow',(s.steam*60000).toFixed(2)+' g/min'],['Slot pressure drop',s.pa.toFixed(2)+' Pa'],['Energy in',s.wh.toFixed(1)+' Wh']])
    $('why').textContent=offset?'The 1.5 mm air gap limits heat transfer. A hypothetical 155 °C plate guard ends heating at '+clock(Math.round(run.stopAt))+'.':
      'Boil at '+clock(Math.round(run.boiledAt))+' · '+(keepWarm?'Warm':'Off')+' at '+clock(Math.round(run.warmAt))+' · '+run.samples.at(-1).bulk.toFixed(1)+' °C at 75 min.'
    $('run').textContent=playing?'Pause':'Play'
    fill(s)
  }
  function recompute(){
    run=cycle({open,offset,keepWarm})
    section.vessel.position.y=run.fit.floor;section.heater.position.y=run.fit.plate
    $('area').textContent=(areaMm2*open).toFixed(1)+' mm²'
    for(const [id,selected] of [['ventArea',open===1?0:1],['seat',offset?1:0],['warm',keepWarm?0:1]]){
      Array.from($(id).children).forEach((el,i)=>el.classList.toggle('on',selected===i))
    }
    plot();display()
  }
  function show(){
    $('tag').textContent='05 / Vented thermal model'
    $('heading').textContent='Rice, water & steam'
    $('intro').textContent='250 g dry rice · 470 g water · 22 °C start'
    $('controls').innerHTML=`
      <div class="line"><strong id="status"></strong><output id="when"></output></div>
      <svg id="history" viewBox="0 0 280 80" style="display:block;width:100%" aria-label="Heater and bowl temperatures over 75 minutes"></svg>
      <input id="moment" type="range" aria-label="Time in seconds" min="0" max="4500">
      <div class="line" id="temps"></div>
      <nav id="jump"><button id="run">Play</button><button>Start</button><button>15 min</button><button>End</button></nav>
      <div id="water" style="margin-top:16px;display:flex;height:9px;border-radius:5px;overflow:hidden"></div><div class="line" id="ledger"></div>
      <div id="flow"></div>
      <div class="line"><small>Open area</small><output id="area"></output></div>
      <nav id="ventArea"><button>Full slots</button><button>50% effective</button></nav>
      <nav id="seat"><button>Seated</button><button>Plate −4 mm</button></nav>
      <nav id="warm"><button>Keep warm</button><button>Power off</button></nav>
      <p id="why"></p>`
    $('info').innerHTML='<p class="meta">Estimated flow resistance only. No sealed or blocked vessel model. Do not obstruct a real vent.</p><details class="task"><summary>Model assumptions</summary><p>480 W heat, 265 W simmer. Water uptake and swelling are illustrative. Vayo displays the plume. The reported pressure drop assumes steady steam flow through the slots, a discharge coefficient of 0.65 and 18% condensate return. No lid leakage, foam, air purge or steam safety prediction.</p><p>Warm or power off starts when free water runs out. This is a simulated controller, not a doneness test or cooking advice.</p></details>'
    $('moment').oninput=()=>{playing=false;t=+$('moment').value;display()}
    Array.from($('jump').children).forEach((el,i)=>el.onclick=()=>{
      if(i===0){if(t>=minutes)t=0;playing=!playing;lastFrame=performance.now()}
      else {playing=false;t=[0,0,900,minutes][i]}
      display()
    })
    for(const [id,fn] of Object.entries({ventArea:i=>open=i?.5:1,seat:i=>offset=i?-4:0,warm:i=>keepWarm=!i})){
      Array.from($(id).children).forEach((el,i)=>el.onclick=()=>{fn(i);recompute()})
    }
    recompute()
  }
  let changed=true
  function tick(now,elapsed){
    if(!playing&&!changed&&!cloud.visible)return false
    if(!changed&&now-lastFrame<40)return false
    if(playing){
      t=Math.min(minutes,t+Math.max(0,Math.min(500,now-lastFrame))*.18)
      if(t===minutes)playing=false
      display()
    }
    lastFrame=now;mistFrame(now);changed=false;return true
  }
  for(const event of ['input','click'])$('controls').addEventListener(event,()=>changed=true)
  return {show(){solids.visible=hPlate.visible=true;show();changed=true},hide(){
    playing=false;solids.visible=cloud.visible=hPlate.visible=false
  },tick,record:()=>({model,offset,open,keepWarm,sample:run.samples[Math.floor(t)]})}
}
