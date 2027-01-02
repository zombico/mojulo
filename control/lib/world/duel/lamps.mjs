const flame=unlit(0xffebb2), lamps=[];
function lantern(p,x,y,z,s=1){
 const g=group(p,x,y,z);g.scale.setScalar(s);
 tube(g,black,0,0,0,.26,.36,.16,6);
 tube(g,wood,0,.35,0,.1,.14,.7,6);
 box(g,black,0,.67,0,.5,.095,.5);
 box(g,flame,0,.925,0,.335,.47,.335);
 for(const k of [-1,1])for(const l of [-1,1])box(g,wood,k*.175,.92,l*.175,.035,.5,.035);
 for(let a=0;a<3;a++)box(g,red,0,.78+a*.13,0,.355,.016,.355);
 tube(g,black,0,1.22,0,.17,.47,.21,4).rotation.y=pi/4;
 tube(g,gold,0,1.39,0,.01,.115,.15,6);
 lamps.push(glow(g,0,.94,0,0xff802a,2.5,.95));
 pool(p,0xff7733,x,.021,z,2*s,3.6*s,.42,true);
}
function gate(z){
 const g=group(props,0,0,z);
 for(const k of [-1,1]){
  tube(g,red,2.26*k,2.08,0,.19,.245,4.25);
  for(const y of [.24,3.95])tube(g,black,2.26*k,y,0,.26,.27,.45);
  for(const y of [.52,3.72])tube(g,gold,2.26*k,y,0,.25,.25,.05);
  for(const a of [-1,1])beam(g,red,[2.26*k,.2,a*.91],[2.26*k,1.74,0],.108);
  lantern(g,1.87*k,1.84,0,.8);
  box(g,wood,1.87*k,3.18,0,.03,.73,.03);
 }
 box(g,red,0,3.44,0,6.15,.21,.28);box(g,red,0,4.19,0,6.74,.24,.48);
 box(g,wood,0,3.8,0,.52,.82,.28);box(g,gold,0,3.85,.17,.22,.28,.03).rotation.z=.785;
 for(let i=0;i<20;i++){
  const x=(i-9.5)*.38;
  box(g,black,x,4.38+.026*x*x,0,.42,.25,.68).rotation.z=.052*x;
  box(g,red,x,4.24+.026*x*x,0,.42,.07,.66).rotation.z=.052*x;
  const h=2.82+.08*x*x;
  if(Math.abs(x)<2.2){
   beam(g,brass,[x-.19,h-.03*x,0],[x+.19,h+.03*x,0],.025);
   if(i%2)box(g,0xf8ddb1,x,h-.13,.01,.09,.26,.02).rotation.z=.24;
  }
 }
}
