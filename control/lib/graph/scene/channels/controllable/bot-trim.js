import { workbotConduit } from './conduit-view.js';
import { syncWorkbot } from './workbot-motion.js';
// Extra silhouette and readable wind-up on the side map's cel robots.
// One unlit vertex-coloured mesh per rig, in bind space (+y forward, z up).
// Kept independent of the hit body, the art packs and the simulation clock.
export function syncBotTrim(THREE, e, group) {
  const rig = group.userData.rigFig;
  if (!rig || e.team !== 'foes') return;
  if (rig.trim === undefined) {
    rig.trim = null;
    const id = typeof e.body?.figure === 'string' ? e.body.figure.replace(/^foe-/, '') : null;
    const drone = id === 'wasp' || id === 'gnat';
    if (!drone && !['patrol', 'gunner', 'spring', 'rammer', 'bulldozer', 'bunker'].includes(id)) return;
    const bone = drone ? 0 : rig.fig.bones.findIndex(b => b.id === (id === 'spring' ? 'head' : 'torso'));
    const parent = rig.boneMeshes[bone];
    if (!parent) return;
    const vertices = [], colours = [];
    const dark = 0x202337, steel = 0x707994, white = 0xffedce, amber = 0xffbb1d, red = 0xe33d29;
    function tri(a, b, c, color, shade) {
      vertices.push(...a, ...b, ...c);
      const rgb = new THREE.Color(color).multiplyScalar(shade);
      for (let i = 0; i < 3; i++) colours.push(rgb.r, rgb.g, rgb.b);
    }
    // Extrude a convex profile along the cross-lane axis.
    function plate(x, w, points, color) {
      const face = sign => points.map(([y,z]) => [x + sign * w / 2, y, z]);
      const a = face(-1), b = face(1);
      for (let i = 1; i < a.length - 1; i++) {
        tri(a[0], a[i], a[i+1], color, 1);
        tri(b[0], b[i+1], b[i], color, 1);
      }
      for (let i = 0; i < a.length; i++) {
        const j = (i + 1) % a.length, k = a[i][2] + a[j][2] > a[0][2] * 2 ? .72 : .36;
        tri(a[i], a[j], b[i], color, k);
        tri(b[i], a[j], b[j], color, k);
      }
    }
    const block = (x,w,y,z,d,h,c) => plate(x,w,[[y,z],[y+d,z],[y+d,z+h],[y,z+h]],c);
    const heavy = id === 'bulldozer' || id === 'bunker';
    const pivot = drone ? .2 : id === 'spring' ? 1.57 : heavy ? 1.04 : 1.14;
    function disc(x,y,z,r,w,c) {
      plate(x,w,Array.from({length:12},(_,i) => [y+r*Math.cos(i*Math.PI/6),z+r*Math.sin(i*Math.PI/6)]),c);
    }
    // Armoured shoulder pivots. Keep the far side as readable as the near one.
    if (!drone && id !== 'spring') {
      const r = heavy ? .205 : .146, z = pivot+.07;
      for (const sign of [-1,1]) {
        const x = sign * (heavy ? .32 : .235);
        disc(x,0,z,r,.19,dark);
        disc(x,0,z,r*.87,.2,heavy ? white : id === 'patrol' ? amber : red);
        disc(x,0,z,r*.52,.21,steel);
        disc(x,0,z,r*.32,.22,dark);
        disc(x,0,z,r*.17,.23,amber);
      }
    }
    if (id === 'patrol') {
      block(0,.34,-.38,1,.28,.43,dark);
      block(0,.36,-.35,1.08,.2,.29,amber);
      block(0,.04,-.3,1.43,.04,.38,steel);
      disc(0,-.28,1.79,.065,.1,red);
      for (const x of [-.19,.19]) for(let i=0;i<3;i++) block(x,.04,-.33,1.11+i*.08,.15,.04,dark);
    } else if (id === 'gunner' || id === 'bunker') {
      block(0,.48,-.39,.92,.31,.46,dark);
      if (heavy) {
        for (const x of [-.19,.19]) {
          block(x,.21,-.43,1.15,.21,.6,steel);
          block(x,.24,-.445,1.68,.24,.14,dark);
          block(x,.245,-.447,1.58,.245,.08,amber);
          block(x,.22,-.44,1.22,.23,.26,white);
        }
      } else for (let i = 0; i < 3; i++) {
        const z = 1.06 + i * .19;
        plate(0,.42,[[-.25,z],[-.56,z+.04],[-.74,z+.19],[-.25,z+.16]],dark);
        plate(0,.44,[[-.35,z+.04],[-.54,z+.07],[-.66,z+.15],[-.35,z+.13]],amber);
      }
    } else if (id === 'spring') {
      for (const x of [-.11,.11]) {
        const y = x < 0 ? -.48 : -.29;
        plate(x,.07,[[0,1.64],[y,2.03],[y+.04,2.15],[.11,1.71]],dark);
        plate(x,.08,[[.01,1.68],[y+.03,2.04],[y+.05,2.1],[.08,1.72]],amber);
      }
      disc(0,-.015,1.62,.115,.35,dark);
      disc(0,-.015,1.62,.085,.38,amber);
      disc(0,-.015,1.62,.047,.4,white);
    } else if (!drone) {
      const w = heavy ? .84 : .63;
      block(0,w-.05,.12,.77,.23,.3,dark);
      plate(0,w,[[.65,.53],[.45,.53],[.22,1.15],[.36,1.18]],heavy ? white : red);
      plate(0,w+.015,[[.6,.64],[.41,.64],[.3,.92],[.49,.92]],dark);
      for (let i = 0; i < 2; i++) {
        const z = .65 + i*.14, y = .59 - i*.056;
        plate(0,w+.02,[[y,z],[y-.185,z],[y-.21,z+.07],[y-.03,z+.07]],amber);
      }
      // Front chevrons follow the slope of the plough.
      const front = (x,z) => [x,.65-(z-.53)*.29/.65+.032,z];
      for (const side of [-1,1]) {
        for (const h of heavy ? [.63,.8] : [.69]) {
          const x = side*w*.49;
          const a=front(0,h), b=front(x,h+.11), c=front(x,h+.195), d=front(0,h+.085);
          tri(a,b,c,amber,1); tri(a,c,d,amber,1);
        }
        disc(side*w*.5,.32,1.058,.075,.04,steel);
        disc(side*w*.5,.32,1.058,.042,.055,dark);
      }
      for (const x of [-.16,.16]) {
        plate(x,.14,[[-.13,1.1],[-.38,1.19],[-.62,heavy ? 1.54 : 1.83],[-.42,heavy ? 1.5 : 1.75]],heavy ? steel : red);
        if (!heavy) plate(x,.15,[[-.34,1.34],[-.42,1.36],[-.52,1.6],[-.41,1.55]],amber);
      }
    } else if (id === 'wasp') {
      for (const sign of [-1,1]) for (const x of [-.24,.24]) {
        const z = .2;
        plate(x,.09,[[.1,z],[-.56,z+sign*.32],[-.78,z+sign*.6],[-.45,z+sign*.52]],red);
        plate(x,.1,[[-.26,z+sign*.24],[-.46,z+sign*.31],[-.56,z+sign*.48],[-.45,z+sign*.44]],white);
      }
      disc(0,.21,.2,.18,.44,dark);
      disc(0,.21,.2,.135,.47,red);
      disc(0,.25,.22,.07,.49,white);
    } else {
      disc(0,0,.2,.22,.32,dark);
      disc(0,0,.2,.17,.36,amber);
      disc(0,0,.2,.115,.4,red);
      disc(0,.02,.24,.055,.44,white);
      for (let i = 0; i < 16; i++) {
        const pt = (u,r) => [Math.cos(u*Math.PI/8)*r,.2+Math.sin(u*Math.PI/8)*r];
        plate(0,.14,[pt(i,.46),pt(i,.57),pt(i+.94,.57),pt(i+.94,.46)],i%4 ? amber : white);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
    geo.translate(0,0,-pivot);
    const mesh = new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
    mesh.position.z = pivot;
    mesh.raycast = () => {};
    parent.add(mesh);
    rig.trim = mesh;
  }
  const mesh = rig.trim;
  if (!mesh) return;
  mesh.visible = !e.downed && !e.gone;
  const brace = e.foeRush === 'brace' || e.foeDive === 'brace';
  const hot = brace || e.foeRush === 'charge' || e.foeDive === 'dive';
  mesh.rotation.x = brace ? -.28 : e.foeRush === 'stun' ? .22 : e.foeDive === 'dive' ? -.45 : 0;
  mesh.scale.z = e.foeHopT > .82 ? .72 : 1;
  mesh.material.color.setScalar(hot ? 1.65 : e.foeRush === 'stun' ? .45 : 1 + (e.tellNow || 0) * .6);
}

export function botTrimScript() {
  return `const __workMotion = ${syncWorkbot.toString()};
const __botTrim = ((trim,hatch) => (T,e,m) => {
  trim(T,e,m);
  if (e.rule?.foe?.rock?.conduit) hatch(T,scene,e,m.userData,__world.time);
})(${syncBotTrim.toString()}, ${workbotConduit.toString()});
`;
}
