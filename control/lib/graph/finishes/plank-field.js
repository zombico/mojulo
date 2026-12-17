// Live WebGL counterpart of patterns.js planks(1, 12). Only the emitted page trades
// the canonical PNG for this field. The shared payload and its other consumers keep it.
import { patternTile } from './patterns.js';

// Both renderer backends consume this pair of sRGB triplets.
export function plankPalette(key, url) {
  if (!url || typeof key !== 'string' || !/^finish:wide-plank:#[a-f0-9]{6}:#[a-f0-9]{6}$/.test(key)) return null;
  if (url !== patternTile(key)) return null;
  return key.split(':').slice(2).map(hex => hex.slice(1).match(/../g).map(x => parseInt(x, 16) / 255));
}

export function livePlankTextures(groups, textures, { cutouts, resample }) {
  let copy;
  for (const group of groups) {
    if (group.name !== 'floor:skin' || group.alpha != null) continue;
    for (const t of group.tex) {
      const { key } = t;
      if (!t.lit || t.spec) continue;
      // Preserve overridden images and keys used outside this surface.
      if (cutouts.includes(key) || resample?.[key] || groups.some(g => g !== group && g.tex.some(u => u.key === key))) continue;
      const palette = plankPalette(key, textures?.[key]);
      if (!palette) continue;
      copy ??= { ...textures };
      delete copy[key];
      t.plank = palette;
    }
  }
  return copy;
}

// k=0 is the first row at the top of the PNG. TextureLoader flips it for WebGL.
// Filter the seam by its pixel footprint and fade fine grain before it aliases.
export const plankFieldScript = `
function __livePlank(mat, colors) {
  mat.defines = { ...mat.defines, USE_UV: '' };
  mat.onBeforeCompile = shader => {
    shader.uniforms.oakA = { value: new THREE.Vector3(...colors[0]) };
    shader.uniforms.oakB = { value: new THREE.Vector3(...colors[1]) };
    shader.fragmentShader = \`
    uniform vec3 oakA;
    uniform vec3 oakB;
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
    vec3 plank(vec2 coord){
      vec2 st=vec2(coord.x,-coord.y);
      vec2 fw=max(vec2(1.e-6),fwidth(st)*vec2(1.,12.));
      float rowY=fract(st.y)*12.;
      uint row=uint(floor(rowY)),id=row*31u;
      float seed=float(id);
      float u=fract(st.x+.9*woodHash(row,7u)),y=fract(rowY);
      float seam=1.-.38*max(joint(y,.035,fw.y),joint(u,.012,fw.x));
      float grain=.92+.08*sin(y*37.+seed*11.+sin(u*3.+seed)*2.)*(1.-smoothstep(.05,.20,fw.y))+.03*sin(u*.7+seed*5.);
      vec3 c=mix(oakA,oakB,.25*woodHash(id,9u))*(.86+.24*woodHash(id,3u))*grain*seam;
      return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));
    }
    \` + shader.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb *= plank(vUv);');
  };
}
`;
