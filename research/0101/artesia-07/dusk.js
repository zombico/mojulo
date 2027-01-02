 // The sun has dropped behind the arch. The relit lamp becomes the key
 // near the north shore. No light is parented to the view.
 const lantern=new T.PointLight(0x67faff,0,19,1.72)
 lantern.position.set(0,12.8,-41.55);scene.add(lantern)
 const archSun=lighting9.shaft(scene,[8.5,26,-52],[-5,7.2,-34],3.4,10,0xffcb88,.21)
 const sunSliver=lighting9.shaft(scene,[10,26,-52],[-2.7,7.2,-34],.7,2.2,0xffde9f,.26)
 const fieldSun=lighting9.shaft(scene,[15,24,20],[-3.7,8.5,40],3.7,8,0xffc076,.16)
 const fieldSliver=lighting9.shaft(scene,[13.6,24,20],[-6.1,8,40],.6,2.2,0xffd182,.24)
 const beaconRay=lighting9.shaft(scene,[0,30,-42],[0,9.4,-42],1.8,4.2,0x82faff,.215)
 lighting9.bind(body)
 function twilight(s,shot,p,q,blue,clock){
  const on=lighting9.enabled.value,night=look.value===2
  const near=Math.hypot(s.x,s.z+42)
  const hot=s.lit&&near<14
  const call=shot?.id==='signal'&&shot.n===1
  const charge=blue?p:s.lit?.61+.42*p:0
  const halo=night?0x95aeff:0xffc47c
  duskSky9.value=shot?.id==='signal'&&shot.n===0?1:shot?.id==='answer'&&shot.n===1?.94:0
  const rim=1-.78*duskSky9.value
  archSun(clock,rim,halo);sunSliver(clock,rim,halo)
  fieldSun(clock,.88,halo);fieldSliver(clock,.82,halo)
  beaconRay(clock,charge,blue?0x4cecff:0xffb854)
  lantern.color.setHex(blue?0x40ecff:0xff9030)
  lantern.intensity=on*(s.lit?66+charge*96:p*187)
  if(on){
   signalSkin.color.setHex(blue?0x14daff:0xffc646)
   if(blue&&s.lit)litLamp.visible=false
   if(blue){shaft.material.opacity=.009+.13*p;flare.material.opacity=.03+.32*p;flare.material.color.setHex(0x43eeff)}
   else{shaft.material.opacity=.225+.09*p;flare.material.opacity=.42;flare.material.color.setHex(0xffad41)}
   if(s.lit)flare.scale.setScalar(13+3*p)
   else flare.scale.setScalar(6+7*p)
  }
  lighting9.focus(camera,call?[.93,.46,-.28]:[.62,.48,-1],
   night?[.58,.8,1.27]:call?[1.11,.82,.57]:[1.49,1.04,.61],
   night?[.235,.25,.56]:[.43,.325,.526],
   call?[-1,s.y+1.7,s.z-1]:[0,12.52,-41.6],
   blue?[.12,.86,1.38]:[1.75,.77,.16],
   call?.36+.07*story9.pulse(q):hot?1.13+charge*.26:p*2.65)
 }
