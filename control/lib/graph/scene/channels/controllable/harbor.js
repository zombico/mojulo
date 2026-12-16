import { dressPort } from './port-finish.js';

// Serialized into the boat channel. Work in the vessel's frame so the playable
// deck, collisions and actors never have to be transferred between levels.
export function buildHarbor(THREE, scene, camera, bodies, sea, boat, finish = dressPort, colliders = [], buildBay) {
  const { opening, floor, cargo, seed } = sea.harbor;
  const layer = 27, gold = 0xffb354, hot = 0xffebaa, iron = 0x17202a;
  let state = seed >>> 0;
  const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
  const cube = new THREE.BoxGeometry().toNonIndexed(), P = cube.attributes.position;
  const positions = [], colors = [];
  function vertex(x, y, z, c, k) {
    positions.push(x, y, z);
    colors.push(c.r * k, c.g * k, c.b * k);
  }
  function box(x, y, z, w, d, h, color, power = 1, slope = 0) {
    const c = new THREE.Color(color);
    for (let i = 0; i < P.count; i++) {
      const dx = P.getX(i) * w;
      vertex(x + dx, y + P.getY(i) * d, z + P.getZ(i) * h + dx * slope, c,
        power * [0.64, 0.54, 0.78, 0.92, 1, 0.39][Math.floor(i / 6)]);
    }
  }
  // A single batch per moving part. Keep these off the game's picking rays.
  function batch(name, outside, additive = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    positions.length = colors.length = 0;
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true,
      ...(additive ? { fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide } : {}) }));
    m.name = name;
    m.raycast = () => {};
    if (outside) {
      m.layers.set(layer);
      m.rotation.z = sea.heading - Math.PI / 2;
      m.position.set(...sea.at, sea.z);
    }
    scene.add(m);
    return m;
  }
  // Pools and lamp haloes, fading to zero at their edges without light passes.
  function pool(x, y, z, w, d, h, color, power) {
    const c = new THREE.Color(color);
    for (let i = 0; i < 24; i++) {
      vertex(x, y, z, c, power);
      for (const j of [i, i + 1]) {
        const a = j * Math.PI / 12;
        vertex(x + w * Math.cos(a), y + d * Math.sin(a), z + h * Math.sin(a), c, 0);
      }
    }
  }
  const gate = Math.max(14, sea.sea.waterline.beam / 2 + 5);
  for (const s of [-1, 1]) {
    // Broken skyline behind the concrete breakwaters.
    for (let i = 0; i < 38; i++) {
      const x = s * (34 + i * 4), y = 8 + random() * 38;
      const h = 21 + Math.sin(i * 0.4) * 9 + random() * 16;
      box(x, y, h / 2 - 2, 9, 18, h, 0x192839, 1, random() * 1.8 - 0.9);
    }
    box(s * (gate + 28), 8, 12, 56, 16, 28, 0x384250);
    box(s * (gate + 4), -2, 14, 8, 6, 32, 0x535a5c);
    box(s * (gate + 4), -5.2, 17, 6, 0.6, 23, iron);
    for (let j = 0; j < 8; j++) box(s * (gate + 4), -5.6, 7 + j * 2.8, 3.6, 0.1, 0.6, gold, 1.6, s * 0.38);
    for (let j = 0; j < 12; j++) {
      const x = s * (gate + 10 + j * 4);
      box(x, 0, 11, 0.6, 1.3, 24, iron);
      box(x + s * 1.8, -0.2, 20, 2.8, 0.5, 1, random() > 0.3 ? gold : iron, 1.7);
    }
    for (let j = 0; j < 7; j++) {
      const x = s * (gate + 2), y = -14 - 17 * j;
      box(x, y, 0, 1, 1, 2.7, 0xaf4927);
      box(x, y, 2, 0.22, 0.22, 2, 0x8e8881);
      box(x, y, 3, 0.4, 0.4, 0.55, s < 0 ? 0xff341a : 0x35ffd1, 5);
    }
    box(s * (gate + 0.6), 55, 10, 1.2, 110, 24, iron);
    for (let y = 0; y <= 100; y += 10) {
      box(s * gate, y, 9, 1.1, 1.3, 22, 0x4c4943);
      box(s * (gate - 0.6), y - 0.7, 10, 0.18, 0.55, 10, gold, 1.35);
    }
    box(s * (gate + 3), 0, 35, 0.3, 0.3, 13, iron);
    box(s * (gate + 3), 0, 41.6, 0.52, 0.52, 0.8, 0xff2412, 6);
  }
  box(0, 54, 23, gate * 2, 108, 6, 0x303644);
  box(0, 0, 25, gate * 2, 6, 10, 0x48505a);
  box(0, -3, 26, gate * 2, 1, 3.5, iron);
  for (let x = -12; x <= 12; x += 2) box(x, -3.6, 26, 1.7, 0.25, 1.5, hot, 1.6);
  for (let y = 0; y <= 100; y += 10) {
    box(0, y, 19.6, gate * 2, 1, 1, 0x65513e);
    box(0, y, 19, gate, 0.6, 0.2, gold, 1.6);
  }
  const portal = batch('Sea gate', true);
  for (const s of [-1, 1]) {
    for (let y = 0; y <= 100; y += 10) pool(s * (gate - 0.6), y - 1.1, 10, 2, 0, 8, gold, 0.13);
    pool(s * (gate + 3), -0.5, 41.6, 1.6, 0, 1.6, 0xff240c, 0.65);
  }
  const glow = batch('Gate lamps', true, true);
  // Dusk sky fixed to the ship, with the horizon showing between breakwaters.
  const sky = new THREE.Color(0x546677), zenith = new THREE.Color(0x060b1e);
  for (let i = 0; i < 48; i++) {
    for (const [j, top] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) {
      const a = (i + j) * Math.PI / 24;
      vertex(245 * Math.cos(a), 245 * Math.sin(a), top ? 130 : -4, top ? zenith : sky, 1);
    }
  }
  for (const c of cargo) box(...c.at, floor - sea.z + (c.z || 0) + c.size[2] / 2, ...c.size, c.colour || 0x55453d);
  // Edge paint on the transient deck.
  const beam = sea.sea.waterline.beam, aft = sea.sea.waterline.aft;
  if (Number.isFinite(aft)) {
    for (const s of [-1, 1]) {
      box(s * (beam / 2 - 1), aft + 7, floor - sea.z + 0.24, 0.11, 11, 0.025, gold);
      for (let j = 0; j < 7; j++) {
        box(s * (beam / 2 - 0.7), aft + 2 + j * 1.45, floor - sea.z + 0.24, 0.45, 0.6, 0.025, 0xbb5e29);
      }
    }
  }
  const load = batch('Freight at sea', true);
  load.material.fog = false;
  if (opening) {
    const [left, start, right, end] = opening;
    for (const [x, s] of [[left, -1], [right, 1]]) {
      box(x + s * 0.4, (start + end) / 2, floor + 0.04, 0.14, end - start, 0.04, gold);
      for (let y = start + 2; y < end; y += 3) {
        box(x + s * 1.1, y, floor + 0.04, 0.52, 0.9, 0.035, 0xd8772e);
        box(x - s * 0.08, y, floor - 0.35, 0.18, 1.4, 0.2, gold, 1.6);
      }
      for (let y = start + 5; y < end; y += 12) {
        for (const u of [1.5, 6.5]) box(x + s * u, y, floor + 13.5, 0.066, 0.066, 9, iron);
        box(x + s * 4, y, floor + 9, 7, 0.6, 0.4, iron);
        box(x + s * 4, y, floor + 8.75, 6, 0.44, 0.11, gold, 2);
      }
    }
    batch('Quay markings', false);
    for (const [x, s] of [[left, -1], [right, 1]]) {
      for (let y = start + 5; y < end; y += 12) {
        pool(x + s * 4, y - 0.36, floor + 8.75, 4, 0, 0.65, gold, 0.12);
      }
    }
    batch('Sodium pools', false, true);
  }
  const trim = [];
  finish({ trim, THREE, scene, sea, bodies, box, batch, random, layer, colliders });
  const ramp = buildBay?.(THREE, bodies[sea.harbor.cargoBay], box, batch, vertex);
  cube.dispose();

  for (const root of [bodies.hero, bodies.ship]) root?.traverse(o => { if (!o.userData.rlTwin) o.layers.enable(layer); });
  scene.traverse(o => { if (o.isLight) o.layers.enable(layer); });
  const haze = new THREE.FogExp2(0x273850, 0.004);
  portal.visible = glow.visible = false;
  load.visible = false;
  let saved, keel;
  const berth = new THREE.Vector3(...sea.at, sea.z);
  return function update(cam, ship, dt) {
    ramp?.(cam?.rule, dt);
    // Live trim follows a moving or sinking hull. Quay fixtures stay behind.
    if (ship) {
      keel ??= ship.transform.pos[2];
      const p = ship.transform.pos;
      for (const m of trim) {
        m.visible = !ship.gone && !ship.dormant;
        m.position.set(p[0],p[1],berth.z + p[2] - keel);
        m.rotation.z = ship.transform.heading - Math.PI / 2;
      }
    }
    const r = cam?.rule, active = !!r?.passage;
    portal.visible = glow.visible = active;
    load.visible = active;
    if (active) {
      if (!saved) saved = { mask: camera.layers.mask, fog: scene.fog, background: scene.background };
      camera.layers.set(layer);
      scene.background = haze.color;
      scene.fog = haze;
      const [a, b] = r.passage, d = a + (b - a) * Math.min(1, (cam._shotT || 0) / r.for);
      // Light passing across the stern as each gantry crosses it.
      update.light = d > sea.sea.waterline.aft + 12 ? 0 : Math.max(0, Math.cos((d - (sea.sea.waterline.aft || 0)) * Math.PI / 5));
      boat.speed = Math.max(0, (a - b) / r.for);
      portal.position.set(sea.at[0] + Math.cos(sea.heading) * d, sea.at[1] + Math.sin(sea.heading) * d, sea.z);
      glow.position.copy(portal.position);
    } else if (saved) {
      camera.layers.mask = saved.mask;
      scene.background = saved.background;
      scene.fog = saved.fog;
      update.light = 0;
      boat.speed = sea.speed;
      saved = null;
    }
  };
}
