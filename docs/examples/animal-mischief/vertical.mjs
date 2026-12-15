// Metres above the path. The bank has two different support heights
// on the stone, one under each hind foot.
export const ledges=[
 {title:'Garden bench',kind:'bench',height:1.04,ground:[0,0]},
 {title:'Stone bank',kind:'stone',height:1.49,ground:[.13,.17]},
 {title:'Shed landing',kind:'shed',height:1.56,ground:[0,0],rail:.405},
 {title:'Smooth wall',kind:'wall',height:1.83,ground:[0,0]}
];
export function verticalRoute(site,reach){
 const base=Math.min(...site.ground);
 if(base<0||Math.max(...site.ground)>reach.step)return null;
 const rise=site.height-base;
 if(rise<=reach.hand)return 'stand';
 if(rise<=reach.hand+reach.toe)return 'tiptoe';
 if(site.rail>base&&site.rail-base<=reach.step+reach.toe&&
   site.height-site.rail<=reach.hand&&rise<=reach.hand+.3*reach.body)return 'hop';
 return null;
}
const mix=(a,b,t)=>a+(b-a)*t;
function ease(a,b,t){
 const x=Math.min(1,Math.max(0,(t-a)/(b-a)));
 return x*x*(3-2*x);
}
export function ascent(c,t){
 const r=(a,b)=>ease(a,b,t),hold=(a,b,d,e)=>r(a,b)*(1-r(d,e));
 const h=c.height,base=Math.min(...c.ground),hop=c.mode==='hop';
 const refuse=!c.mode;
 const stand=r(.12,.74)*(1-(refuse?r(1.92,2.69):r(1.76,2.49)));
 const toe=c.mode==='stand'?0:hold(.8,1.19,refuse?1.64:1.4,refuse?1.99:1.68);
 const catchAt=hop?1.55:1.28,clasp=refuse?0:r(catchAt-.15,catchAt);
 const pull=refuse?0:r(catchAt+.035,2.25);
 const over=refuse?0:r(2.03,2.91);
 const push=hop?r(1.27,1.58):0;
 const crouch=hop?hold(1.04,1.265,1.27,1.47):0;
 const reach=hold(.55,1.18,refuse?1.67:1.63,refuse?2.38:2.39);
 const rear=base*r(.28,.71);
 const high=rear+c.toe*toe*(1-crouch)-.115*crouch+.256*push;
 const up=mix(mix(high,h-.43,pull),h,over);
 const y=mix(mix(-.76,-.354,r(.23,.79))+.038*toe,-.24,pull);
 const retreat=refuse?r(1.94,2.69):0;
 const hip=mix(mix(y,.28,over),-.76,retreat);
 const pads=[];
 for(const side of [1,-1]){
  const lag=side<0?1:0,bank=c.ground[lag];
  const step=r(.22+.17*lag,.565+.17*lag)*(1-retreat);
  const plant=refuse?0:r(2.12+.19*lag,2.72+.19*lag);
  const brace=hop?hold(1.33+.09*lag,1.61+.09*lag,1.77+.07*lag,2.07+.08*lag):0;
  const roll=toe*(1-crouch)*(refuse?1:1-r(1.34,1.65));
  const heel=mix(-.742,-.337,step);
  const floor=bank*step+.11*Math.sin(Math.PI*step);
  // Roll around the toe, then let the two knees take turns finding purchase.
  const drag=refuse?0:r(catchAt+.03+lag*.085,2.1+lag*.1);
  const scuff=.044*Math.sin(26*t+lag*Math.PI)*drag*(1-plant);
  let z=mix(floor,up+.07*(1-lag)+scuff,drag);
  if(hop||drag>0)z=Math.max(z,up-.058);
  z=mix(z,c.rail||0,brace);
  const tuck=refuse?0:hold(2.04+.18*lag,2.37+.18*lag,2.58+.16*lag,2.79+.16*lag);
  z=mix(z,h,plant)+.218*tuck;
  const foot=mix(mix(heel,-.147,Math.max(brace,drag)),.30,plant);
  // Clear the corner before the toe swings across the landing.
  if(plant>0)z=mix(z,Math.max(z,h+.045*Math.sin(Math.PI*plant)),r(.01,.17,plant));
  const hand=refuse?0:r(2.04+.19*lag,2.73+.16*lag);
  pads.push({side,roll,foot,z,hand,
   grip:clasp*(1-hand),handY:mix(-.012,.804,hand),
   handZ:h+.025+.15*Math.sin(Math.PI*hand)});
 }
 return {hip,up,stand,reach,clasp,pull,over,toe,crouch,pads,
  look:.47*reach-.13*pull*(1-over),
  tail:.27*reach-.36*pull*(1-over)+.17*Math.sin(7*t)*stand};
}
