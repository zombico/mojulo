fn block(xy:vec2f)->vec4f{
 let t=vec2i(floor((xy+vec2f(2200,64))*.5));
 if(any(t<vec2i(0))||any(t>=vec2i(2688,1728))){return vec4f(0);}
 let j=select(t.x/2+1344*(t.y/2),1161216+t.x-832+1024*t.y,t.y<512&&t.x>=832&&t.x<1856);
 let a=readWord(u32(j));
 return vec4f(f32(a&511u),f32((a>>9u)&63u),f32((a>>15u)&7u),f32(a>>18u));
}
fn waterLight(s:Surface)->vec3f{
 let d=s.r;
 let p=s.p;
 let side=select(0u,1u,d.x>0.);
 let org=unpack2x16float(readWord(1685504u+side));
 let dx=max(.00001,abs(d.x));
 let f=(org.x-p.x)*sign(d.x);
 let v=p.y-org.y;
 let reedNear=f> -1.6&&f<36.&&abs(v)<160.;
 let ang=u32(clamp(6.+round(asinh(d.y/(1.4*dx))/.47),0.,12.));
 var codes=0u;
 var wall=0u;
 var t=10.;
 var gap=15.;
 var hit=1e5;
 var c=0u;
 let day=s.phase==0u;
 let a=select(select(vec3f(.121,.181,.33),vec3f(.014,.027,.065),s.phase==2u),vec3f(.32,.45,.63),day);
 for(var i=0u;i<7u;i++){
  if(reedNear&&i==0u){
   codes=readWord(1685506u+side);
   continue;
  }
  if(reedNear&&i==1u){
   let z=max(.0001,d.z);
   let k=u32(clamp(round(10.*d.y/z)+512.,0.,1023.))+min(638u,u32(2.*v+320.))*1024u;
   let r=(readWord(4481028u+k/4u)>>(8u*(k%4u)))&255u;
   if(r<255u&&abs(d.y)<51.*z){
    hit=(.125+.25*f32(r/4u))/z;
    c=3u-r%4u;
   }
   continue;
  }
  if(reedNear){
   let u=(f+f32(codes&63u)*.125)/dx;
   codes=codes>>6u;
   let yz=vec2f(v+153.6,p.z-1.)+d.yz*u;
   if(u<=0.){continue;}
   if(u<hit&&all(yz>=vec2f(0))&&all(yz<vec2f(307.2,14))){
    let q=u32(10.*yz.x)+3072u*u32(8.*yz.y);
    let b=readWord(1685508u+21504u*((side*5u+i-2u)*13u+ang)+q/16u);
    wall=(b>>(2u*(q%16u)))&3u;
    if(wall!=0u){
     hit=u;
     c=wall;
     break;
    }
    t=u+4.;
    continue;
   }
   t=max(t,min(u+3.,320.));
  }
  if(t>=hit){break;}
  let q=p+t*d;
  let b=block(q.xy);
  if(q.z<=max(b.x,b.y)){
   hit=t;
   c=1u;
   break;
  }
  t+=gap;
  gap*=1.55;
 }
 let meanZ=p.z+.5*d.z*hit;
 var color=a*mix(.046,.16,smoothstep(3.,26.,meanZ));
 if(c==0u){
  let fog=mist(a*.15,450.,d,32.);
  return mix(fog,sky(d),smoothstep(.035,.23,d.z));
 }
 if(c==2u){color=vec3f(1,.63,.295)*select(1.93,.23,day);}
 if(c==3u){color=vec3f(1,.084,.026)*select(3.13,.43,day);}
 return mist(color,hit,d,meanZ);
}
