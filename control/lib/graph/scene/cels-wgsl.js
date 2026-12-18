// Cels reserves 239–246 for scenery, garment, hair, skin and facial detail.
// Colour decisions happen in linear light. Ink is applied in display space.
export const celsWGSL = `
fn celPaint(c:vec3f,base:vec3f,n:vec3f,eye:vec3f,vis:f32,event:vec3f,p:vec3f,uv:vec4f,role:i32,mark:vec3f)->vec4f{
 let night=world.high.w;
 let key=u.source.xyz;
 let glow=event/(.46+event);
 let warm=mix(vec3f(1.,.83,.68),normalize(u.key.xyz+.01)*1.6,.4);
 let shade=mix(vec3f(.61,.42,.57),vec3f(.34,.35,.63),night);
 let energy=1.-.34*night;
 let light=dot(n,key)*vis+.64*lumD(glow);
 if(role!=0){
   let pos=select(mark,-eye*3.,role==3);
   let air=normalize(world.low.rgb+vec3f(.04));
   let wash=fibreNoise(pos*vec3f(6.,17.,6.))-.5;
   let dry=fibreNoise(pos*vec3f(43.,96.,43.))-.5;
   let y=sqrt(max(0.,lumD(c)));
   let stepY=floor(8.*y+.5+wash*.6)/8.;
   let hue=chroma(c,.57)*(.56+.44*(stepY*stepY+.04)/(y*y+.04));
   let paper=mix(vec3f(.19,.22,.34),vec3f(.026,.037,.09),night);
   let mass=mix(paper,air*.62+.31*warm,smoothstep(.19,.98,y+wash*.08));
   let gravity=.20*clamp(1.-p.y/2.,0.,1.);
   var bg=(hue*.43+mass*.57)*(1.-gravity)+(.036*wash+.023*dry)*energy;
   if(role==3){bg=mix(bg,world.low.rgb,.23);}
   return vec4f(mix(c,bg,treatment.wipe.w),f32(243-role)/255.);
 }
 let g=i32(round(-uv.w));
 if(g>=4&&g<=8){
   var detail=portraitPaint(c,base,n,eye,vis,event,p,uv);
   if(g==5){
     let eyes=treatment.eyes;
     let iris=uv.xy*2.-1.;
     let lid=smoothstep(-.52,.5,iris.y);
     let arc=(1.-smoothstep(.70,.96,length(iris)))*smoothstep(.12,.75,-iris.y);
     detail*=1.-(eyes.x-.5)*1.7*lid;
     detail+=vec3f(.14,.49,.46)*(eyes.y-.5)*arc;
     let pin=1.-smoothstep(.04,.09+.22*eyes.z,length(iris-vec2f(.38,-.31)));
     detail=mix(detail,vec3f(.9,1.,1.),pin*eyes.z);
   }
   return vec4f(detail,246./255.);
 }
 let tone=smoothstep(.085,.112,light);
 if(g==2||g==10){
   var t=tone;
   let q=uv.xy;
   if(g==10){
     // A sweep under the fringe, a cheek plane and a narrow jaw turn.
     let side=select(-1.,1.,key.x>=0.);
     let x=q.x*side;
     let fringe=.73+.12*x-.27*max(0.,1.-abs(q.x+.28)*2.9)-.13*max(0.,1.-abs(q.x-.57)*4.);
     let ridge=1.-smoothstep(.04,.36,abs(q.y-.08-(treatment.cheeks.y-.5)*.4));
     let cheek=x+.78-.32*abs(key.x)+.31*q.y-(treatment.cheeks.x-.5)*.58*ridge;
     let jaw=treatment.planes[0];
     let curve=mix(.32*x*x,.23*abs(x),jaw.y);
     let extent=mix(.60,.49,jaw.y);
     let penumbra=mix(.09,.014,jaw.y);
     let turn=smoothstep(-penumbra,penumbra,q.y+extent-curve);
     t=min(smoothstep(-.014,.014,min(cheek,fringe-q.y)),mix(1.,turn,jaw.x));
   }
   let rose=mix(vec3f(.85,.51,.57),vec3f(.60,.48,.73),night);
   var skin=base*mix(rose,.77+.31*warm,t)*energy+.048*glow;
   if(g==10){
     let blush=1.-smoothstep(.045,.32,length(vec2f(abs(q.x)-.6,(q.y-.1-(treatment.cheeks.y-.5)*.38)*1.7)));
     let tip=treatment.nose;
     let nose=1.-smoothstep(.016,.059,length(vec2f(q.x+.024*sign(key.x)+q.y*.43,q.y+.016)/vec2f(.4+1.2*tip.x,.2+1.6*tip.y)));
     skin=mix(skin,skin*vec3f(1.,.49,.5),treatment.cheeks.z*blush);
     skin=mix(skin,vec3f(.42,.115,.102)*(1.-max(0.,tip.z-.7)*1.8),nose*min(1.,tip.z/.7));
   }
   return vec4f(skin,select(245.,239.,g==10&&q.y<-.18)/255.);
 }
 if(g==3){
   let band=(treatment.hair.y-.5)*.14;
   let shine=1.-smoothstep(.072+band,.093+band,abs(n.y-.48-.12*n.x+.034*sin(p.x*244.+p.z*92.)));
   let hair=base*mix(vec3f(.54,.52,.89),vec3f(2.3,1.78,2.1),tone);
   return vec4f(hair*energy*(1.+(treatment.hair.x-.5)*(tone*2.-1.))+shine*(2.*treatment.hair.z)*vec3f(.092,.082,.127)*(.42+.58*tone)+.042*glow,244./255.);
 }
 let cloth=mix(shade,.62+.37*warm,tone)*base*energy;
 return vec4f(cloth+.033*glow,243./255.);
}
`;
export const celsFinishWGSL = `
fn celsFinish(p:vec2i,src:vec4f,z:f32)->vec3f{
 // Keep the jaw part of the skin for edge detection. Only its ink varies.
 let jaw=i32(round(src.a*255.))==239;
 let id=select(i32(round(src.a*255.)),245,jaw);
 if(id==246){return src.rgb;}
 let scale=clamp(f32(textureDimensions(paint).y)/480.,.82,3.);
 let key=normalize(style.terms.xy+vec2f(.0001));
 var ink=0.;
 var sum=src.rgb*2.;
 var weight=2.;
 for(var j=0;j<8;j++){
   let a=f32(j)*.785398;
   let d=vec2f(cos(a),sin(a));
   let pressure=.96-.32*dot(key,d);
   let width=select(pressure,2.8,id<243);
   let q=p+vec2i(round(d*scale*width));
   if(f32(q.x)<style.lens.z){continue;}
   let sample=colour(q);
   let code=i32(round(sample.a*255.));
   let other=select(code,245,code==239);
   if(id<243){
     if(other==id){sum+=sample.rgb;weight+=1.;}
   }else{
     let dz=metres(q)-z;
     if(other<243||other>246){ink=max(ink,.88*pressure);}
     else if(other!=246&&other!=id&&dz>=-.0005){ink=max(ink,.61*pressure);}
     else if(other==id&&dz>.052){ink=max(ink,.32*pressure);}
   }
 }
 if(id<243){return sum/weight;}
 let pigment=select(vec3f(.055,.034,.104)+src.rgb*.19,vec3f(.38,.145,.17),id==245);
 return mix(src.rgb,pigment,min(1.,ink)*select(1.,style.ink.w,jaw));
}
`;
