fn block(xy:vec2f)->vec4f{
 let t=vec2i(floor((xy+vec2f(2200,64))*.5));
 if(any(t<vec2i(0))||any(t>=vec2i(2688,1728))){return vec4f(0);}
 var j=t.x/2+1344*(t.y/2);
 if(t.x>=960&&t.x<1728&&t.y<768){j=1161216+t.x - 960+768*t.y;}
 let a=readWord(u32(j));
 return vec4f(f32(a&511u),f32((a>>9u)&63u),f32((a>>15u)&7u),f32(a>>18u));
}
fn waterLight(s:Surface)->vec3f{
 let d=s.r;
 let p=s.p;
 let gold=s.phase==0u;
 let a=select(select(vec3f(.121,.181,.33),vec3f(.014,.027,.065),s.phase==2u),vec3f(.32,.45,.63),gold);
 let side=select(0u,1u,d.x>0.);
 let w=readWord(1751040u+2u*side);
 let v=readWord(1751041u+2u*side);
 let x=(f32(w&524287u) - 200000.)*.02;
 let y=f32(w>>19u) - 128.;
 let dx=max(.0001,abs(d.x));
 let h=d.y/dx;
 let m=abs(h);
 let k=select(select(0u,1u,m>1.17),select(2u,3u,m>5.25),m>2.65);
 let j=select(3u - k,4u+k,h>0.);
 var c=a*.065;
 var hit=0.;
 var city=0.;
 var reach=0.;
 var reads=2;
 if(w!=0u){
  for(var i=0u;i<5u;i++){
   let r=select(0.,f32((v>>((max(i,1u) - 1u)*8u))&255u)/32.,i>0u);
   let t=(x+r - sign(d.x)*p.x)/dx;
   let q=p+t*d;
   let b=vec2i(floor((q.yz - vec2f(y,1))*vec2f(8,16)));
   if(t<0.||any(b<vec2i(0))||any(b>=vec2i(2560,224))){continue;}
   let addr=((side*5u+i)*8u+j)*35840u+u32(b.y*160+b.x/16);
   let code=(readWord(1751044u+addr)>>(u32(b.x%16)*2u))&3u;
   reads++;
   if(code==0u){continue;}
   if(code==2u){c=vec3f(1,.63,.295)*select(1.93,.23,gold);}
   if(code==3u){c=vec3f(1,.084,.026)*select(3.13,.43,gold);}
   hit=t;
   break;
  }
 }
 if(hit==0.){
  var t=select(18.,39.,reads>=6)/max(.16,length(d.xy));
  for(var l=0;l<6;l++){
   if(reads>=8){break;}
   let q=p+t*d;
   if(q.z>330.){break;}
   let b=block(q.xy);
   reads++;
   city=max(city,b.x);
   reach=t;
   if(q.z<max(b.x,b.y)+d.z*t*.18){
    hit=t;
    c=a*select(.07,.123,q.z>6.);
    break;
   }
   t*=1.84;
  }
 }
 if(hit>0.){return mist(c,hit,d,p.z+.5*hit*d.z);}
 let horizon=40.+min(70.,city*.6);
 let f=smoothstep(horizon - 44.,horizon+54.,p.z+d.z*max(115.,reach));
 let far=mist(a*.14,max(220.,reach),d,p.z+.5*reach*d.z);
 return mix(far,sky(d),f);
}
