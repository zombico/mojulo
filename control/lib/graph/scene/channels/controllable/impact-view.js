// One camera-plane batch per blast. Sample all variation once so capture,
// slow motion and live play see the same fragments at a given world time.
export function mountImpact(THREE, group, look, size, kind, right, up, rnd) {
  const heavy = kind === 'blast', count = heavy ? 19 : 9;
  const hot = new THREE.Color(look.ramp[0]), hue = new THREE.Color(look.ramp[1]);
  const edge = new THREE.Color(look.accent), shade = new THREE.Color(look.ramp[2]);
  const pieces = Array.from({length:count}, (_, i) => {
    const a = (i + rnd() * .94) * 2 * Math.PI / count;
    const speed = .65 + rnd() * 1.85;
    return { x:Math.cos(a), y:Math.sin(a), speed, twist:(rnd()-.5)*10,
      width:.04 + rnd()*.09, life:.56 + rnd()*.44, tint:i%3 ? hue : edge };
  });
  const geo = new THREE.BufferGeometry();
  // One flash triangle and two facets per chip.
  const pos = new THREE.BufferAttribute(new Float32Array(count*9*3), 3);
  const rgba = new THREE.BufferAttribute(new Float32Array(count*9*4), 4);
  geo.setAttribute('position', pos); geo.setAttribute('color', rgba);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    vertexColors:true, transparent:true, depthWrite:false, side:THREE.DoubleSide
  }));
  mesh.material.forceSinglePass = true;
  mesh.frustumCulled = false;
  mesh.raycast = () => {};
  group.add(mesh);
  let n;
  function point(x,y,c,alpha) {
    pos.setXYZ(n, size*(right.x*x+up.x*y), size*(right.y*x+up.y*y), size*(right.z*x+up.z*y));
    rgba.setXYZW(n++, c.r,c.g,c.b,alpha);
  }
  return function impact(u) {
    n = 0;
    const flash = Math.max(0,1-u*look.life/.095);
    const travel = u*(2-u);
    for (const p of pieces) {
      if (flash > 0) {
        const r = p.speed*(.42+.36*(1-flash)), w = p.width*1.45*flash;
        point(-p.y*w,p.x*w,hot,flash);
        point(p.y*w,-p.x*w,hot,flash);
        point(p.x*r,p.y*r,p.tint,flash);
      }
      if (u >= p.life) continue;
      const fade = Math.min(1,(p.life-u)*4);
      const r = .15+p.speed*travel;
      const x = p.x*r, y = p.y*r + (heavy ? u*(.84-1.65*u) : -.32*u*u);
      const a = p.twist*u, c = Math.cos(a), s = Math.sin(a);
      const dx = p.x*c-p.y*s, dy = p.x*s+p.y*c;
      const w = p.width*fade*.7, len = w*(2+4*flash);
      point(x+dx*len,y+dy*len,hot,fade);
      point(x-dy*w,y+dx*w,p.tint,fade);
      point(x-dx*len,y-dy*len,p.tint,fade);
      point(x+dx*len,y+dy*len,p.tint,fade);
      point(x+dy*w,y-dx*w,shade,fade);
      point(x-dx*len,y-dy*len,shade,fade);
    }
    geo.setDrawRange(0,n);
    pos.needsUpdate = rgba.needsUpdate = true;
  };
}

export const impactInit = 'const impact = __mountImpact(THREE, g, L, size, kind, right, up, rnd); __combat.pulse(at, Math.min(1.5,size));';
export const impactTick = 'B.impact(u); B.mid.material.opacity *= .55 * (1-u); B.halo.material.opacity *= .6;';
