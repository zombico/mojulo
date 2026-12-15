// A seamless tile of split nib marks. Middle grey leaves the coat alone.
// Dark cuts and light guard hairs share the same bend in each small tuft.
export function furTile(){
 const canvas=document.createElement('canvas'),n=512;
 canvas.width=canvas.height=n;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#808080';ctx.fillRect(0,0,n,n);
 let seed=1729;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let j=0;j<560;j++){
  const x=random()*n,y=random()*n,angle=(random()-.5)*.55;
  const length=13+random()**2*49,bend=(random()-.5)*length*.18;
  const count=1+Math.floor(random()*3);
  for(let i=0;i<count;i++){
   const a=x+i*4.2,b=y+random()*12,h=length*(1-.16*i);
   const w=(1.4+random()*2.2)*(1-.16*i);
   ctx.fillStyle=random()<.52?'#120e0e':'#fffbf5';
   ctx.globalAlpha=.54+.46*random();
   for(const dx of [0,-n,n])for(const dy of [0,-n,n]){
    if(a+dx < -35||a+dx>n+35||b+dy < -75||b+dy>n+5)continue;
    ctx.setTransform(1,0,0,1,a+dx,b+dy);ctx.rotate(angle+i*.064);
    ctx.beginPath();ctx.moveTo(0,0);
    ctx.quadraticCurveTo(bend-w,h*.35,0,h);
    ctx.quadraticCurveTo(bend+w,h*.41,0,0);ctx.fill();
   }
  }
 }
 return canvas;
}

// Use the dominant bind joint to keep markings off the eyes and digits.
// The pack shares a torso joint but its dyed fabric has higher chroma.
export function coatZone(name,r,g,b,y){
 if(name==='torso'&&(y<-.20||g>=r))return 0;
 if(Math.max(r,g,b)-Math.min(r,g,b)>.80*Math.max(r,g,b))return 0;
 if(name==='head')return 2;
 if(name==='tail'||name==='tailEnd')return 3;
 return /^(pelvis|torso|neck|rump|upperArm[RL]|foreArm[RL]|thigh[RL]|shin[RL])$/.test(name)?1:0;
}
export function coatAttribute(mesh){
 const {position,skinIndex,color}=mesh.geometry.attributes;
 const joints=mesh.skeleton.bones.map(b=>b.name.replace(/^body:?/,''));
 const values=new Uint8Array(position.count);
 for(let i=0;i<values.length;i++){
  values[i]=coatZone(joints[skinIndex.getX(i)],color.getX(i),color.getY(i),color.getZ(i),position.getY(i));
 }
 return values;
}

// Project in the undeformed model frame so individual marks keep their
// place through skinning. Mipmaps remove subpixel marks at play distance.
export const furShader=`
varying vec3 coatPoint;
varying float coatZone;
uniform sampler2D furInk;
uniform float furAmount;
float nib(vec2 uv){
 return texture2D(furInk,uv).r-.502;
}
vec3 scratch(vec3 paint){
 vec3 p=coatPoint;
 vec3 n=cross(dFdx(p),dFdy(p));
 n=abs(n)/max(length(n),1e-10);
 vec3 weight=n*n*n*n;
 weight/=max(dot(weight,vec3(1.)),.00001);
 float head=smoothstep(1.3,1.9,coatZone)*(1.-smoothstep(2.1,2.7,coatZone));
 float tail=smoothstep(2.5,2.9,coatZone);
 float strength=smoothstep(.4,.94,coatZone);
 float cheek=head*(1.-smoothstep(.88,1.07,p.z));
 float spread=abs(p.x);
 float wave=.008*sin(29.*p.y+17.*p.z+12.*p.x);
 float size=mix(2.55,3.75,head);
 vec2 side=mix(vec2(p.y+.24*p.z,p.z),vec2(p.z-.26*p.y,-p.y),max(cheek,tail));
 vec2 front=mix(vec2(p.x*(1.+.35*p.z+.12*sin(9.*p.z)),p.z),vec2(p.z+.25*spread+.37*spread*spread,spread),cheek);
 vec2 top=vec2(p.x*(1.+.38*p.y),p.y);
 float stroke=dot(weight,vec3(nib(size*(side+vec2(wave,0.))),
  nib(size*(front+vec2(wave,0.))+.17),nib(size*(top+vec2(wave,0.))+.61)));
 float muzzle=1.-head*smoothstep(.125,.18,p.y)*(1.-smoothstep(.04,.105,spread));
 float value=dot(paint,vec3(.3,.6,.1));
 float bib=1.-.44*smoothstep(.36,.68,value)*(1.-head);
 float ink=furAmount*strength*muzzle*stroke*bib;
 return max(vec3(0.),paint*(1.+ink*1.05)+vec3(1.,.84,.64)*max(ink,0.)*.09*(1.-value));
}
`;
