// The analytic crescent and the sampled blade use the same light profile.
// UV.x is sweep progress for arcs and normalised sample age for live trails.
export function slashSurface(T,L,coreWidth,trail=false,wave=false){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    uniforms:{uCore:{value:new T.Color(L.ramp[0])},uHue:{value:new T.Color(L.ramp[1])},
      uDeep:{value:new T.Color(L.ramp[2])},uHead:{value:1},uFade:{value:1},uCoreW:{value:coreWidth}},
    vertexShader:`varying vec2 vUv;
void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;
uniform vec3 uCore,uHue,uDeep;
uniform float uHead,uFade,uCoreW;
void main(){
 float a=vUv.x;
 ${wave?`float age=pow(abs(a*2.-1.),2.);
 float r=vUv.y;`:trail?`float age=clamp(a,0.,1.);
 float r=vUv.y;`:`
 if(a>uHead)discard;
 float f=clamp(a/max(.001,uHead),0.,1.);
 float k=min(1.,pow(max(.0,sin(3.14159*f))/max(.001,sin(3.14159*a)),.75));
 float r=1.-(1.-vUv.y)/max(.001,k);
 float age=1.-f;`}
 float aa=clamp(fwidth(r)*.68,.003,.055);
 float edge=abs(r-.884);
 float spine=1.-smoothstep(.11*uCoreW,.27*uCoreW+aa,edge);
 float glow=exp(-abs(r-.875)*9.)+.22*exp(-abs(r-.74)*4.);
 float wake=sin(16.*age+2.);
 float trace=exp(-abs(r-.59-.058*wake)*58.)*smoothstep(.1,.47,age);
 float threads=exp(-abs(r-.32-.12*age)*71.)*smoothstep(.19,.38,age);
 float taper=smoothstep(.0,.08,r)*(1.-smoothstep(.956,1.,r));
 float head=exp(-age*10.);
 float life=pow(max(0.,1.-age),.72)*uFade;
 vec3 light=uDeep*.28+uHue*(1.03*glow+1.12*trace+.88*threads+.39*head)+uCore*(1.48*spine+.34*head*glow);
 gl_FragColor=vec4(light*taper*life,taper*life);
}`
  });
}

// A short directional contact streak contracts to a coloured hairline.
// Track a target's translation without adding a decal to its materials.
export function mountCuts(T,scene,reduced=false){
  const pool=[];
  function make(){
    const mat=new T.ShaderMaterial({
      transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      blending:T.AdditiveBlending,
      uniforms:{tint:{value:new T.Color()},age:{value:0},gain:{value:1}},
      vertexShader:`varying vec2 v;
void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;
uniform vec3 tint;
uniform float age,gain;
void main(){
 float flash=exp(-age*19.);
 float tip=1.-smoothstep(.0,1.,abs(v.x));
 float d=abs(v.y)/(tip+.03);
 float core=exp(-d*(19.-11.*flash));
 float edge=exp(-d*4.);
 float star=exp(-abs(v.x)*67.-abs(v.y)*4.)*flash;
 float split=exp(-abs(v.y-.27+.12*v.x)*32.)*smoothstep(.14,.73,abs(v.x));
 float a=tip*(edge*1.17+core+split*.87)+star;
 gl_FragColor=vec4(mix(tint,vec3(1.),min(1.,core+star)),a*gain*(1.-smoothstep(.14,.44,age)));
 #include <colorspace_fragment>
}`
    });
    const m=new T.Mesh(new T.PlaneGeometry(1,1),mat);
    m.raycast=()=>{};m.renderOrder=9;m.frustumCulled=false;scene.add(m);
    return m;
  }
  function draw(world){
    let n=0;
    const hits=world.clashes||[];
    for(let i=hits.length-1;i>=Math.max(0,hits.length-64)&&n<8;i--){
      const c=hits[i],t=world.time-c.t;
      if(!c.cut||t<0||t>=.44)continue;
      const m=pool[n]??(pool[n]=make());n++;
      const {swing,size,offset}=c.cut;
      const target=world.byId?.[c.target];
      if(target?.transform&&offset)m.position.fromArray(target.transform.pos).add(new T.Vector3(...offset));
      else m.position.fromArray(c.pos);
      const a=Math.atan2(-c.dir[1],-c.dir[0]);
      const angle=swing==='up'||swing==='left'?.79:swing==='forward'||swing==='around'?-.24:-.79;
      m.rotation.set(Math.PI/2,-angle,a,'ZYX');
      const pulse=reduced?0:Math.exp(-t*11);
      m.scale.set(size*(1.18+1.17*pulse),size*(.24+.4*pulse),1);
      const U=m.material.uniforms;
      U.tint.value.setHex(c.fxColor??0xffba56);
      U.age.value=t;U.gain.value=reduced?.46:1;
      m.visible=!target?.gone;
    }
    for(;n<pool.length;n++)pool[n].visible=false;
  }
  function dispose(){for(const m of pool){scene.remove(m);m.material.dispose();m.geometry.dispose()}pool.length=0}
  return {draw,dispose};
}

export function slashGeometry(THREE,arc,R,W,crescent) {
  const N = 72, a0 = arc[0] * Math.PI / 180, a1 = arc[1] * Math.PI / 180, pos = new Float32Array((N + 1) * 2 * 3), uv = new Float32Array((N + 1) * 2 * 2), idx = [];
  for (let i = 0; i <= N; i++) { const t = i / N, a = a0 + (a1 - a0) * t, w = W * crescent * Math.pow(Math.sin(Math.PI * t), 0.75);
    for (let j = 0; j < 2; j++) { const r = j ? R : R - w, k = i * 2 + j; pos[k * 3] = Math.cos(a) * r; pos[k * 3 + 1] = Math.sin(a) * r; pos[k * 3 + 2] = 0; uv[k * 2] = t; uv[k * 2 + 1] = j; }
    if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}

export const bladeTrailSource=`function __trailMake(e) {
  const N = __TRAIL.samples * __TRAIL.sub, g = new THREE.BufferGeometry(), idx = [];
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(N * 2 * 2), 2));
  for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
  g.setIndex(idx); g.setDrawRange(0, 0);
  const L = __slashRamp(e.rule.strikeFx.color, 'impact', __SLASH_B);
  const mat = __slashMat(L,true);
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.raycast = function () {}; m.renderOrder = 6; scene.add(m);
  return { m, pts: [] };
}
const __trA = new THREE.Vector3();
// (a frame's blade kept as it was: the curve the trail is drawn through gives what lies between, __trailDraw)
function __trailKeep(R, A, B, t) {
  const P = R.pts, last = P[P.length - 1];
  if (last && t - last.t < 1e-6) return;
  P.push({ a: A.clone(), b: B.clone(), t });
  while (P.length > __TRAIL.samples) P.shift();
}
// (drawn through a curve: each kept blade's root and end joined to the next by a Catmull-Rom of its neighbours, its sub a
// span, so the trail's edges are round, never a run of chords)
const __trC = (a, b, c, d, t, out) => { const t2 = t * t, t3 = t2 * t; return out.set(
  0.5 * (2 * b.x + (-a.x + c.x) * t + (2 * a.x - 5 * b.x + 4 * c.x - d.x) * t2 + (-a.x + 3 * b.x - 3 * c.x + d.x) * t3),
  0.5 * (2 * b.y + (-a.y + c.y) * t + (2 * a.y - 5 * b.y + 4 * c.y - d.y) * t2 + (-a.y + 3 * b.y - 3 * c.y + d.y) * t3),
  0.5 * (2 * b.z + (-a.z + c.z) * t + (2 * a.z - 5 * b.z + 4 * c.z - d.z) * t2 + (-a.z + 3 * b.z - 3 * c.z + d.z) * t3)); };
const __trR = new THREE.Vector3(), __trE = new THREE.Vector3();
function __trailDraw(R) {
  const now = __world.time, P = R.pts, life = R.life || __TRAIL.life, SUB = __TRAIL.sub;
  while (P.length && now - P[0].t > life) P.shift();
  const g = R.m.geometry, pos = g.attributes.position, uv = g.attributes.uv, n = P.length;
  if (n < 2) { g.setDrawRange(0, 0); return; }
  // (newest first: the samples walked from the blade back along the trail, each span cut in SUB)
  let v = 0;
  for (let i = 0; i < n - 1; i++) {
    const s0 = P[Math.min(n - 1, n - i)], s1 = P[n - 1 - i], s2 = P[n - 2 - i], s3 = P[Math.max(0, n - 3 - i)];
    for (let k = 0; k < (i === n - 2 ? SUB + 1 : SUB); k++) {
      const f = k / SUB, t = s1.t + (s2.t - s1.t) * f, u = Math.min(1, (now - t) / life), w = __TRAIL.taper * Math.pow(u, 0.7);
      __trC(s0.a, s1.a, s2.a, s3.a, f, __trR); __trC(s0.b, s1.b, s2.b, s3.b, f, __trE);
      __trA.lerpVectors(__trR, __trE, Math.max(__TRAIL.root, w));
      pos.setXYZ(v * 2, __trA.x, __trA.y, __trA.z); pos.setXYZ(v * 2 + 1, __trE.x, __trE.y, __trE.z);
      uv.setXY(v * 2, u, 0); uv.setXY(v * 2 + 1, u, 1); v++;
    }
  }
  pos.needsUpdate = true; uv.needsUpdate = true; g.setDrawRange(0, (v - 1) * 6);
}
`;
