// The camera recipe owns the one-way collision planes. Draw one batched mesh
// per span so a falling span can leave independently. +x faces the player.
export function mountGantries(THREE, scene, world, engine) {
  const moving = [], mechanisms = [];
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
    if (deck.shuttle) {
      // A fixed runner behind the carriage, with twin notched end stops.
      const length = w + deck.shuttle.travel;
      const a = v.length;
      strip(-.8,0,-.63,length,.25,dark);
      strip(-.79,0,-.49,length,.05,trim);
      for (let i=.15;i<length-.18;i+=.34) strip(-.78,i,-.61,.11,.09,mid,.04);
      for (const y of [0,length-.24]) {
        strip(-.75,y,-.82,.24,.85,dark);
        strip(-.74,y+.04,-.55,.16,.46,lit);
      }
      const rail = new THREE.BufferGeometry();
      rail.setAttribute('position',new THREE.Float32BufferAttribute(v.splice(a),3));
      rail.setAttribute('color',new THREE.Float32BufferAttribute(c.splice(a),3));
      const track = new THREE.Mesh(rail,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
      track.position.set(0,deck.s0,deck.top);
      track.raycast = () => {};
      track.name = 'gantry-track';
      scene.add(track);
      for (const sign of [-1,1]) for(let i=0;i<3;i++){
        const y=w/2 + sign*(.26+i*.21);
        strip(.75,y,-.4,.105,.17,lit,sign*.09);
        strip(.75,y+sign*.09,-.23,.105,.17,lit,-sign*.09);
      }
    }
    if (deck.pulse) {
      const {offset,width} = deck.pulse;
      strip(.74,offset,-.44,width,.44,0x34172e);
      for(let i=0;i<6;i++) strip(.75,offset+i*width/6,-.39,.09,.27,0xff9632,.1);
      for (const y of [offset,offset+width]) {
        strip(-.18,y-.14,0,.28,.52,dark);
        strip(-.17,y-.08,.06,.16,.38,0xff7223);
        for(let i=0;i<3;i++) strip(-.15,y-.15,.08+.11*i,.3,.05,trim);
        strip(-.13,y-.11,.45,.22,.09,0xffed95);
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
    if (deck.shuttle) mechanisms.push(t => {
      mesh.position.y = deck.s0+w/2+engine.shuttleOffset(deck.shuttle,t);
    });
    if (deck.pulse) {
      const p=deck.pulse;
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.36,1,.07),new THREE.MeshBasicMaterial());
      lamp.raycast = () => {};
      mesh.add(lamp);
      const arcs = [];
      for (const [radius,color,opacity] of [[.14,0xff244b,.19],[.063,0xff573b,.65],[.022,0xfffbee,1]]) {
        const g=new THREE.BufferGeometry();
        const points = new THREE.BufferAttribute(new Float32Array(3*2*17*3),3);
        g.setAttribute('position',points);
        const indices=[];
        for(let j=0;j<3;j++) for(let i=0;i<16;i++) {
          const a=34*j+2*i;
          indices.push(a,a+1,a+2,a+2,a+1,a+3);
        }
        g.setIndex(indices);
        const bolt = new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,transparent:true,opacity,
          side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
        bolt.frustumCulled=false;
        bolt.raycast=()=>{};
        mesh.add(bolt);
        arcs.push({bolt,points,radius});
      }
      mechanisms.push(t=>{
        const {phase,progress}=engine.pulseAt(p,t);
        const active=phase==='active', warn=phase==='warning';
        lamp.scale.y=p.width*(warn ? .08+.92*progress : 1);
        lamp.position.set(.04,p.offset+(p.width-w)/2,.008);
        lamp.material.color.setHex(active?0xff4231:warn?0xffc143:phase==='cool'?0x51c6df:0x456079);
        const frame=Math.floor(t*30);
        for(const {bolt,points,radius} of arcs){
          bolt.visible=active || warn;
          if (!bolt.visible) continue;
          for(let j=0;j<3;j++) for(let i=0;i<=16;i++){
            const u=i/16, noise=Math.sin(43*i+frame*17+j*78)*Math.cos(15*i+frame);
            const y=p.offset-w/2+p.width*u;
            const z=.46+Math.sin(u*Math.PI)*((active ? -.165*j : 0)+noise*(active?.19:.035));
            const h=radius*(active ? 1 : .6*progress);
            const size=active || (j===0 && Math.abs(u-.5)>.5-.42*progress) ? h : 0;
            for(let k=0;k<2;k++) points.setXYZ(34*j+2*i+k,.22,y,z+(k?size:-size));
          }
          points.needsUpdate=true;
        }
      });
    }

    if (hot) {
      // Two small showers at the broken joints. Reuse the same buffers on reset.
      const streaks = new THREE.BufferGeometry();
      const points = new THREE.BufferAttribute(new Float32Array(16*6),3);
      streaks.setAttribute('position',points);
      const sparks = new THREE.LineSegments(streaks,new THREE.LineBasicMaterial({ color:0xffdf83, transparent:true }));
      sparks.visible = false;
      sparks.frustumCulled = false;
      sparks.raycast = () => {};
      scene.add(sparks);
      moving.push({ mesh, deck, sparks, points });
    }
  }
  return function updateGantries() {
    for (const update of mechanisms) update(world.time);
    for (const { mesh, deck, sparks, points } of moving) {
      const start = world.camera._deckTimes?.[deck.s0];
      const age = start == null ? 0 : world.time - start;
      const t = Math.max(0,age-deck.delay);
      sparks.visible = t > 0 && t < .38;
      if (sparks.visible) {
        sparks.material.opacity = 1 - (t/.38)**3;
        for (let i=0;i<16;i++) {
          const y=i%2 ? deck.s0 : deck.s1;
          const vy=4*Math.sin(i*2.4), vz=2+3*Math.cos(i*4.7);
          for (let j=0;j<2;j++) {
            const u=Math.max(0,t-j*.045);
            points.setXYZ(2*i+j,.75,y+u*vy,deck.top+u*vz-9*u*u);
          }
        }
        points.needsUpdate = true;
      }
      mesh.visible = t < .6;
      mesh.position.x = -4*t;
      mesh.position.z = deck.top - 18*t*t;
      mesh.rotation.x = t*1.6 + (age > 0 && !t ? .018*Math.sin(age*42) : 0);
      mesh.material.color.setRGB(1,age ? .58+.36*Math.cos(age*23) : 1,age ? .44 : 1);
    }
  };
}

export function gantryScript() {
  return 'const __updateGantries = (' + mountGantries.toString() + ')(THREE, scene, __world, __CW);\n';
}
