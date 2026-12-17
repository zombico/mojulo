// FX Lab stellar studies. All distances and structure inputs come from the view planners.
// Frame slots hold camera, time, exposure, layer visibility, viewport and model parameters.
export const shared = /* wgsl */ `
struct Frame { cam:vec4f, right:vec4f, up:vec4f, look:vec4f, size:vec4f, a:vec4f, b:vec4f }
@group(0) @binding(0) var<uniform> frame:Frame;
@vertex fn vertex(@builtin(vertex_index) i:u32)->@builtin(position) vec4f {
  return vec4f(array(vec2f(-1.,-1.),vec2f(3.,-1.),vec2f(-1.,3.))[i],0.,1.);
}
// Y up, in the same camera frame as the existing science views.
fn seed3(p:vec3f)->f32{
  let k=fract(p*.1031); let p2=k+dot(k,k.yzx+33.33); return fract((p2.x+p2.y)*p2.z);
}
fn grain3(p:vec3f)->f32{
  var i=floor(p); var f=fract(p);f=f*f*(3.-2.*f);
  var a=vec3f(1.,0.,0.); var b=a.zxy; var c=a.yzx;
  return mix(mix(mix(seed3(i),seed3(i+a),f.x),mix(seed3(i+b),seed3(i+a+b),f.x),f.y),
             mix(mix(seed3(i+c),seed3(i+c+a),f.x),mix(seed3(i+c+b),seed3(i+c+a+b),f.x),f.y),f.z);
}
fn turn(p:vec2f, a:f32)->vec2f{return vec2f(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a));}
fn sq(a:f32)->f32{return a*a;}
fn direction(pos:vec2f)->vec3f{
  var uv=(2.*pos-frame.size.xy)/frame.size.y;
  return normalize(mat3x3f(frame.right.xyz,frame.up.xyz,frame.look.xyz)*vec3f(uv*tan(.5*frame.cam.w),1.));
}
// Stars indexed in angular cells. Rare bright stars have a four-point diffraction pattern.
fn stars(d:vec3f, scale:f32)->vec3f{
  var q=d*scale; var cell=floor(q);
  var s=seed3(cell);
  if(s<.953){return vec3f(0.);}
  var offset3=fract(q)-.5;
  var off=vec2f(dot(offset3,frame.right.xyz),dot(offset3,frame.up.xyz));
  var k=pow(s,119.);
  var r=length(off);
  var spark=exp(-sq(r*14.))+.12*exp(-r*6.);
  spark+=pow(k,6.)*(exp(-abs(off.x)*90.-abs(off.y)*7.)+exp(-abs(off.y)*90.-abs(off.x)*7.));
  return mix(vec3f(.48,.7,1.),vec3f(1.,.64,.33),seed3(cell+19.))*k*spark;
}
fn develop(c:vec3f)->vec3f{

  return pow(c/(1.+c),vec3f(.46));
}
`;

export const spiral = shared + /* wgsl */ `
@fragment fn main(@builtin(position) pixel:vec4f)->@location(0) vec4f{
  let pos=vec2f(pixel.x,frame.size.y-pixel.y);
  var rd=direction(pos); var ro=frame.cam.xyz;
  var b=dot(ro,rd); var disc=b*b-dot(ro,ro)+sq(frame.size.z);
  var col=vec3f(0.); var tr=vec3f(1.);
  if(disc>0.){
    var a=max(0.,-b-sqrt(disc)); var stop=-b+sqrt(disc);
    // Clip the interval to the emitting slab, including nearly edge-on views.
    if(abs(rd.y)>.0001){
      var mid=-ro.y/rd.y; var span=frame.a.y*3.5/abs(rd.y);
      a=max(a,mid-span);stop=min(stop,mid+span);
    }
    let steps=i32(clamp(ceil((stop-a)*4.),32.,96.));
    let ds=max(0.,stop-a)/f32(steps);
    var jitter=seed3(vec3f(pos,17.));
    for(var i=0;i<steps&&ds>0.;i++){
      var p=ro+rd*(a+(f32(i)+.24+.52*jitter)*ds);
      var r=length(p.xz);
      var h=p.y/frame.a.y;
      var xy=turn(p.xz,-.042*frame.right.w);
      var winding=log(1.+r*.52)/frame.a.w;
      var armSpace=turn(xy,-winding);
      var phase=atan2(armSpace.y,armSpace.x);
      var cloud=grain3(vec3f(xy*.92,h*.38));
      var strand=grain3(vec3f(xy*3.8,h*.66)+cloud*2.);
      var grain=seed3(floor(vec3f(xy*28.,h*5.)));
      var phi=frame.a.z*phase+(cloud-.5)*1.9+.42*(strand-.5);
      var arm=pow(.5+.5*cos(phi),4.)+.23*pow(.5+.5*cos(2.*phi+.7),6.);
      var dust=pow(.5+.5*cos(phi+.78),6.)*(.08+2.4*cloud*strand);
      var radial=exp(-r/(frame.a.x*1.32))*(1.-smoothstep(.68*frame.size.z,frame.size.z,r));
      var plane=exp(-h*h*1.45);
      var disk=plane*radial*smoothstep(.7,3.,r);
      var glow=arm*disk*(.17+sq(cloud)*sq(strand)*9.);
      var points=pow(grain,28.)*13.;
      var hii=smoothstep(.48,.75,cloud)*smoothstep(.58,.85,strand);
      var source=vec3f(.14,.4,1.25)*glow*(.65+points);
      source+=vec3f(1.,.16,.38)*disk*hii*(.15+arm)*4.3;
      source+=vec3f(.51,.62,.98)*disk*(.029+points*.045);
      var bar=exp(-sq(xy.x/frame.b.x)-sq(xy.y/(frame.b.x*.34))-h*h*.69);
      let bulge=exp(-length(p)/(.53*frame.b.y))*(1.-smoothstep(1.3,3.5,abs(h)));
      source+=vec3f(1.,.48,.15)*(bar*.26+bulge*.86)*(1.+.21*points);
      source+=vec3f(1.,.88,.57)*exp(-length(p)/(.134*frame.b.y))*30.;
      col+=tr*source*ds;
      tr*=exp(-frame.look.w*vec3f(1.3,1.82,2.65)*ds*(dust+.07)*radial*exp(-h*h*4.)*4.);
    }
  }
  col+=tr*(vec3f(.0004,.0008,.0027)+stars(rd,105.)+stars(rd,245.)*.38);
  return vec4f(develop(col*frame.up.w),1.);
}
`;

export const birth = shared + /* wgsl */ `
@fragment fn main(@builtin(position) pixel:vec4f)->@location(0) vec4f{
  let pos=vec2f(pixel.x,frame.size.y-pixel.y);
  var rd=direction(pos); var ro=frame.cam.xyz;
  var b=dot(ro,rd); var disc=b*b-dot(ro,ro)+sq(frame.size.z);
  var c=vec3f(0.); var tr=vec3f(1.);
  if(disc>0.){
    var dt=2.*sqrt(disc)/56.;
    var offset=.28+.44*seed3(vec3f(pos,7.));
    for(var i=0;i<56;i++){
      var p=ro+rd*(-b-sqrt(disc)+dt*(f32(i)+offset));
      var r=length(p); var h=p.y; var y=abs(h); var x=length(p.xz);
      var envelope=1.-smoothstep(4.5,frame.size.z,r);
      var cloudCoord=p*vec3f(.84,.46,.84);
      var clouds=grain3(cloudCoord+vec3f(12.,-.07*frame.right.w,7.));
      var wisps=grain3(cloudCoord*3.8+clouds*2.);
      var n=.51*clouds+.32*wisps+.17*grain3(cloudCoord*11.+wisps);
      var cone=x-(.23+y*(frame.a.w+.05))+(n-.5)*1.42;
      var wall=exp(-abs(cone)*3.7)*smoothstep(.26,1.6,y);
      var hollow=1.-smoothstep(-.44,.12,cone);
      var lane=exp(-sq(h/(.055*x+.095)))*exp(-x*.37)*frame.a.y*envelope;
      var density=smoothstep(.37,.78,n)*envelope*(1.-.96*hollow);
      var edge=exp(-abs(n-.57)*22.);
      var ember=vec3f(1.,.194,.039);
      var blue=vec3f(.049,.55,1.34);
      var src=ember*density*(.007+.19*edge)*exp(-r*.26);
      src+=mix(ember,blue,smoothstep(.3,3.8,y))*wall*(.017+3.35*sq(n)*edge)*envelope;
      src+=vec3f(.03,.11,.54)*hollow*sq(wisps)*envelope;
      src+=vec3f(1.,.29,.04)*lane*(.06+.78*sq(wisps));
      src+=vec3f(1.,.88,.49)*exp(-sq(r/frame.a.x)*.63)*32.;
      var belt=exp(-sq(h/(.04*x+.07)))*smoothstep(1.1,3.,x)*envelope;
      src*=1.-belt*.97;
      tr*=exp(-dt*belt*vec3f(1.15,1.7,2.3));
      c+=tr*src*dt;
      tr*=exp(-dt*(density*vec3f(.28,.49,.69)+lane*vec3f(.68,1.,1.45)));
    }
  }
  // Resolve the sub-step jet at closest approach to the polar axis.
  var tJet=max(0.,-dot(ro.xz,rd.xz)/max(.000001,dot(rd.xz,rd.xz)));
  var atJet=ro+tJet*rd;
  var yJet=abs(atJet.y);
  var jet=frame.look.w*exp(-sq(length(atJet.xz)/(.035+.012*yJet)))*(1.-smoothstep(3.,frame.size.z,yJet));
  c+=vec3f(.19,.58,1.4)*jet*frame.a.z*(1.+.62*sin(5.*yJet-frame.right.w*4.));
  var sky=vec2f(dot(rd,frame.right.xyz),dot(rd,frame.up.xyz));
  c+=vec3f(1.,.66,.26)*(.35*exp(-length(sky)*30.)+.32*exp(-abs(sky.y)*620.-abs(sky.x)*10.));
  c+=tr*(vec3f(.0007,.001,.005)+stars(rd,115.)+stars(rd,207.)*.45);
  return vec4f(develop(c*frame.up.w),1.);
}
`;

export const globe = shared + /* wgsl */ `
// Integrate the bright, narrow channels by closest approach along each view ray.
// This keeps the cores continuous even between widely spaced volume samples.
fn channel(t:f32, axis:vec3f, side:vec3f, up:vec3f, id:f32, fork:f32)->vec3f{
  var a=t*6.3+id*2.1+frame.right.w*1.8;
  var w=.13*sin(a)+.054*sin(2.7*a+id)+.022*sin(t*49.+id+frame.right.w*5.);
  var z=.12*cos(a*.84+id)+.047*cos(t*15.+frame.right.w*3.+id)+.019*cos(t*61.+id-frame.right.w*4.);
  w+=fork*smoothstep(.51,.99,t)*.24;
  return normalize(axis+side*w+up*z)*t;
}
@fragment fn main(@builtin(position) pixel:vec4f)->@location(0) vec4f{
  let pos=vec2f(pixel.x,frame.size.y-pixel.y);
  var d=direction(pos); var o=frame.cam.xyz/(frame.size.z*.96);
  var q=o-dot(d,o)*d;
  var r=length(q);
  var violet=mix(vec3f(.18,.028,.73),vec3f(.09,.32,.92),frame.a.x); var rose=mix(vec3f(1.1,.032,.19),vec3f(.55,.72,1.),frame.a.x); var ice=vec3f(.17,.59,1.);
  var bg=vec3f(.00065,.00044,.003)+violet*.016*exp(-sq(r-.84)*7.);
  var c=bg;
  if(r<1.05){
    for(var i=0;i<15;i++){
      var id=f32(i)+1.;
      var h=(id-8.)/7.55; var a=id*2.39996+.19*sin(id+frame.right.w*.63)+.097*frame.right.w;
      var axis=vec3f(cos(a)*sqrt(1.-h*h),h,sin(a)*sqrt(1.-h*h));
      var side=vec3f(-sin(a),0.,cos(a)); var up=cross(axis,side);
      for(var j=0;j<2;j++){
        if(j==1&&(i>8||frame.look.w<.5)){break;}
        var fork=f32(j); var best=10.; var along=0.;
        var p=axis*.08;
        for(var k=1;k<=24;k++){
          var t=.08+.92*f32(k)/24.;
          var next=channel(t,axis,side,up,id,fork);
          var v=next-p;
          var delta=p-q-d*dot(p,d);
          v-=d*dot(v,d);
          var f=clamp(-dot(delta,v)/max(1e-8,dot(v,v)),0.,1.);
          var dist=length(delta+v*f);
          if(dist<best){best=dist;along=t-(1.-f)*.92/24.;}
          p=next;
        }
        var power=(1.-.67*fork)*(.7+.3*cos(3.*frame.right.w+id*12.+along*5.));
        var tip=length(p-q-d*dot(p,d));
        var tint=mix(ice,rose,smoothstep(.56,.98,along));
        c+=power*(tint*(2.8*exp(-sq(best*255.))+.43*exp(-best*82.))
          +violet*.135*exp(-best*22.)+rose*(.56*exp(-tip*27.)+3.*exp(-tip*135.)));
      }
    }
    var fres=1.-sqrt(max(0.,1.-r*r));
    var n=q-d*(1.-fres);
    var glint=dot(n,normalize(-d-.74*frame.right.xyz+.84*frame.up.xyz));
    c+=ice*.064*pow(fres,3.)+vec3f(.44,.58,.98)*(.17*pow(max(0.,glint),98.)+.62*pow(max(0.,glint),470.));
    c=mix(c,bg,smoothstep(.998,1.005,r));
  }
  c+=mix(ice,rose,.5+.47*sin(dot(q,frame.right.xyz)*5.))*exp(-abs(r-1.)*240.)*.54;
  c*=smoothstep(.116,.124,r);
  c+=rose*(.86*exp(-abs(r-.119)*48.)+.17*exp(-r*6.));
  c+=ice*(1.8*exp(-abs(r-.119)*246.)+.32*exp(-sq(r*15.)));
  return vec4f(develop(c*frame.up.w),1.);
}
`;
