import { mountRelay } from './relay-view.js';
import { buildLineRunner, runnerClock } from './line-runner.js';
// The camera recipe owns the one-way collision planes. Draw one batched mesh
// per span so a falling span can leave independently. +x faces the player.
export function mountGantries(THREE, scene, world, engine, runner = buildLineRunner, clock = runnerClock, relay = mountRelay) {
  const moving = [], mechanisms = [];
  for (const zone of world.camera.rule.zones) for (const deck of zone.gantry || []) {
    const w = deck.s1 - deck.s0, hot = deck.delay > 0;
    if (deck.shuttle) {
      const q = deck.shuttle, start = deck.s0 + w/2;
      const {shell,guide,update} = runner(THREE,w,q.travel);
      guide.position.set(0,start + q.travel/2,deck.top);
      shell.position.set(0,start,deck.top);
      scene.add(guide,shell);
      mechanisms.push(t => {
        const offset=engine.shuttleOffset(q,t);
        shell.position.y=start+offset;
        const pilot=world.byId?.[world.pilotId], pos=pilot?.transform?.pos;
        const delta=pos ? pos[1]-shell.position.y : Infinity;
        const height=pos ? pos[2]-(pilot.rule?.eye||0)-deck.top : Infinity;
        const distance=Math.hypot(delta,height);
        if(distance>Math.max(18,world.camera.rule.screen?.[0]||0)+w) return;
        const foot=pilot?.grounded && delta>=-w/2 && delta<w/2 && Math.abs(height)<.01 ? delta : null;
        const play=distance<11 && typeof __beatsCue==='function'
          ? cue=>__beatsCue(cue,.7*(1-distance/11)) : null;
        update(t,offset,clock(q,t),foot,play);
      });
      continue;
    }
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
    if (deck.pulse) {
      const p=deck.pulse;
      const y=deck.s0+p.offset+p.width/2;
      const span=zone.deck?.profile==='relay' && zone.deck.spans.find(([a,b])=>a<=y && b>=y && b-a>=8);
      // Same dish pivot as deck-view. Other sets feed their relay locally.
      const source=span ? span[0]+(span[1]-span[0])*.7-.24 : y;
      const high=span ? span[3]+2.1 : deck.top;
      const draw=relay(THREE,scene,world,p.width);
      mechanisms.push(t=>{
        const {phase,progress}=engine.pulseAt(p,t);
        draw(phase,progress,y,deck.top,source,high);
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
  for (const e of world.entities || []) {
    const spec=e.rule?.foe?.rock?.relay;
    if(!spec)continue;
    const draw=relay(THREE,scene,world,spec.width,true);
    mechanisms.push(()=>{
      const r=e.foeRock?.relay;
      if(!r || e.gone || e.downed)return draw(null);
      draw(r.phase,r.progress,r.y,r.z,e.transform.pos[1],r.z+.38);
    });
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
  return 'const __updateGantries = (' + mountGantries.toString() + ')(THREE, scene, __world, __CW, (' + buildLineRunner.toString() + '), (' + runnerClock.toString() + '), (' + mountRelay.toString() + '));\n';
}
