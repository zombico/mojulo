// Rendrant wide plank field from cd8e416c. Preserve the filtering and
// palette transfer. Add joint relief and roughness for the live light.
export const plankGLSL = `
    const vec3 oakA=vec3(.64,.41,.26),oakB=vec3(.84,.64,.41);
    uint stepWood(uint h,uint x){
      return (h^(x+0x9e3779b9u+(h<<6u)+(h>>2u)))*0x01000193u;
    }
    float woodHash(uint x,uint y){
      uint h=stepWood(stepWood(0x811c9dc5u,x),y);
      h^=h>>15u;h*=0x2c1b3c6du;h^=h>>12u;
      return float(h)/4294967296.;
    }
    float joint(float x,float w,float footprint){
      float d=abs(fract(x-w*.5+.5)-.5);
      return clamp((.5*w+.5*footprint-d)/footprint,0.,min(1.,w/footprint));
    }
    vec3 plank(vec2 coord,out float relief,out float rough){
      vec2 st=vec2(coord.x,-coord.y);
      vec2 fw=max(vec2(1.e-6),fwidth(st)*vec2(1.,12.));
      float rowY=fract(st.y)*12.;
      uint row=uint(floor(rowY)),id=row*31u;
      float seed=float(id);
      float u=fract(st.x+.9*woodHash(row,7u)),y=fract(rowY);
      float seam=1.-.38*max(joint(y,.035,fw.y),joint(u,.012,fw.x));
      float grain=.92+.08*sin(y*37.+seed*11.+sin(u*3.+seed)*2.)*(1.-smoothstep(.05,.20,fw.y))+.03*sin(u*.7+seed*5.);
      relief=.006*seam+.0015*grain;
      rough=.42+.4*(1.-grain)+.5*(1.-seam);
      vec3 c=mix(oakA,oakB,.25*woodHash(id,9u))*(.86+.24*woodHash(id,3u))*grain*seam;
      return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));
    }
`;
export const plankWGSL = /* wgsl */`
fn woodStep(h: u32, x: u32) -> u32 {
  return (h ^ (x + 0x9e3779b9u + (h << 6u) + (h >> 2u))) * 0x01000193u;
}
fn woodHash(x: u32, y: u32) -> f32 {
  let h = woodStep(woodStep(0x811c9dc5u, x), y);
  let k = (h ^ (h >> 15u)) * 0x2c1b3c6du;
  return f32(k ^ (k >> 12u)) / 4294967296.0;
}
fn woodJoint(x: f32, w: f32, footprint: f32) -> f32 {
  let d = abs(fract(x - w * 0.5 + 0.5) - 0.5);
  return clamp((0.5 * (w + footprint) - d) / footprint, 0.0, min(1.0, w / footprint));
}
fn woodRGB(rgb: u32) -> vec3f {
  return vec3f(vec3u(rgb >> 16u, (rgb >> 8u) & 255u, rgb & 255u)) / 255.0;
}
fn widePlank(uv: vec2f, footprint: vec2f, a: f32, b: f32) -> vec4f {
  let fw = max(vec2f(0.000001), footprint * vec2f(1.0, 12.0));
  let y = fract(uv.y) * 12.0;
  let row = u32(floor(y)); let id = row * 31u; let seed = f32(id);
  let x = fract(uv.x + 0.9 * woodHash(row, 7u));
  let seam = 1.0 - 0.38 * max(woodJoint(fract(y), 0.035, fw.y), woodJoint(x, 0.012, fw.x));
  let grain = 0.92 + 0.08 * sin(fract(y) * 37.0 + seed * 11.0 + sin(x * 3.0 + seed) * 2.0)
    * (1.0 - smoothstep(0.05, 0.20, fw.y)) + 0.03 * sin(x * 0.7 + seed * 5.0);
  let c = mix(woodRGB(u32(a)), woodRGB(u32(b)), 0.25 * woodHash(id, 9u))
    * (0.86 + 0.24 * woodHash(id, 3u)) * seam * grain;
  return vec4f(select(pow((c + 0.055) / 1.055, vec3f(2.4)), c / 12.92, c <= vec3f(0.04045)),.006*seam+.0015*grain);
}
`;
