import {assemble} from './module.js'
import {manipulators} from './tools.js'
import data from '../../out/grip/results.json'
const $=id=>document.getElementById(id)
async function review(){
  const studio=await assemble()
  const {R,scene,camera,controls,brick,graphite,silver,rows}=studio
  const {arms,crate}=manipulators(studio)
  brick(scene,graphite,350,0,-180,460,620,40)
  for(let j=0;j<21;j++)brick(scene,silver,150+j*20,302,-159.8,1,j%5===0?14:6,.4)
  const test=$('test'),time=$('time'),play=$('play')
  const buttons=[...document.querySelectorAll('nav button')]
  const names=['3 kg · baseline','6 kg · standard','6 kg · low friction','6 kg · higher force','10 kg · outside recommendation']
  data.trials.forEach((r,i)=>test.add(new Option(names[i],i)))
  test.selectedIndex=1
  $('supplier').href='https://www.dh-robotics.com/wp-content/uploads/2022/01/PGC-Series.pdf'
  let r,playing=false,startTime=0
  const mean=f=>(f[15]+f[16]+f[17]+f[18])/4
  function pose(){
    const j=+time.value,f=r.frames[j]
    for(const [i,a] of arms.entries()){
      a.upper.rotation.y=f[1];a.fore.rotation.y=f[2];a.tool.rotation.y=f[3]
      a.shoulderDrive.moving.rotation.z=a.k*f[1]
      a.elbowDrive.moving.rotation.z=a.k*f[2]
      a.fingers.forEach((finger,b)=>finger.position.x=(2*b-1)*(29-1000*f[4+i*2+b]))
    }
    crate.position.set(...f.slice(8,11).map(x=>1000*x))
    crate.quaternion.set(f[12],f[13],f[14],f[11])
    const t=f[0]
    const phase=t<.85?'Approach':t<1.6?'Close':t<2.3?'Lift':t<3.3?'Transfer':t<3.98?'Lower':t<4.85?'Release':'Retract'
    $('mode').textContent=!r.success&&t>1.8?'Grip lost':phase
    $('num').textContent=t.toFixed(2)+' s · '+mean(f).toFixed(1)+' N'
    const ctx=$('chart').getContext('2d')
    ctx.clearRect(0,0,624,140);ctx.beginPath()
    r.frames.forEach((p,n)=>ctx.lineTo(624*n/(r.frames.length-1),135-.90*mean(p)))
    ctx.strokeStyle='#157975';ctx.lineWidth=3;ctx.stroke()
    ctx.fillStyle='#ea7530';ctx.fillRect(621*j/(r.frames.length-1),0,3,140)
    $('bom').innerHTML=rows([['Lift',Math.max(0,f[10]*1000+90).toFixed(1)+' mm'],['Tray travel',Math.abs(f[8]*1000-290).toFixed(1)+' mm'],['Mean pad pressure¹',(mean(f)/.9).toFixed(1)+' kPa']])
    $('summary').innerHTML=rows([['Cycle average · bench',r.power.avgW.toFixed(1)+' W'],['Peak wrist · both runs',r.wristPeak.toFixed(2)+' Nm'],['24 V rail · peak budget',data.peak.sourceA.toFixed(2)+' / 4.2 A']])
    R.render(scene,camera)
  }
  function pause(){playing=false;play.textContent='Play cycle'}
  function tick(now){
    if(!playing)return
    time.value=Math.max(0,Math.round((now-startTime)/20));pose()
    if(+time.value>=+time.max)pause()
    else requestAnimationFrame(tick)
  }
  play.onclick=()=>{
    if(playing){pause();play.textContent='Resume';return}
    if(+time.value>=+time.max||play.textContent==='Play cycle')time.value=0
    startTime=performance.now()-20*time.value;playing=true;play.textContent='Pause';requestAnimationFrame(tick)
  }
  function select(){
    pause();r=data.trials[test.selectedIndex]
    time.max=r.frames.length-1;time.value=140
    $('mass').textContent=r.kg+' kg · '+r.target+' N per jaw'
    $('detail').textContent='Friction μ = '+r.mu+'. '+(!r.success?'The tray stayed on the table. Wrist transients differ between timesteps.': 'Tray moved '+Math.round(r.travelMm)+' mm. Maximum vertical slip during transfer was '+r.slipMm.toFixed(2)+' mm.')
    $('note').textContent=(r.kg>6?'Outside supplier recommendation. ':r.kg===6?'Equal sharing leaves no payload reserve. ':'Verify pad and tab strength. ')+'¹ Full 30 × 30 mm pad assumed. Power excludes legs.'
    pose()
  }
  function view(i){

    buttons.forEach((b,j)=>b.classList.toggle('active',i===j))
    camera.position.set(...[[1480,1440,865],[695,866,491],[467,678,166],[479,1770,403]][i])
    controls.target.set(...[[145,0,180],[355,223,239],[355,226,56],[136,0,199]][i])
    controls.update();pose()
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=$('art')
    camera.aspect=w/h;camera.zoom=Math.min(1,w/h*1.04);camera.updateProjectionMatrix()
    R.setSize(w,h,false);R.render(scene,camera)
  }
  buttons.forEach((b,i)=>b.onclick=()=>view(i))
  time.oninput=()=>{pause();pose()};test.onchange=select
  R.setPixelRatio(Math.min(2,devicePixelRatio))
  controls.addEventListener('change',()=>R.render(scene,camera))
  window.addEventListener('resize',resize)
  select();view(0);resize()
}
review().catch(e=>{$('api').textContent=e.message;console.error(e)})
