// Original sluice house. Generates data for recipes.mjs, never a custom page.
import {pathToFileURL} from "node:url";
import {readFileSync,writeFileSync} from 'node:fs';
import {recipeFile} from './recipes.mjs';
const faces=[];
function box(x,y,z,w,d,h,fill,group='works'){
  const v=Array.from({length:8},(_,i)=>[x+(i&1?w:-w)/2,y+(i&2?d:-d)/2,z+(i&4?h:0)]);
  for(const q of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[1,3,7,5],[3,2,6,7],[2,0,4,6]])
    faces.push({group,fill,corners:q.map(i=>v[i])});
}
const steel='#314859',edge='#67818a',amber='#ed9737',paint='#237475',black='#192c38',stone='#7a8488';
const walls=[];
function wall(x,y,w,d,h){
  walls.push([x-w/2,x+w/2,y-d/2,y+d/2]);
  box(x,y,0,w,d,h,steel);
  box(x,y,.06,w+.08,d+.08,.36,black);
  box(x,y,h-.19,w+.12,d+.14,.22,edge);
}
box(0,1,-.25,20,21,.21,black);
for(let i=-6;i<=6;i++)for(let j=-6;j<=7;j++)
  box(i*1.5,j*1.5,-.08,1.484,1.483,.08,['#667684','#70818a','#78868a'][(i+6+2*(j+6))%3],'floor');
for(const s of [-1,1]){
  wall(s*4.05,1,4.9,.45,5.25);
  wall(s*6.12,3.5,.42,14,5.25);
  for(let i=0;i<20;i++){
    const x=s*(1.74+i*.24);
    box(x,.749,.45,.208,.064,4.58,i%2?paint:'#346563');
    box(x,.718,1.44,.21,.07,.11,amber);
  }
  for(let i=0;i<6;i++){
    const x=s*(1.86+i*.79);
    box(x,.55,.31,.125,.34,4.85,steel);
    box(x,.358,.36,.075,.08,4.75,edge);
  }
  for(let i=0;i<5;i++){
    const y=2+i*1.56;
    box(s*5.76,y,.3,.36,.33,4.86,edge);
    box(s*5.7,y,2.6,.45,.5,.15,amber);
  }
  walls.push([s*1.78-.19,s*1.78+.19,.01,.69]);
  box(s*1.78,.35,0,.38,.68,4.55,black);
  box(s*1.76,-.01,0,.11,.11,4.6,amber);
  for(let z=.32;z<4.4;z+=.35)box(s*1.79,-.085,z,.065,.045,.06,stone);
  box(s*1.62,-2.34,.002,.052,4.66,.005,amber);
  for(let j=-5;j<7;j++)box(s*1.38,j+.2,.002,.052,.55,.005,'#debd81');
  for(let x=0;x<17;x++)box(s*(2.6+x*.19),-1.8,0,.115,.78,.008,black);
  for(let k=0;k<3;k++){
    const x=s*(3.63+k*.94),y=-.24-(k%2)*1.13;
    box(x,y,0,.88,.91,1.19,k===1?paint:'#a4502b');
    for(const offset of [-.31,.31])box(x+offset,y,0,.065,.94,1.23,black);
    for(const z of [.1,1.06])box(x,y,z,.915,.96,.062,edge);
    box(x+.05,y-.47,.69,.3,.021,.19,'#efe0ba');
  }
}
wall(0,9,12,.36,5.25);
for(let i=-5;i<=5;i++){
  box(i,8.76,1.1,.94,.08,3.18,'#98492c');
  box(i,8.68,2.9,.83,.09,1.22,'#ffcc7a');
  box(i,8.60,3.46,.93,.045,.045,black);
  box(i,8.60,2.89,.038,.045,1.24,black);
}
box(0,5,5.26,12.6,8.6,.24,steel);
for(let j=0;j<5;j++){
  box(0,1+j*1.76,4.66,12,.18,.42,black);
  box(0,1+j*1.76,4.6,12,.32,.08,edge);
}
box(0,.98,3.45,3.47,.47,1.88,black);
box(0,.4,3.52,4.1,.64,.35,steel);
box(0,.04,3.63,2.65,.12,.095,'#ffda95');
for(let i=0;i<9;i++){
  box(0,1,i*.38,3.18,.21,.38,'#a04422','shutter');
  box(0,.875,i*.38+.3,3.18,.08,.065,'#db6427','shutter');
}
for(const x of [-1.47,1.47])box(x,.81,0,.105,.19,3.42,steel,'shutter');
box(0,.77,.095,3.17,.14,.16,amber,'shutter');
for(let k=-5;k<=5;k++)box(k*.266,.68,.1,.129,.05,.15,black,'shutter');
// Stencilled 01 on the lintel.
for(const x of [-.46,-.05,.38])box(x,.69,4.025,.093,.08,.76,'#ffe7ae');
for(const z of [4.025,4.69])box(-.26,.69,z,.42,.08,.095,'#ffe7ae');
box(.27,.69,4.69,.22,.08,.095,'#ffe7ae');
for(const x of [-.12,.12])box(x,0,0,.19,.25,.77,steel,'proxy');
box(0,0,.76,.54,.36,.73,amber,'proxy');
box(0,0,1.5,.31,.31,.31,stone,'proxy');
const participantWorld={
  version:1,sunIntensity:.82,floorGroup:'floor',bounds:[-2.53,2.53,-6,8],blocks:walls,pool:[-1.25,1.25,-2.48,-1.32],
  gate:{group:'shutter',lift:3.6},proxyGroup:'proxy',
  lamps:[{at:[0,2.65,2.92],color:[1,.48,.16],intensity:123,range:11},
    {at:[-2.85,-2.95,3.85],color:[.42,.79,1],intensity:47,range:10}],
  views:[
    {name:'Apron',at:[3.4,-9.2,3.22],look:[0,-.65,1.32],yfov:.8},
    {name:'Threshold',at:[-2.95,-4.85,1.7],look:[0,.7,1.25],yfov:.91},
    {name:'Inside',at:[2.44,6.42,2.48],look:[0,-.95,1.15],yfov:.89},
    {name:'Tracks',at:[.12,-2.66,6.45],look:[0,-1.52,0],yfov:1.11}
  ]
};
const entities=[['Ash',-.69,-3.65],['Reed',.69,-3.05]].map(([id,x,y],i)=>({
  id,pilotable:!i,rule:{type:'walk'},body:{type:'figure-rig',figure:'worker'},
  transform:{pos:[x,y,0],heading:Math.PI/2}
}));
export const manifest={kind:'controllable',figures:{worker:{hero:{cast:'male',register:'lowpoly'}}},
  entities,faces,participantWorld};
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
const {version}=JSON.parse(readFileSync(new URL('../package.json',import.meta.url)));
writeFileSync(process.argv[2],recipeFile({ref:'threshold01',title:'Sluice House · 01',manifest},version),{flag:'wx'});

}
