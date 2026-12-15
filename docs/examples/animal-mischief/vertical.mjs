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
 // Sink over the heels before the drive, then absorb the rail catch.
 const crouch=hop?hold(1.04,1.265,1.27,1.44):
  c.mode==='stand'? .65*hold(1.08,1.28,1.29,1.52):0;
 const load=hop?hold(1.54,1.69,1.70,1.85):0;
 const settle=refuse?0:hold(2.72,2.91,2.92,3.19);
 const reach=hold(.55,1.18,refuse?1.67:1.63,refuse?2.38:2.39);
 const rear=base*r(.28,.71);
 const high=rear+c.toe*toe*(1-crouch)-.115*crouch+.256*push;
 const up=mix(mix(high,h-.43,pull),h,over)-.055*load-.066*settle;
 const y=mix(mix(-.76,-.354,r(.23,.79))+.038*toe,-.24,pull);
 const retreat=refuse?r(1.94,2.69):0;
 const hip=mix(mix(y,.28,over),-.76,retreat)-.084*crouch+.066*load-.032*settle;
 const pads=[];
 for(const side of [1,-1]){
  const lag=side<0?1:0,bank=c.ground[lag];
  const step=r(.22+.17*lag,.565+.17*lag)*(1-retreat);
  // Push through the ball of each foot before it leaves its support.
  const start=hop?1.39:1.39+.045*lag;
  const launch=hop?hold(1.27,1.41,1.42,1.6):
   c.mode==='stand'?hold(1.29,1.47,1.51,1.76):0;
  const railPush=hop?hold(1.69,1.825,1.84+.04*lag,2.07+.04*lag):0;
  const lift=refuse?0:r(start,hop?1.61+.09*lag:1.66+.065*lag);
  const brace=hop?lift*(1-r(1.795+.038*lag,1.96+.04*lag)):0;
  const heel=mix(-.742,-.337,step);
  const floor=bank*step+.11*Math.sin(Math.PI*step);
  // Alternate the recovery strokes. Fold one knee while the trailing
  // ankle points down, then exchange weight as the belly clears the lip.
  const knee=refuse?0:hold((hop?1.83:1.53)+.17*lag,(hop?2.01:1.78)+.17*lag,
    (hop?2.05:1.84)+.17*lag,(hop?2.21:2.06)+.17*lag);
  const swing=refuse?0:hold(1.61+.18*lag,1.9+.18*lag,2.08+.12*lag,2.32+.12*lag);
  const roll=Math.max(toe*(1-crouch),launch,railPush,.69*swing);
  const plant=refuse?0:r(2.27+.16*lag,2.74+.16*lag);
  const clear=refuse?0:r(2.09+.135*lag,2.39+.135*lag);
  const free=up+.118*knee-.047*swing;
  const air=hop?mix(Math.max(floor,up-.073),free,lift):mix(floor,Math.max(floor,free),lift);
  let z=mix(air,c.rail||0,brace);
  z=mix(z,h+.046,clear)-.046*plant;
  const foot=mix(mix(mix(heel,-.255-.09*swing+.097*knee,lift),-.147,brace),.30,plant);
  const hand=refuse?0:r(2.04+.19*lag,2.73+.16*lag);
  const fold=refuse?0:hold(2.13+.13*lag,2.34+.13*lag,2.56+.13*lag,2.74+.16*lag);
  pads.push({side,fold,roll,foot,z,hand,
   grip:clasp*(1-hand),handY:mix(-.012,.804,hand),
   handZ:h+.025+.15*Math.sin(Math.PI*hand)});
 }
 return {hip,up,stand,reach,clasp,pull,over,toe,crouch,pads,
  look:.47*reach-.13*pull*(1-over),
  tail:.27*reach-.36*pull*(1-over)+.17*Math.sin(7*t)*stand};
}

// The short stone steps meet the east face of the pumpkin patch fence.
export const footing={x:18,y:4.82,depth:.46,width:.84,ground:[.17,.21]};
export function fenceAscent(surface,reach){
 const site={height:surface.top,ground:surface.ground||[0,0],toe:reach.toe,rail:surface.steps[0]};
 const mode=verticalRoute(site,reach);
 return mode?{...site,mode}:null;
}
// Swing onto the narrow cap only after the catch. Keep the hips on the
// approach side until the feet can transfer into the narrow walking pose.
export function mountFence(site,t,startDistance,radius){
 const time=t*3.2,p=ascent(site,time);
 const close=ease(0,.65,time),perch=ease(2.08,2.85,time);
 const distance=mix(startDistance,Math.max(0,radius-p.hip),close)*(1-perch);
 return {...p,time,close,perch,distance,low:1-p.stand};
}
