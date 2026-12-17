struct Reach { @builtin(position) clip:vec4f, @location(0) p:vec3f, @location(1) d:vec3f }
@vertex fn reachV(@location(0) p:vec3f,@location(1) d:vec3f)->Reach{
  var o:Reach;o.p=p;o.clip=u.vp*vec4f(p,1.);o.d=d;return o;
}
@fragment fn reachF(i:Reach)->@location(0) vec4f{
  let normal=normalize(cross(dpdx(i.p),dpdy(i.p)));
  if(i.d.x<.009){discard;}
  let p=i.p.xy;
  let t=u.extra.y;
  let v=i.d.yz;
  let h=fract(t*.64);let j=fract(h+.5);
  let a=p-v*(h-.5)*.64;
  let b=p-v*(j-.5)*.64;
  let n=mix(fb(a*3.1),fb(b*3.1),abs(2.*h-1.));
  let grain=vn(p*vec2f(16.,22.)+n*2.6-t*.55);
  let toEye=normalize(u.eye.xyz-i.p);
  let fresnel=pow(1.-clamp(toEye.z+.15*(grain-.5),0.,1.),3.);
  let base=mix(vec3f(.09,.36,.33),vec3f(.014,.104,.137),smoothstep(.05,1.3,i.d.x));
  let glass=mix(base,vec3f(.44,.64,.74),.11+.59*fresnel);
  let offset=p-REACH_SOURCE;
  let wash=fb(vec2f(offset.x-t*1.56,offset.y*2.8)+.56*n);
  let churn=REACH_FOAM*exp(-.43*offset.x*offset.x-.34*offset.y*offset.y);
  let steep=smoothstep(.08,.49,length(normal.xy));
  let rapids=steep*smoothstep(.55,2.6,length(v))*smoothstep(.43,.82,n+.22*grain);
  let foam=.64*rapids+churn*(.34+smoothstep(.24,.8,wash+.16*grain))+.26*smoothstep(.8,.97,grain)*smoothstep(.55,.85,n);
  let col=mix(glass*(.69+.56*n+.21*grain),vec3f(.8,.94,1.),clamp(foam,0.,1.));
  return vec4f(shown(hazed(u,col,i.p)).rgb,REACH_BLEND*smoothstep(.009,.07,i.d.x)*(.71+.23*fresnel+.05*churn));
}
struct Bead { @builtin(position) clip:vec4f, @location(0) uv:vec2f, @location(1) data:vec3f }
@vertex fn beadV(@builtin(vertex_index) vi:u32,@location(0) centre:vec4f,@location(1) vel:vec4f,@location(2) data:vec4f)->Bead{
  let q=array(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(1,-1),vec2f(1,1),vec2f(-1,1))[vi];
  let side=u.right.xyz;let up=u.up.xyz;
  let dir=normalize(vec2f(dot(side,vel.xyz),dot(up,vel.xyz))+vec2f(.0001));
  let xy=vec2f(dir.y,-dir.x)*q.x+dir*q.y*vel.w;
  var p=centre.xyz+centre.w*(side*xy.x+up*xy.y);
  if(data.x==1.){p=centre.xyz+vec3f(q*centre.w,0.);}
  if(data.x==3.){
    let angle=vel.x+(q.x+1.)*.03739991;
    let h=(q.y+1.)*.5;
    let edge=mix(vel.y,vel.z,(q.x+1.)*.5);
    p=centre.xyz+vec3f(vec2f(cos(angle),sin(angle))*centre.w*(.84+.54*h*h),edge*h);
  }
  var o:Bead;o.clip=u.vp*vec4f(p,1.);o.uv=q;o.data=data.xyz;return o;
}
@fragment fn beadF(i:Bead)->@location(0) vec4f{
  if(i.data.x==3.){
    let h=i.uv.y*.5+.5;
    let film=vn(i.uv*vec2f(.55,3.)+i.data.z*43.);
    return vec4f(mix(vec3f(.21,.56,.63),vec3f(1.1,1.35,1.5),h*h+.19*film),i.data.y*(.46+.63*film));
  }
  let r=length(i.uv);
  if(r>1.){discard;}
  if(i.data.x==1.){
    let ring=1.-smoothstep(.025,.14,abs(r-.83));
    return vec4f(.64,.88,.97,ring*i.data.y);
  }
  let haze=fb(i.uv*2.1+i.data.z*37.-u.extra.y*.41);
  if(i.data.x==2.){return vec4f(.84,.93,1.,(1.-r*r)*haze*i.data.y);}
  let glint=1.-smoothstep(.04,.52,length(i.uv-vec2f(-.25,.32)));
  return vec4f(vec3f(.61,.85,.95)+glint*.93,(1.-smoothstep(.64,1.,r))*i.data.y);
}
