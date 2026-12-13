// Minutes after 7 PM. Segment labels describe what happens up to the next key.
export const end = 360;
export function smooth(a,b,t){
 const u=Math.max(0,Math.min(1,(t-a)/(b-a)));
 return u*u*(3-2*u);
}
export function timeLabel(t){
 const m=19*60+Math.floor(t), h=Math.floor(m/60)%24;
 return (h%12||12)+':'+String(m%60).padStart(2,'0')+(h<12?' AM':' PM');
}
export function windowFade(room,y,t){
 // The kitchen closes after the last trip to the bins.
 const off=Math.abs(y-19.48)<.28 ? 286 : 42+((room*73+17)%288);
 return smooth(off,off+3,t);
}
function route(keys,t){
 let i=0;
 while(i+1<keys.length && t>=keys[i+1][0])i++;
 const [start,x,y,z,task,angle]=keys[i];
 const [stop,u,v,h]=keys[i+1]||keys[i];
 const a=stop>start?(t-start)/(stop-start):0;
 const walk=task==='walk';
 return {x:x+(u-x)*a,y:y+(v-y)*a,z:z+(h-z)*a,task,
  angle:walk?Math.atan2(u-x,y-v):angle||0,
  step:walk?(t-start)*Math.hypot(u-x,v-y)/(stop-start):0};
}
const sweep=[
 [0,-1.81,10.7,0,'sweep'],[10,-1.81,10.7,0,'walk'],
 [14,-1.81,7.5,0,'sweep'],[26,-1.81,7.5,0,'walk'],[30,-1.81,10.7,0,'sweep']
];
const home=[
 [90,-1.81,10.7,0,'walk'],[94,-1.81,7.34,0,'walk'],[98,.9,7.34,0,'walk'],
 [101,2.94,7.34,.96,'walk'],[105,5.75,7.34,.96,'inside']
];
const rounds=[
 [0,16.97,16.6,0,'check'],[7,16.97,16.6,0,'walk'],
 [9,16.64,18.2,0,'bins',Math.PI],[15,16.64,18.2,0,'walk'],
 [17,15.64,18.2,0,'walk'],[19,15.64,19.58,0,'inside'],
 [54,15.64,19.58,0,'walk'],[56,15.64,18.2,0,'walk'],[60,16.97,16.6,0,'check']
];
const closing=[
 [240,16.97,16.6,0,'walk'],[245,19.35,19.4,0,'walk'],
 [253,19.35,26,0,'check',Math.PI],[263,19.35,26,0,'walk'],
 [273,19.35,17.5,0,'walk'],[277,16.64,17.5,0,'walk'],
 [278,16.64,18.2,0,'bins',Math.PI],[282,16.64,18.2,0,'walk'],
 [284,15.64,18.2,0,'walk'],[286,15.64,19.58,0,'inside']
];
export function routines(t){
 return [t<90?route(sweep,t%30):route(home,t),
  t<240?route(rounds,t%60):route(closing,t)];
}
