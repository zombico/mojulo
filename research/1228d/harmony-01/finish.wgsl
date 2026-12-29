// Reuse the two existing work surfaces in local coordinates. Footprint suppresses
// fine seams as they fall below a pixel. No screen-space wear or clock noise.
fn foundry(v:Surface,c:vec3f,n:vec3f,eye:vec3f,sun:f32,role:f32)->vec3f{
 let hull=role==1.;
 let q=v.rest*select(1.,.48,hull);
 let model=bodies[v.id].model;
 let local=abs(vec3f(dot(n,model[0].xyz),dot(n,model[1].xyz),dot(n,model[2].xyz)));
 let uv=select(select(q.xy,q.zy,local.x>local.z),q.xz,local.y>max(local.x,local.z));
 let tile=uv*select(vec2f(.68,1.21),vec2f(.245,.518),hull);
 let pitch=tile+vec2f(.13,.07);
 let footprint=max(fwidth(pitch),vec2f(.001));
 let edge=abs(fract(pitch+.5)-.5)/footprint;
 let groove=1.-smoothstep(.12,.98,min(edge.x,edge.y));
 let lip=1.-smoothstep(.18,1.14,abs(min(edge.x,edge.y)-1.31));
 let visibility=1.-smoothstep(.20,.51,max(footprint.x,footprint.y));
 let gritVal=textureSample(grit,repeatS,uv*.26).r;
 let mineralMark=textureSample(fractures,repeatS,uv*vec2f(.07,.28)).rg;
 let ash=select(1.-smoothstep(.3,5.2,q.y),.09,hull);
 let patina=(.94+.50*(gritVal-.5)+.21*(mineralMark.x-.5)-.35*mineralMark.y);
 let back=pow(1.-saturate(dot(n,eye)),3.);
 let light=s.key.rgb*sun*saturate(dot(n,s.sun.xyz));
 let sky=s.fill.rgb*(.7+.27*n.y);
 let glint=(sky+light)*(.06+.13*back+.093*lip*visibility);
 var colour=c*patina*(1.-.36*groove*visibility)+glint;
 colour=mix(colour,(colour+vec3f(.27,.155,.09))*.61,ash*.55);
 if(hull){
  let panel=floor(pitch+.5);
  let random=fract(sin(dot(panel,vec2f(71.1,19.3)))*189.1);
  let at=fract(pitch+.5)-.5;
  let hatch=1.-smoothstep(.29,.325,max(abs(at.x),abs(at.y)));
  let rib=1.-smoothstep(.19,.37,abs(fract(at.x*14.)-.5));
  colour*=.80+.31*random;
  colour*=1.-visibility*step(.72,random)*hatch*(.34+.52*rib);
  let paint=step(.68,random)*step(.18,at.x)*step(abs(at.y+.29),.04)*visibility;
  colour=mix(colour,(light+sky)*vec3f(.88,.39,.08),paint*.8);
  let tail=exp(-.03*pow(abs(q.x-24.7),2.)-.09*pow(abs(abs(q.z)-9.),2.));
  colour+=tail*vec3f(.018,.25,.47)*(.32+.48*abs(n.z));
 }
 if(role==3.){
  let lamp=exp(-.9*abs(length(v.rest.xz)-10.));
  colour+=s.fill.w*lamp*vec3f(.94,.31,.04);
 }
 return colour;
}
// Light and contact survive a camera turn. Test the receiver against the
// actual pair of lamp locations, including lamps outside the frame.
fn quarry(p:vec3f,n:vec3f,c:vec3f,g:f32,h:f32,sand:vec3f)->vec3f{
 var rgb=c;
 let d=distance(p,s.eye.xyz);
 let close=1.-smoothstep(120.,425.,d);
 let wall=smoothstep(.08,.6,1.-abs(n.y));
 let vein=smoothstep(.14,.63,sand.g);
 let gritNormal=normalize(n+vec3f(h,g,-h)*.93);
 let tilt=dot(gritNormal-n,s.sun.xyz);
 let strata=textureSampleLevel(fractures,repeatS,p.xz*.021+vec2f(.039,.057)*p.y,1.).rg;
 rgb*=1.+close*(.13+.87*wall)*(.65*(strata.x-.45)-.65*strata.y+.68*tilt-.46*vein+.49*(sand.r-.45));
 for(var i=3u;i<5u;i++){
   let q=p-s.fixtures[i].xyz;let r=length(q.xz);
   if(r<19.){
     rgb*=1.-.77*(1.-smoothstep(10.9,12.85,r));
     let ring=exp(-.52*abs(r-11.5))*smoothstep(10.8,12.,r);
     rgb+=vec3f(.82,.31,.061)*ring*s.fill.w*(.66+g*.68)*saturate(n.y);
   }
 }
 return rgb;
}
