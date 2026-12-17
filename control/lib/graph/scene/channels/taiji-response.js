// Kept separate from the two short-lived wake slots. Share the same world-space
// cylinder, material gains and Vayo wall limits between the GPU and loose debris.
export function mountTaijiResponse(T, host, fields, envelope, rate, reduced, glsl) {
  const entries = new Map();
  const uniform = {};
  const vector = key => {
    const v = new T.Vector4();
    (uniform[key] ??= {value:[]}).value.push(v);
    return v;
  };
  let shaders = false, debris = false;
  function register(f) {
    const g = f.influence;
    if (!g || !Object.values(g).some(Boolean)) return;
    shaders ||= !!(g.grass || g.water || g.cloth);
    debris ||= !!(g.dust || g.leaves || g.fire || g.fountain || g.debris);
    entries.set(f, {
      g, base:vector('uTjBase').set(0,0,0,0), axis:vector('uTjAxis'),
      flow:vector('uTjFlow'), gains:vector('uTjGains'),
      lo:vector('uTjLo'), hi:vector('uTjHi'),
    });
    f.branches?.forEach(register);
  }
  fields.forEach(register);
  if (shaders) {
    const wake = host.__mojWake ??= {emit() {}, tick() {}};
    const prior = wake.bind;
    wake.bind = shader => {
      Object.assign(shader.uniforms,uniform);
      const prefix = prior ? '#define mojWake mojPreviousWake\n'+prior(shader)+'\n#undef mojWake\n'
        : '#define MOJ_WAKE\nvec3 mojPreviousWake(vec3 p,float layer){return vec3(0.);}\n';
      return prefix+'#define TJ_COUNT '+entries.size+'\n'+glsl;
    };
  }
  if (debris) host.__mojTaijiWind = (u,x,y,z,kind) => {
    for (const {base:b,axis:a,flow,g,lo,hi} of entries.values()) {
      const gain = kind===0 ? g.leaves : kind===1 ? g.dust : g[kind];
      if (!gain || !b.w || x<lo.x || x>hi.x || y<lo.y || y>hi.y || z<lo.z || z>hi.z) continue;
      const dx=x-b.x, dy=y-b.y, dz=z-b.z;
      const h=dx*a.x+dy*a.y+dz*a.z;
      if (h<0 || h>=a.w) continue;
      const r=Math.sqrt(Math.max(0,dx*dx+dy*dy+dz*dz-h*h))/b.w;
      if (r>=1) continue;
      const k=gain*flow.w*(1-r*r)*(1-(h/a.w)**2);
      const speed=rate(flow.x,r,flow.y,lo.w,hi.w);
      u[0]+=k*(speed*(a.y*dz-a.z*dy)+a.x*flow.z);
      u[1]+=k*(speed*(a.z*dx-a.x*dz)+a.y*flow.z);
      u[2]+=k*(speed*(a.x*dy-a.y*dx)+a.z*flow.z);
    }
  };
  return (f,p,axis,t,world) => {
    const e=entries.get(f);
    if (!e) return;
    const {base,lo,hi,g}=e;
    if (!p) { base.w=0; return; }
    const colliders=world?.colliders;
    // Probe near the foot. Use the closest sampled wall in each direction as
    // a conservative bound. These limits approximate static walls, not doorways.
    if (!base.w || e.boxes!==colliders || base.x!==p[0] || base.y!==p[1] || base.z!==p[2]) {
      base.set(...p,f.radius);
      e.boxes=colliders;
      lo.set(-2e7,-2e7,-2e7,f.band);
      hi.set(2e7,2e7,2e7,f.width);
      if (colliders?.length) {
        const reach=Math.hypot(f.radius,f.height);
        const env=envelope(p,{reach,colliders,floor:p[2]-reach,n:24});
        for (const {n,c} of env.planes) for (let i=0;i<3;i++) {
          if (n[i]>0) lo.setComponent(i,Math.max(lo.getComponent(i),env.o[i]+c));
          if (n[i]<0) hi.setComponent(i,Math.min(hi.getComponent(i),env.o[i]-c));
        }
      }
    }
    const gain=reduced?.matches ? .3 : 1;
    e.axis.set(...axis,f.height);
    e.flow.set((f.chirality==='left'?-1:1)*f.turns*2*Math.PI,f.shear,f.lift,gain);
    e.gains.set(g.grass||0,g.cloth||0,g.water||0,t);
  };
}

export const responseGLSL = `
uniform vec4 uTjBase[TJ_COUNT],uTjAxis[TJ_COUNT],uTjFlow[TJ_COUNT];
uniform vec4 uTjGains[TJ_COUNT],uTjLo[TJ_COUNT],uTjHi[TJ_COUNT];
vec3 mojWake(vec3 p,float layer) {
  vec3 sum=mojPreviousWake(p,layer);
  for(int i=0;i<TJ_COUNT;i++) {
    vec4 b=uTjBase[i],a=uTjAxis[i],f=uTjFlow[i],g=uTjGains[i];
    if(b.w<=0. || any(lessThan(p,uTjLo[i].xyz)) || any(greaterThan(p,uTjHi[i].xyz))) continue;
    vec3 d=p-b.xyz;
    float h=dot(d,a.xyz);
    if(h<0. || h>=a.w) continue;
    vec3 radial=d-h*a.xyz;
    float r=length(radial)/b.w;
    if(r>=1.) continue;
    float k=f.w*(1.-r*r)*(1.-h*h/(a.w*a.w));
    float speed=f.x*(1.+f.y*(1.-2.*smoothstep(uTjLo[i].w-uTjHi[i].w,uTjLo[i].w+uTjHi[i].w,r)));
    vec3 wind=cross(a.xyz,radial)*speed+a.xyz*f.z;
    sum.xy+=k*wind.xy*mix(g.x,g.y,layer)*.23;
    if(g.z>0.) {
      vec2 wave=vec2(cos(speed*g.w),sin(speed*g.w));
      sum.z+=g.z*k*.045*min(1.,abs(speed))*dot(radial.xy/b.w,wave);
    }
  }
  return clamp(sum,-1.,1.);
}
`;
