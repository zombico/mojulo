// Roll-on conversion for the sea pen. Loft the fairing and hatch in the
// harbor's two existing colour batches. All dimensions are keel-relative.
export function buildCargoBay(THREE, hull, box, batch, vertex) {
  const deck = 9.85, hinge = 53.3, length = 6.1, rise = 1.65;
  const steel = 0x536777, dark = 0x192735, edge = 0x96a7ac, amber = 0xe49837;
  // The supply ship is 70 x 15.4 m. Shorten the chassis to 56 m and
  // orient the stern toward the quay. Keep the hatch in world metres.
  const scale = new THREE.Vector3(1.26,-.5,.78);
  hull.scale.multiply(scale);
  const frame = new THREE.Group();
  frame.scale.set(1,1,1).divide(scale);
  frame.position.y = -26/scale.y;
  hull.add(frame);

  // Matching sections let the shoulders sweep in to the hatch coaming.
  // Each pair is half-beam and height relative to the loading surface.
  function section(half) {
    return [...half, ...half.slice().reverse().map(([x,z]) => [-x,z])];
  }
  const aperture = section([[3.48,0],[3.96,.48],[3.96,2],[3.96,4.55],
    [3.77,5.22],[3.19,5.85],[2.58,length],[1.4,length]]);
  const body = section([[4.6,-3],[6.05,-2.3],[6.79,-.65],[6.52,1.87],
    [5.71,4.32],[4.42,5.94],[3.19,6.53],[1.85,6.72]]);
  const nose = section([[3.9,-2.8],[5.12,-2.1],[5.59,-.58],[5.33,2.68],
    [4.82,4.87],[3.91,6.06],[2.94,6.44],[1.55,6.51]]);
  const ring = (profile,y,w=1,h=1) => profile.map(([x,z])=>[x*w,y,deck+(z+3)*h-3]);
  const rim = (y,k) => aperture.map(([x,z])=>[x*k,y,deck+3+(z-3)*k]);
  function strip(a,b,colour,lit=false) {
    const c = new THREE.Color(colour);
    for (let i=0;i<a.length;i++) {
      const j=(i+1)%a.length;
      const light = lit ? [.38,.51,.65,.8,1,1.16,1.26,1.33,1.26,1.16,1,.8,.65,.51,.38,.32][i] : 1;
      for (const v of [a[i],a[j],b[j],a[i],b[j],b[i]]) vertex(...v,c,light);
    }
  }
  let prev = ring(body,4,.52,.09);
  for (const [y,w,h] of [[12,.78,.37],[22,.93,.73],[30,1,.97],[34,1,1],[46,1,1],[50,.96,.99]]) {
    const next = ring(body,y,w,h);
    strip(prev,next,0x425663,true);
    prev=next;
  }
  const bow = ring(nose,hinge-.24);
  strip(prev,bow,0x405461,true);
  strip(bow,rim(hinge,1.075),0x425564,true);
  strip(rim(hinge,1.075),rim(hinge+.06,1.045),edge);
  strip(rim(hinge+.06,1.045),rim(hinge+.06,1),dark);
  strip(rim(hinge+.06,1),rim(hinge-.45,1),steel,true);

  // Separate the original sail from the well. Keep the rails clear of the
  // folded passenger's outermost corners through the entire approach.
  box(0,42,deck-.18,8.2,22.6,.36,dark);
  box(0,31.7,deck+3,9,.4,6.2,steel);
  for(let i=0;i<7;i++) box(0,31.95,deck+.7+i*.7,6.4,.12,.61,dark);
  box(0,32.05,deck+5.48,4,.12,.13,0xffd495,2);
  box(0,42,deck+6.11,7.4,22,.18,dark);
  for (const s of [-1,1]) {
    box(s*4.1,42.3,deck+2.94,.24,21.9,6,dark);
    for(let i=0;i<8;i++) {
      const y=33+i*2.57;
      box(s*3.93,y,deck+2.9,.2,.16,5.8,steel);
      box(s*3.78,y,deck+5.12,.17,1.45,.1,0xffd897,2);
      box(s*3.47,y,deck+.03,.1,2.1,.04,amber);
      box(s*2.18,y,deck+.02,1.45,2.49,.04,0x435364);
    }
    box(s*4.38,hinge-.04,deck+3.68,.17,.14,.48,0xff6431,1.65);
    box(s*2.05,hinge-.08,deck+6.28,.8,.2,.09,0xffebc2,2);
    for(let i=0;i<5;i++) box(s*4.62,hinge-.09,deck+.37+i*.22,i%2?.24:.43,.1,.08,edge);
    for(let i=0;i<6;i++) {
      const y=32+i*2.6;
      box(s*6.54,y,deck+1.36,.13,2.48,.14,0x263643);
      box(s*6.63,y,deck+1.4,.09,.28,.1,0x81c6dc);
    }
  }
  // Recessed seam bands, navigation lights and a low dorsal spine.
  for (const y of [34,40,46]) strip(ring(body,y-.065,1.004,1.004),ring(body,y+.065,1.004,1.004),0x283844,true);
  for (const s of [-1,1]) {
    box(s*1.52,40,deck+6.72,.11,12,.1,edge);
    for(let i=0;i<6;i++) box(s*6.25,35+i*.55,deck+2.78,.32,.26,.1,dark);
    box(s*5.44,49,deck+4.62,.42,.9,.2,s===1 ? 0xdb5431 : 0x64b9af);
  }
  for (const y of [36,43]) {
    box(0,y,deck+6.77,2.15,2.65,.18,dark);
    box(0,y,deck+6.87,1.92,2.42,.13,steel);
  }
  const bay = batch('Freight hold',false);
  bay.material.side = THREE.DoubleSide;
  frame.add(bay);

  // The watertight leaf folds down to become the ramp. Its outside is
  // slightly crowned and inset within a continuous rubber seal.
  const panel = (k,z) => aperture.map(([x,h])=>[x*k,3+(h-3)*k,z]);
  strip(panel(1,0),panel(1,-.24),dark);
  strip(panel(1,-.24),panel(.94,-.31),steel);
  strip(panel(.94,-.31),panel(.9,-.31),dark);
  strip(panel(.9,-.31),panel(0,-.55),0x405362,true);
  strip(panel(1,0),panel(0,0),dark);
  for(let i=0;i<22;i++) {
    const y=(i+.5)*length/22, w=7.5-Math.max(0,y-4.8)*2;
    box(0,y,.016,w,.21,.03,steel);
    for (const s of [-1,1]) box(s*(w/2-.18),y,.045,.29,.25,.04,i%4<2?amber:dark);
  }
  for (const s of [-1,1]) {
    for(let i=0;i<4;i++) box(s*3.28,1.1+i*1.12,-.41,.32,.25,.12,edge);
    box(s*2.55,.16,-.31,1.35,.32,.33,dark);
  }
  box(0,3.05,-.55,1.18,.17,.08,amber);
  const door = batch('Loading ramp',false);
  door.material.side = THREE.DoubleSide;
  frame.add(door);
  door.position.set(0,hinge,deck);
  let phase = 0;
  return (rule, dt = 0) => {
    phase = rule?.type === 'shot' ? Math.max(0,Math.min(1,phase+(rule.rampOpen ? 1 : -1)*dt/1.65)) : 0;
    const t = phase*phase*(3-2*phase);
    door.rotation.x = Math.PI/2*(1-t) + Math.asin(rise/length)*t;
  };
}
