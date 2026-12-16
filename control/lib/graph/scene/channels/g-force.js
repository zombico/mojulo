// Filter velocity changes in world coordinates. Camera orbit alone must
// never generate acceleration. Seconds, metres and world-space velocity.
export function accelerationLens(T, assaultOnly = false) {
  const previous=new T.Vector3(),accel=new T.Vector3(),filtered=new T.Vector3();
  const inverse=new T.Quaternion(),screen=new T.Vector3();
  let last,owner;
  function reset(){last=owner=undefined;filtered.set(0,0,0);screen.set(0,0,0);}
  function sample(body,t) {
    const v=body?.v;
    if(!v||body.downed||body.gone||!Number.isFinite(t)||!Number.isFinite(v[0]+v[1]+v[2])){reset();return;}
    const dt=t-last;
    if(owner!==body||dt<0||dt>.25){
      reset();owner=body;previous.fromArray(v);last=t;return;
    }
    if(!dt)return;
    accel.fromArray(v).sub(previous);
    previous.fromArray(v);last=t;
    // Reject coasting and ordinary gait. Bound impulse response even for
    // a quick boost applied on a single simulation tick.
    const change=accel.length();
    let load=Math.max(0,change-10*dt);
    if(assaultOnly){
      // Ignore steering, braking and lateral impulses even at high speed.
      const speed=Math.hypot(v[0],v[1],v[2]);
      const forward=(accel.x*v[0]+accel.y*v[1]+accel.z*v[2])/Math.max(1,speed);
      if(!body.ab || speed<50 || forward<=28*dt){filtered.set(0,0,0);return;}
      load=forward-28*dt;
    }
    const attack=1-Math.exp(-load/12);
    const target=1-Math.exp(-load/(dt*145));
    filtered.multiplyScalar(Math.exp(-dt/.115));
    if(load>0)filtered.lerp(accel.multiplyScalar(target/change),attack);
  }
  function project(camera,strength=1){
    camera.getWorldQuaternion(inverse).invert();
    screen.copy(filtered).applyQuaternion(inverse);
    screen.z*=-1;
    return screen.multiplyScalar(Math.max(0,Math.min(1.4,strength)));
  }
  return {sample,project,reset};
}

// Integrated into the existing composite. Drawn UI layers stay independent.
export const accelerationGLSL=`
uniform vec3 uForce;
uniform float uFlightTime;
// One narrow glint per active cell, travelling with apparent scene motion.
// Keep the entire swept segment inside its cell to avoid clipped tails.
float grit(vec2 uv,vec2 aspect,vec2 flow,float load){
  vec2 tile=uv*aspect*4.6;
  vec2 cell=floor(tile);
  vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.11369,.13787));
  h+=dot(h,h.yzx+19.19);
  vec3 seed=fract((h.xxy+h.yzz)*h.zyx);
  float age=fract(seed.z+uFlightTime*(2.6+seed.y*2.));
  float fade=smoothstep(0.,.18,age)*(1.-smoothstep(.65,1.,age));
  vec2 axis=flow/max(.001,length(flow));
  vec2 q=fract(tile)-.5-(seed.xy-.5)*.34;
  float along=dot(q,axis)-(age-.5)*.37;
  float across=dot(q,vec2(-axis.y,axis.x));
  float len=(.035+.108*seed.x)*load;
  float px=4.6/uRes.y;
  float line=1.-smoothstep(.08*px,1.03*px,abs(across));
  return line*(1.-smoothstep(0.,len,abs(along)))*fade*load*(.23+.5*seed.y);
}
vec4 gradeBase(vec2 uv){
  vec2 p=uv-.5;
  vec2 a=vec2(uRes.x/uRes.y,1.);
  float edge=smoothstep(.195,.69,length(p*a));
  vec2 delta=(p*uForce.z*.197+uForce.xy/a*.126)*edge;
  vec4 base=softened(uv);
  vec3 glow=texture2D(tB,uv).rgb;
  if(dot(delta*uRes,delta*uRes)>1.){
    vec3 colour=base.rgb;
    for(int i=1;i<=14;i++){
      float q=float(i)/14.;
      vec2 at=uv-delta*q;
      if(any(lessThan(at,vec2(0.)))||any(greaterThan(at,vec2(1.)))) at=uv;
      float weight=1.-.65*q;
      colour+=texture2D(tC,at).rgb*weight;
      glow+=texture2D(tB,at).rgb*weight;
    }
    base.rgb=colour/10.125;
    glow/=10.125;
  }
  base.rgb+=uBloom*glow;
  float load=smoothstep(.13,.92,length(uForce))*smoothstep(.29,.56,length(p*a));
  if(load>.01 && length(delta)>.001)base.rgb+=vec3(.69,.83,1.)*grit(uv,a,delta,load);
  return base;
}
`;
