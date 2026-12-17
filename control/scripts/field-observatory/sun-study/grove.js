import {height,atlas} from '../grass-study/field.js';
import {grow,ARCHITECTURES,mulberry32} from '../../../lib/graph/vegetation/grow.js';
import {plantTris} from '../../../lib/graph/vegetation/tree-mesh.js';

export function grove(){
  const oak=grow({...ARCHITECTURES.rauh,apical:[.58,.42],matureAt:8,insertion:[48,49,49],setPoint:[0,52,59,58],internode:[.26,.20,.15,.12]},
    {years:9,seed:41,pipe:.000032,wander:.12});
  const r=mulberry32(71),v=[],instances=[];
  for(const {p,c} of plantTris(oak,{leaves:false,minDiameter:.021,sidesFor:()=>5}).tris){
    for(const [x,y,z] of p)v.push(x,y,z,6,c[0]/285,c[1]/340,c[2]/395,0);
  }
  for(const n of oak.nodes)if(!n.died&&n.leaves){
    const [x,y,z]=n.pos;
    for(let j=0;j<2;j++){
      const a=r()*Math.PI*2, tilt=.23+r()*1.16, size=.73+.49*r(),tone=.7+.4*r();
      for(const [u,w] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        const l=(u-.5)*size,h=(w-.24)*size,b=h*Math.cos(tilt);
        v.push(x+l*Math.cos(a)-b*Math.sin(a),y+l*Math.sin(a)+b*Math.cos(a),
          z+h*Math.sin(tilt),7,u,1-w,tone,0);
      }
    }
  }
  // Raise the fork and lengthen the lower trunk to keep the walking corridor clear.
  for(let i=2;i<v.length;i+=8)v[i]+=1.15*Math.min(1,Math.max(0,v[i]/.85));
  for(const [x,y,s] of [[-2.55,1.7,1.17],[2.8,3.6,1.08],[-3.15,6.3,.96],[3.3,8,1.35],
      [-1.95,10.8,1.15],[3,13,.92],[-6,11,1.22],[6,5,1],[-5,4,1],[.22,16,1.25],[-4.3,16,1.4],[5,17,1.1]]){
    const a=r()*6.28;
    instances.push(x,y,height(x,y)-.09,s,Math.cos(a),Math.sin(a),r()*.25,0);
  }
  return [new Float32Array(v),new Float32Array(instances)];
}
export async function textures(){
  const m=await atlas(),r=mulberry32(114);
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">';
  for(let j=0;j<7;j++){
    const a=(j-3)*.37,x=128+104*Math.sin(a),y=162-132*Math.cos(a);
    svg+='<path d="M128 210 Q128 154 '+x+' '+y+'" stroke="#615127" fill="none" stroke-width="2"/>';
    for(let k=0;k<10;k++){
      const t=.34+.68*r(),cx=128+(x-128)*t+(r()-.5)*39,cy=210+(y-210)*t+(r()-.5)*35;
      const c=['#526b2f','#6e8a39','#90a545','#3e622f','#96ae4a'][Math.floor(r()*5)];
      svg+='<path transform="translate('+cx+' '+cy+') rotate('+(a*60+110*r()-55)+')" fill="'+c+'" d="M0 17 Q-14 10 -9 2 Q-14 -5 0 -19 Q14 -5 9 2 Q14 10 0 17"/>';
    }
  }
  const img=new Image();img.src='data:image/svg+xml,'+encodeURIComponent(svg+'</svg>');await img.decode();
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
  const pixels=new Uint8Array(5*256*256*4);pixels.set(m.pixels);pixels.set(ctx.getImageData(0,0,256,256).data,m.pixels.length);
  return {...m,layers:5,pixels};
}
