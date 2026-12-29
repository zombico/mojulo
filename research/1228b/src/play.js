// Live mission. World events and player position drive the radio, targeting and encounters.
const touching=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches;
let setPanel=()=>{};
let run=null,mode='home',paused=false,musicOn=true,filmTime=0,homeTime=0
function newRun(){
 resetKeys();mode='play';paused=false
 run=mission.newRun()
 setPanel();scoreAt(10)
}
function update(dt,input){
 const phase=run.phase
 mission.update(dt,input)
 if(mission.mode!==mode){
   mode=mission.mode
   if(mode==='victory'){filmTime=67;scoreAt(67)}
   else score.pause()
   setPanel()
 }else if(phase!==run.phase){
   if(run.phase===4)scoreAt(38)
   if(run.phase===5)scoreAt(58)
 }
}
const inputClock=createInputClock()
const gameKeys=new Set(['KeyD','KeyA','KeyW','KeyS','ArrowRight','ArrowLeft','ArrowUp','ArrowDown','KeyJ','Space','ShiftLeft','ShiftRight'])
let pad={},stickId=null
function inputEvent(e,patch){
 if(mode!=='play'||paused)return
 const ms=e.timeStamp>1e12?e.timeStamp-performance.timeOrigin:e.timeStamp
 inputClock.record(Number.isFinite(ms)?ms:performance.now(),patch)
}
function keyChange(e,on){
 if(gameKeys.has(e.code))inputEvent(e,{[e.code]:on})
}
function pollPad(){
 const p=navigator.getGamepads?.()[0],axis=i=>Math.abs(p?.axes[i]||0)>.16?p.axes[i]:0
 const next={padX:axis(0),padZ:axis(1),trigger:!!p?.buttons[7]?.pressed,thrust:!!p?.buttons[0]?.pressed}
 if(Object.keys(next).some(k=>next[k]!==pad[k]))inputClock.record(performance.now(),next)
 pad=next
}
function mixControls(h){
 const k=(a,b)=>Number(!!(h[a]||h[b]))
 return {x:clamp(k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')+(h.padX||0)+(h.stickX||0),-1,1),
  z:clamp(k('KeyS','ArrowDown')-k('KeyW','ArrowUp')+(h.padZ||0)+(h.stickY||0),-1,1),
  fire:!!(h.Space||h.KeyJ||h.trigger||h.fire),boost:!!(h.ShiftLeft||h.ShiftRight||h.thrust||h.boost)}
}
let sampled=mixControls({})
function controls(){return {...sampled}}
function playFrame(now){
 pollPad()
 inputClock.advance(now,(dt,h)=>{
  sampled=mixControls(h)
  update(dt,sampled)
  return mode==='play'
 })
}
// Let the camera see a bracing frame through a foreground relay. The relay
// remains solid and the pilot still has to steer round its base.
const screened=steel.clone()
screened.name="screened"
screened.uniforms=shared
screened.fragmentShader=screened.fragmentShader.replace('void main(){',`void main(){
 if(fract(dot(floor(gl_FragCoord.xy),vec2(.75487766,.56984029)))>.176)discard;`)
function live(){
 const s=run,t=s.time,p=s.p,goal=playerDest()
 beginScene(t)
 const from=viewFrom(s,goal)
 chassis(hero,p,s.angle,t,s.v.length(),p.y-ground(p.x,p.z),s.v)
 let cphase=s.phase>=4?ease(t-s.born,0,5):0
 let cpos=fromGround([-43,252],[14,171],s.phase>0?1:clamp((249-p.z)/76),.16)
 if(s.phase>=4){
  cpos=fromGround([14,171],[97,-110],cphase,3+30*sin(PI*cphase))
  if(s.phase===5)cpos=fromGround([97,-110],[-16,112],ease(s.age,0,6.5),2)
 }
 chassis(cole,cpos,cphase>0?-1.6:-.55,t,s.phase>=4?28:s.phase===0?s.v.length():0,0)
 if(s.phase===4&&s.age<5)setDrone(1,relative(cpos,12,5,-20),-PI/2,t)
 if(s.phase<3)s.mobs.forEach((m,j)=>{
  if(m.hp<=0)return
  const alert=s.phase===2?ease(s.age,0,.351):0
  const charge=alert*ease(s.age,m.ready-.93,m.ready)
  setDrone(j,m.pos,face(m.pos,p),t,alert,charge)
 })
 if([0,3].includes(s.phase)){waypoint(goal,t);flash(relative(goal,0,9,0),cold,6);if(s.scan>0)ring(goal,s.scan*17,0xffdd66,1)}
 if(s.phase===4){
   const sight=s.boss.clone().sub(from);sight.y=0
   for(const {p,station} of rigs){
    const to=p.position.clone().sub(from);to.y=0
    const u=to.dot(sight)/max(.001,sight.lengthSq())
    if(u>.01&&u<1&&to.addScaledVector(sight,-u).lengthSq()<27)station.material=screened
   }
   const lock=s.warning||s.shells.find(a=>a.heavy)?.to||p
   braceRhino(s.boss,face(s.boss,lock),s.cycle,2.25,4.04,5.58)
   if(s.warning){ring(s.warning,12.8,signal,.75);flash(rhino.muzzle('backR'),signal,13,1.7)}
 }
 if(s.phase===5)lightEngines(min(s.burn,7.1))
 for(let e of s.impacts)boom(e.p,t-e.at,e.k)
 for(let v of s.shots)cutter(hero.muzzle(),v.p,s.phase===4)
 for(let a of s.shells){
  const from=a.heavy?rhino.muzzle('backR'):a.from
  let u=(t-a.start)/a.life,v=cross(from,a.to,u);v.y+=sin(PI*u)*(a.heavy?14:2)
  flash(v,hot,a.heavy?17:7,2.9);beam(v,cross(from,a.to,max(0,u-.06)).add(V(0,sin(PI*max(0,u-.06))*(a.heavy?14:2),0)),signal,.16)
  ring(a.to,a.heavy?12.8:5.87,hot,.61+.36*sin(24*t))
 }
 present('play',inCab)
 if(!paused)instruments()
 else {ctx.resetTransform();ctx.clearRect(0,0,hud.width,hud.height)}
}
function resetKeys(){
 clearGaze();stickId=null;pad={};sampled=mixControls({})
 document.getElementById('nub').style.transform='none'
 inputClock.reset(performance.now())
}
