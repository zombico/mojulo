// A view is local to this pilot. It never enters the mission, shot solver or Visit.
const viewKey='mojulo.survey.camera.1'
let inCab=false
try{inCab=!capture&&localStorage.getItem(viewKey)==='cockpit'}catch{}
let cabRenderer=null
const gaze={yaw:0,pitch:0,x:0,y:0,id:null,button:false}
function clearGaze(){
 gaze.yaw=gaze.pitch=0;gaze.id=null
}
function switchView(){
 inCab=!inCab;clearGaze()
 try{localStorage.setItem(viewKey,inCab?'cockpit':'chase')}catch{}
 setPanel()
 if(mode==='play')live()
}
function eyeControls(dt){
 const p=navigator.getGamepads?.()[0],pressed=!!p?.buttons[11]?.pressed
 if(pressed&&!gaze.button)switchView()
 gaze.button=pressed
 if(!inCab||gaze.id!==null)return
 const ax=i=>abs(p?.axes[i]||0)<.151?0:clamp(p.axes[i],-1,1)
 const alpha=1-exp(-dt*9.25)
 gaze.yaw=mix(gaze.yaw,ax(2)*1.96,alpha)
 gaze.pitch=mix(gaze.pitch,-ax(3)*.702,alpha)
}
stage.addEventListener('contextmenu',e=>{if(mode==='play'&&inCab)e.preventDefault()})
stage.addEventListener('pointerdown',e=>{
 if(!inCab||mode!=='play'||paused||gaze.id!==null||!(e.button===2||e.pointerType==='touch'))return
 e.preventDefault();stage.setPointerCapture(e.pointerId)
 gaze.id=e.pointerId;gaze.x=e.clientX;gaze.y=e.clientY
})
stage.addEventListener('pointermove',e=>{
 if(gaze.id!==e.pointerId)return
 gaze.yaw=clamp(3.64*(e.clientX-gaze.x)/stage.clientWidth,-2.45,2.45)
 gaze.pitch=clamp(1.68*(gaze.y-e.clientY)/stage.clientHeight,-.89,.92)
})
stage.addEventListener('lostpointercapture',e=>{if(gaze.id===e.pointerId)gaze.id=null})
function viewFrom(s,goal){
 const {p,engine,target}=s
 // Lead the eye toward a visible approach, easing out before passing the
 // marker. Never turn the pilot around in response to a missed scan.
 const ahead=goal&&s.phase<4&&s.phase!==2?p.z-goal.z:0
 const lead=ahead>0?clamp(atan2(p.x-goal.x,ahead),-.71,.71)*ease(ahead,7,36):0
 const view=mix(s.view,lead,(inCab?.81:.61)*ease(ahead,7,18)*(s.phase===0?1:ease(s.age,0,1.1)))
 const x=sin(view),z=cos(view)
 if(!inCab){
  const from=relative(p,x*20.6+z*6.974,9.7+engine*1.6,z*20.6-x*6.974)
  from.y=max(from.y,ground(from.x,from.z)+4)
  const focus=relative(p,-x*15,4.36,-z*15)
  if(target)focus.lerp(target.pos,.29)
  focus.y=max(focus.y,ground(focus.x,focus.z)+4)
  lens(from,focus,46+engine*6,.015*clamp(s.v.x/15,-1,1)+.007*s.flash*sin(67*s.time))
  return from
 }
 // A stabilized camera at the height of the central sensor. The turret may
 // turn while the driver strafes. Do not transfer the gait or leg IK to the eye.
 const from=relative(p,-x*1.185,5.76,-z*1.185)
 const aim=target?.pos||(s.phase===2?null:goal)
 const d=aim?hypot(from.x-aim.x,from.z-aim.z):100
 const bearing=view-gaze.yaw
 const track=aim?atan2(aim.y+(target?0:2.6)-from.y,max(15,d)):0
 const dip=target?clamp(track*.72-.028,-.179,.31):clamp(-.084+track*.28,-.18,.042)
 const pitch=clamp(dip+gaze.pitch,-1.16,1.18)
 const focus=relative(from,-sin(bearing)*cos(pitch),sin(pitch),-cos(bearing)*cos(pitch))
 lens(from,focus,55.2+engine*2.6)
 return from
}
function renderFromSeat(){
 // The complete chassis has already cast its shadow. The two physical
 // armatures and the outgoing beam remain in front of the pilot.
 const hidden=hero.bones.filter(b=>!b.name.startsWith('armLow'))
 for(const b of hidden)b.visible=false
 try{renderer.render(world,cam)}finally{for(const b of hidden)b.visible=true}
 if(!cabRenderer)cabRenderer=vanguardCab()
 cabRenderer(run)
}
function cutter(from,to,heavy){
 if(!inCab){ray(from,to,cold,heavy?2.3:1.03);return}
 const k=heavy?1.21:.773
 beam(from,to,0x16c7ff,.075*k,.87)
 beam(from,to,0xd7f8ff,.033*k)
 flash(from,0x55cbff,1.48*k,1.11)
 flash(to,0x40caff,3.74*k,1.24)
}
