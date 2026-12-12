// The camera recipe owns the one-way collision planes. Draw one batched mesh
// per span so a falling span can leave independently. +x faces the player.
export function mountGantries(THREE, scene, world) {
  const moving = [];
  for (const zone of world.camera.rule.zones) for (const deck of zone.gantry || []) {
    const w = deck.s1 - deck.s0, hot = deck.delay > 0;
    const lit = hot ? 0xffd24a : 0x61ffff, mid = hot ? 0xd6631d : 0x117eae;
    const dark = 0x101c36, trim = 0x536581;
    const v = [], c = [];
    function quad(a,b,d,e,color) {
      const rgb = new THREE.Color(color);
      for (const point of [a,b,d,a,d,e]) { v.push(...point); c.push(rgb.r,rgb.g,rgb.b); }
    }
    function strip(x,y,z,width,h,color,slant=0) {
      quad([x,y,z],[x,y+width,z],[x,y+width+slant,z+h],[x,y+slant,z+h],color);
    }
    // Top, bevel, dark fascia and end caps.
    quad([-.68,0,0],[.68,0,0],[.68,w,0],[-.68,w,0],trim);
    strip(.68,0,-.44,w,.44,dark);
    strip(.69,0,-.11,w,.11,lit);
    strip(.69,.03,-.42,w-.06,.04,mid);
    for (const y of [0,w]) {
      quad([-.68,y,0],[.68,y,0],[.68,y,-.44],[-.68,y,-.44],mid);
    }
    const n = Math.ceil(w / 1.05), pitch = w/n;
    for (let i=0; i<n; i++) {
      const s = i*pitch;
      strip(.7,s+.04,-.35,pitch-.18,.19,hot ? mid : trim,.1);
      strip(.71,s+.1,-.29,pitch-.35,.07,dark,.035);
      strip(.72,s+.07,-.35,.075,.19,lit,.1);
      quad([-.68,s,.003],[.68,s,.003],[.68,s+.035,.003],[-.68,s+.035,.003],dark);
      if (hot) strip(.72,s+pitch*.46,-.35,.11,.19,lit,.1);
    }
    if (!hot) {
      // Two recessed brackets and small lit end lugs.
      for (const sign of [-1,1]) {
        const y = sign > 0 ? .14 : w-.36;
        strip(.5,y,-.76,.22,.32,mid);
        strip(.52,y,-.74,.22,.23,trim,sign*.31);
        strip(.73,y,-.39,.22,.27,dark);
        strip(.74,y+.05,-.31,.12,.11,lit);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
    geometry.translate(0,-w/2,0);
    const mesh = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({ vertexColors:true,side:THREE.DoubleSide }));
    mesh.position.set(0,deck.s0+w/2,deck.top);
    mesh.name = 'gantry-' + deck.s0;
    mesh.raycast = () => {};
    scene.add(mesh);
    if (hot) moving.push({ mesh, deck });
  }
  return function updateGantries() {
    for (const { mesh, deck } of moving) {
      const start = world.camera._deckTimes?.[deck.s0];
      const age = start == null ? 0 : world.time - start;
      const t = Math.max(0,age-deck.delay);
      mesh.visible = t < .6;
      mesh.position.x = -4*t;
      mesh.position.z = deck.top - 18*t*t;
      mesh.rotation.x = t*1.6 + (age > 0 && !t ? .018*Math.sin(age*42) : 0);
      mesh.material.color.setRGB(1,age ? .58+.36*Math.cos(age*23) : 1,age ? .44 : 1);
    }
  };
}

export function gantryScript() {
  return 'const __updateGantries = (' + mountGantries.toString() + ')(THREE, scene, __world);\n';
}
