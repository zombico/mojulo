import {latchSettings,receiverMount} from '../fabricator/tooling.js';
import {DROP_PINS} from '../fabricator/mech-tables.js';
import {solidCentroid,stability} from './stability.js';
import {MATERIALS} from '../strength/materials.js';

// Assembly coordinates use positive Z from cover down to feet. Local solids
// are already oriented for the bed. The knob prints on its broad side.
export function quarterTurn(M,opts={}){
  const {clearance:g,play,cover,width,depth}=latchSettings(opts);
  const {diameter,pitch}=receiverMount({width,depth});
  const box=(x,y,z,w,d,h)=>M.cube([w,d,h]).translate([x-w/2,y-d/2,z]);
  const round=(x,y,z,r,h)=>M.cylinder(h,r,r,80).translate([x,y,z]);
  const px=9.5,py=13,top=-cover,bar=5+play;
  const slot=box(0,0,top-1,34+2*g,10+2*g,cover+7)
    .add(round(0,0,top-1,(Math.sqrt(50)+g)/Math.cos(Math.PI/80),cover+7));
  const head=DROP_PINS[6];
  const pinHole=round(px,py,top-1,head.d/2+g,cover+8);
  const holes=slot.add(pinHole);
  const key=box(0,0,top-16,44,10,16)
    .add(box(0,0,top,10,10,bar+cover))
    .add(box(0,0,bar,34,10,6));
  // One round datum and one relieved datum to accommodate pitch error.
  const lid=box(0,0,top,56,48,cover).subtract(holes)
    .add(round(-22,-13,0,2.5,4)).add(round(22,-13,0,2.5,4));
  const bore=x=>round(x,-13,-1,2.5+g,7);
  let base=box(0,0,0,width,depth,5).subtract(holes)
    .subtract(bore(-22)).subtract(M.hull([bore(21.4),bore(22.6)]));
  const feet=[];
  for(const s of [-1,1]){
    base=base.add(box(-s*(8+g),s*13,5,6,8,7));
    for(const t of [-1,1]){
      const x=s*pitch[0]/2,y=t*pitch[1]/2;
      base=base.add(box(x,y,5,12,12,14)).subtract(round(x,y,-1,diameter/2,22));
      feet.push([s*width/2,t*depth/2]);
    }
  }
  const pin=box(px+head.offset,py,top-head.thickness,head.width,head.depth,head.thickness)
    .add(round(px,py,top,head.d/2,cover+11));
  // The gauge uses the actual cut tools and full stack thickness.
  const gauge=marks=>{
    if(!Number.isInteger(marks)||marks<1||marks>5)throw Error('Expected 1 to 5 edge marks');
    let coupon=box(0,5,top,46,32,cover+5).subtract(holes);
    for(let i=0;i<marks;i++)coupon=coupon.subtract(round(-10+i*5,-11,top-1,1.3,cover+7));
    return coupon;
  };
  return {gauge,bodies:new Map([['receiver',base],['cover',lid],['knob',key.rotate([90,0,0])],['pin',pin]]),
    feet,cover,play,clearance:g};
}

export function checkLatch(M,kit,opts={}){
  const {bodies,feet,cover,play}=kit;
  const [base,lid,key,pin]=['receiver','cover','knob','pin'].map(k=>bodies.get(k));
  const knob=key.rotate([-90,0,0]);
  const at=angle=>knob.rotate([0,0,angle]);
  const locked=at(90);
  const fixed=base.add(lid);
  const hit=(a,b)=>{
    const intersection=a.intersect(b);
    const v=intersection.volume();
    if(intersection.status()!=='NoError'||!Number.isFinite(v))throw Error('Invalid contact geometry');
    intersection.delete();
    return Math.max(0,v);
  };
  const sweep=(body,other,distance)=>{
    let worst=0;
    for(let n=0;n<=Math.ceil(distance*2);n++)
      worst=Math.max(worst,hit(body.translate([0,0,-Math.min(n/2,distance)]),other));
    return worst;
  };
  const travel=cover+13;
  const interference={
    seatCover:sweep(lid,base,5),insertKey:sweep(knob,fixed,travel),
    insertPin:sweep(pin,fixed.add(locked),travel),turn:0,
    freePlay:hit(locked.translate([0,0,-play]),fixed)
  };
  for(let a=0;a<=90;a+=2)interference.turn=Math.max(interference.turn,hit(at(a),fixed));
  // Virtual penetration after commanded overtravel confirms nominal contact.
  const stops={
    pullAgainstReceiver:hit(locked.translate([0,0,-play-.2]),base),
    liftCoverAgainstHandle:hit(lid.translate([0,0,-.2]),locked),
    positiveStop:hit(at(96),base),reverseAgainstPin:hit(at(78),pin)
  };
  if(Object.values(interference).some(v=>v>1e-5)||Object.values(stops).some(v=>v<1e-5))
    throw Error('Latch travel or retention check failed '+JSON.stringify({interference,stops}));
  const {material='pla',pushN=1,friction=.35}=opts;
  const mat=Object.hasOwn(MATERIALS,material)&&MATERIALS[material];
  if(!mat||mat.family!=='fdm')throw Error('Expected FDM material');
  const items=[base,lid,locked,pin].map(body=>{
    const [x,y,z]=solidCentroid(body);
    return {grams:body.volume()*mat.density/1000,at:[x,y,19-z]};
  });
  const load={pushN,friction,height:19+cover+16};
  const loose=stability(items,feet,load);
  const ballast=opts.ballastGrams??0;
  if(!Number.isFinite(ballast)||ballast<0)throw Error('Invalid added mass');
  const withBallast=ballast?stability([...items,{grams:ballast,at:[0,0,0]}],feet,load):null;
  return {interference_mm3:interference,stopProbe_mm3:stops,material,solidModel:loose,ballastGrams:ballast,withBallast,
    notice:'Simulation only. Verify your own print. Loose pin, no preload. Contact checks do not establish load capacity. Stability assumes solid fill, level coplanar feet and an unanchored base.'};
}
