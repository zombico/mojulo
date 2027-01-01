// The author can exercise the current level without accepting or rebuilding the book.
// All movement comes from normal input on the captured page.
import {jumpRoute} from './jump-witness.js';
import {withCoursePage} from './auto-audit-runner.js';

export function observeCrossing({floors,spawn,lead,pilot},bridge,hold) {
  const cap=window[bridge.g],world=window.__mojCtrl.world,p=world.byId[world.pilotId];
  if (p.id!==pilot) throw Error('Unexpected pilot.');
  const round=n=>+n.toFixed(4);
  const pos=()=>p.transform.pos.map(round);
  const tick=input=>cap[bridge.step]({dt:1/60,input,draw:false});
  for (let i=0;i<30;i++) tick({});
  const [start,end]=floors[1],edge=floors[0][1];
  for (let i=0;i<900 && p.transform.pos[1]<edge-lead;i++) tick({forward:1});
  if (!p.grounded||p.transform.pos[1]<edge-lead||p.transform.pos[1]>edge) return {blocked:'No running takeoff.'};
  const takeoff=pos(),initial=document.body.innerText.split('\n'),text=new Set();
  const sample=()=>{
    for(const line of document.body.innerText.split('\n'))
      if (line && !initial.includes(line) && text.size<6) text.add(line.slice(0,120));
  };
  let air=false,apex=0,landing=null,side=0,drop=0,flight=0;
  for (let i=0;i<480;i++) {
    tick({forward:1,jump:i===0,jumpHeld:hold || p.vel[2]>=0});
    const [x,y,z]=p.transform.pos;
    if (!p.grounded && z>spawn[2]+.02) air=true;
    if (air) flight++;
    apex=Math.max(apex,z-spawn[2]);
    side=Math.max(side,Math.abs(x-takeoff[0]));
    if (air && p.grounded) {landing={at:pos(),onSecond:y>=start&&y<=end};break;}
    if (z<spawn[2]-4) break;
  }
  sample();
  if (landing?.onSecond) for(let i=0;i<300;i++) {
    tick({});
    drop=Math.max(drop,spawn[2]-p.transform.pos[2]);
    if (i%6===0) sample();
  }
  return {takeoff,apex:round(apex),flightTicks:flight,maxSideMetres:round(side),landing,
    feedback:[...text],...(landing?.onSecond?{idle:{ticks:300,belowFloorMetres:round(drop),end:pos(),grounded:!!p.grounded}}:{})};
}

export async function observeCourse(sketch) {
  const route=jumpRoute(sketch.manifest);
  const run=hold=>withCoursePage(sketch,(page,bridge)=>page.evaluate(observeCrossing,route,bridge,hold));
  return {scope:'First gap, 60 Hz. Forward with no strafe. Hold jump or release on descent, then idle 5 s on the second platform. Feedback samples new screen text. Check particle motion and readability in play.',
    held:await run(true),released:await run(false)};
}
