import { readFileSync, writeFileSync } from 'node:fs';
import { registerMojuloLoader } from '../register-loader.mjs';
await registerMojuloLoader();
const { webgpuPage } = await import('../../lib/graph/scene/webgpu-page.js');
const { heroFigure } = await import('../../lib/graph/worlds/world-scene.js');
const [source,out] = process.argv.slice(2);
const actor=JSON.parse(readFileSync(source));
const { modernAnime } = await import('./modern-anime.mjs');
const specs={
  world:{cast:'male',form:'realistic',target:{resolution:'1080p',framing:'third-person'},face:{seed:21,ethnicity:'western'},outfit:{type:'outfit',style:'flight'}},
  anime:modernAnime(),
};
const extraFigures={};
for(const [id,hero] of Object.entries(specs)){
  extraFigures[id]=await heroFigure(id,{hero,grade:id==='world'?'play':'pose'},{lit:true,pilot:true});
  console.log(id,Object.keys(extraFigures[id].clips));
}
const views=[{name:'Cast',at:[0,-6.8,1.45],look:[0,0,1.12],yfov:.59}];
for(const [name,x,h] of [['World',-1.65,1.65],['Anime',0,1.47],['Reed',1.65,1.86]]){
  views.push({name,at:[x,-3.6,h*.55],look:[x,0,h*.55],yfov:name==='Reed'?.88:.72,head:h,portrait:name==='Reed'?.67:.38});
}
const cast={title:'Casting room',duration:5,views,
  lighting:{sun:{direction:[.48,-.73,.56],color:[1,.93,.85],intensity:1.26},ambient:[.39,.44,.52]},
  marks:[[0,'Ready'],[1.25,'Raise'],[2.5,'Greeting'],[4.8,'Return']],
  mesh:{world:{clip:'idle',at:[-1.65,0,0],yaw:Math.PI},anime:{clip:'wave',cues:[[0,0],[.65,0],[2,.43],[3,.58],[4.5,1],[5,1]],at:[0,0,0],yaw:Math.PI}},
  sand:[{actor,cell:8,at:[1.65,0,0],yaw:Math.PI,action:'Salute'}],
  shadowBounds:{min:[-5,-4,-1],max:[5,4,5]}};
const faces=[{group:'floor',fill:'#263748',corners:[[-18,-18,0],[18,-18,0],[18,18,0],[-18,18,0]]}];
// A curved sweep and fine inlaid rings give each actor a shared scale reference.
for(let i=0;i<32;i++){
  const point=(x,j)=>{
    const a=Math.PI*j/64;
    return [x,2+3*Math.sin(a),3*(1-Math.cos(a))];
  };
  faces.push({group:'sweep',fill:'#263748',corners:[point(-16,i),point(16,i),point(16,i+1),point(-16,i+1)]});
}
faces.push({group:'back',fill:'#263748',corners:[[-16,5,3],[16,5,3],[16,5,14],[-16,5,14]]});
for(const x of [-1.65,0,1.65]){
  const ring=(r,i)=>[x+r*Math.cos(i*Math.PI/48),r*Math.sin(i*Math.PI/48),.002];
  for(let i=0;i<96;i++){
    faces.push({group:'rim',fill:i%8===0?'#e4bd7a':'#6d8794',
      corners:[ring(i%8===0?.664:.69,i),ring(.70,i),ring(.70,i+1),ring(i%8===0?.664:.69,i+1)]});
  }
}
const {bytes,stats}=await webgpuPage({ref:'sk_casting',title:cast.title,manifest:{
  kind:'controllable',figures:{},entities:[],faces,
}},{extraFigures,cast});
console.log(stats);
writeFileSync(out,bytes);
