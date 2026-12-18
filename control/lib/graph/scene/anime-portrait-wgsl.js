// Portrait material IDs correspond to the named groups of the layered hero.
export const portraitWGSL = `
fn portraitPaint(c:vec3f,base:vec3f,n:vec3f,view:vec3f,vis:f32,event:vec3f,p:vec3f,uv:vec4f)->vec3f{
 let group=i32(round(-uv.w));
 let key=normalize(u.key.rgb+.005);
 let warmth=mix(vec3f(1.,.68,.48),key*1.5,.5);
 let cool=normalize(u.ambient.rgb+.01);
 let night=world.high.w;
 let facing=dot(n,u.source.xyz);
 let source=event/(1.+event);
 let lamp=lumD(source);
 let light=(.16+facing)*vis+lamp*.89;
 let edge=pow(1.-max(0.,dot(n,view)),3.);
 let lift=1.-night*.32;
 let rim=world.land.w*edge*max(0.,.35+facing)*warmth;
 if(group==2||group==10){
   let tone=smoothstep(.025,.165,light+.095*n.y)*(.45+.55*vis)*(.71+.29*smoothstep(-.26,.65,facing));
   let shadow=mix(vec3f(.77,.49,.57),vec3f(.45,.41,.68),night);
   let skin=base*mix(shadow,.64+.44*warmth,tone);
   var result=lift*skin+.085*source+.13*rim;
   if(group==10){
     let t=uv.xy;
     let blush=1.-smoothstep(.04,.43,length(vec2f(abs(t.x)-.65,1.65*(t.y-.13))));
     let nose=1.-smoothstep(.033,.084,length(vec2f(t.x+.03*sign(u.source.x)+t.y*.36,t.y*1.24+.026)));
     let lip=1.-smoothstep(.015,.07,length(vec2f(t.x*.5,t.y+.22)));
     result=mix(result,result*vec3f(1.,.47,.55),.59*blush+.42*lip);
     result=mix(result,vec3f(.47,.117,.126),.93*nose);
     result+=vec3f(.15,.095,.068)*(1.-smoothstep(.012,.045,length(t-vec2f(.012,.045))));
   }
   return result;
 }
 if(group==3){
   let lightPlane=smoothstep(.08,.15,light);
   let stripe=1.-smoothstep(.035,.12,abs(n.y-.47-.11*n.x));
   let colour=base*mix(vec3f(.48,.54,1.),vec3f(1.84,1.39,1.9),lightPlane);
   let strand=sin(520.*p.x+48.*p.y+215.*p.z);
   let shine=stripe*(.062+.14*lightPlane)*(.72+.28*strand);
   return colour*(.9+.1*strand)+shine*cool+.12*source+.64*rim;
 }
 if(group==4){return mix(vec3f(.62,.62,.75),vec3f(1.,.96,.90),.35+.65*vis)*lift;}
 if(group==5){
   let q=uv.xy*2.-1.;
   let inner=1.-smoothstep(.65,.98,length(q));
   let hue=mix(vec3f(.011,.034,.091),base*1.23,smoothstep(.04,.79,1.-uv.y));
   return mix(vec3f(.004,.014,.034),hue,inner)+.17*inner*smoothstep(.48,.75,-q.y)*vec3f(.36,1.,.87);
 }
 if(group==6||group==7){return base;}
 if(group==8){return vec3f(1.);}
 let stepLight=smoothstep(.21,.28,light);
 return base*mix(vec3f(.43,.39,.7),vec3f(.94,.91,1.),stepLight)*lift+.13*c+.24*rim+.064*source;
}
`;
