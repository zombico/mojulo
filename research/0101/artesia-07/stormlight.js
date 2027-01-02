// Local light pools reveal the active plate. The three travelling
// points follow the chain geometry in its actual order.
const dome9=vault.children.find(o=>o.isHemisphereLight)
const high9=vault.children.find(o=>o.isDirectionalLight)
const light9=(hex,x,y,z,reach)=>put(vault,new T.PointLight(hex,0,reach,1.82),x,y,z)
const wheel9=light9(0x36dbff,0,8,-44,20)
const keyLamp9=light9(0xff9437,-3.8,6.1,-36,15)
const plateLamp9=light9(0xffac4a,0,1.6,20,9)
const companion9=light9(0x72faff,0,1.5,0,4.6)
const sideLight9=light9(0xb5c6ff,6,9,-39,14)
const peal9=light9(0x46f5ff,0,0,0,12)
const eyeGlow9=glow(vault,0x22dfff,0,8.3,-45.7,23,.6)
const hallRays9=[
 lighting9.shaft(vault,[-8,14,14],[1.8,-.5,21],1.6,5.6,0x62dfff,.26),
 lighting9.shaft(vault,[-7.25,14,14],[4,-.5,21],.4,1.1,0x8dfbff,.3),
 lighting9.shaft(vault,[2,13,12],[5,-.5,17],2.4,6,0x67abff,.2)]
const crownRays9=[
 lighting9.shaft(vault,[6.8,15.6,-47.3],[-4,1.1,-37.6],2.2,5.4,0x55dfff,.37),
 lighting9.shaft(vault,[8.3,16.4,-47],[-1.6,1.1,-37.6],.68,1.24,0x88eeff,.38),
 lighting9.shaft(vault,[-3.2,14,-46],[-8,.8,-34],1.7,6.4,0x567bff,.26)]
function lightReef9(s,clock,done,title,bright){
 const a=story9.shot,on=lighting9.enabled.value,freed=a?.id==='freed'
 const chant=a?.id==='salt'&&a.n===1||a?.id==='portrait'&&a.n===2
 const beam=freed?(a.n===1?.9+.1*a.u:.9*a.u):done?.73:0
 const blue=chant?a.pulse:0,flare=on*(1+blue*.36)
 const [x,z]=s.hero.p
 dome9.color.setHex(on?0x92bbff:0xc2edff);dome9.intensity=on?.63:1.67
 high9.intensity=on?.67+beam*1.2:2.05
 high9.color.setHex(on?0xffb684:0xffedc8)
 vault.fog.color.setHex(on?0x102541:0x184465);vault.fog.density=on?.032:.028
 vault.background.setHex(on?0x070e24:0x112942)
 eyeGlow9.visible=!!on
 eyeGlow9.material.color.setHex(beam>.25?0xffbe63:0x24caff)
 eyeGlow9.material.opacity=on*(.59+.1*Math.sin(clock*1.7)+.21*blue)
 wheel9.position.set(0,8+beam*8,-44+beam*6)
 wheel9.intensity=flare*(104+beam*300);wheel9.color.setHex(beam>.25?0xffba63:0x35caff)
 keyLamp9.position.set(-3.8,6.1+beam*9,-36+beam*8)
 keyLamp9.intensity=on*(78+beam*280)
 sideLight9.intensity=on*119
 plateLamp9.intensity=on*(30+7*Math.sin(clock*3))
 companion9.position.copy(wisp.position);companion9.intensity=on*5
 if(on){
  followLamp.intensity=8.5
  waveLight.intensity*=1.65
 }
 else followLamp.intensity=7
 peal9.intensity=0
 if(chant){
  const i=Math.min(2,Math.floor(a.local/.85)),[u,v]=pads[i+3],r=.17+.68*Math.min(1,(a.local-i*.85)/.76)
  peal9.position.copy(cords[i].userData.sample(r))
  peal9.intensity=on*blue*46
  calls9[i].position.copy(peal9.position)
 }
 if(!on)calls9.forEach((g,i)=>g.position.copy(cords[i].userData.sample(.29)))
 hallRays9.forEach(ray=>ray(clock,1))
 crownRays9.forEach(ray=>ray(clock,flare,beam>.25?0xffc364:0x49ceff))
 for(const player of champion.players.values())lighting9.bind(player.root)
 lighting9.focus(camera,[-.94,.59,-.67],[1.55,.83,.4],[.28,.42,.69],
  wisp.position.toArray(),[.1,.86,1.4],.9)
 lighting9.pass9(renderer,vault,camera,freed?[1.12,1.01,.89]:[1,.998,1.03],chant?.29:.42,.33)
}
