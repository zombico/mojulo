// Serialized alongside buildHarbor. Reuse the baked room and form materials,
// modifying radiance before the page's grade. No new shadow or reflection pass.
export function dressPort({ trim, THREE, scene, sea, bodies, box, batch, random, layer, colliders }) {
  const { vessel, floor, opening, cargo } = sea.harbor;
  const painted = new Set(), supply = vessel === 'supply ship';
  const quay = opening && new THREE.Vector4(...opening);
  function coat(m, ship) {
    if (!m || painted.has(m) || (!ship && !m.isMeshBasicMaterial)) return;
    painted.add(m);
    const before = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + (ship ? '|hull' : '|quay');
    m.onBeforeCompile = function (sh, renderer) {
      before.call(this, sh, renderer);
      sh.uniforms.portRect = { value: quay };
      sh.uniforms.portFloor = { value: floor };
      sh.vertexShader = 'varying vec3 portP;\n' + sh.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\n portP = ' + (ship ? 'position;' : '(modelMatrix * vec4(transformed,1.)).xyz;'));
      sh.fragmentShader = `
varying vec3 portP;
uniform vec4 portRect;
uniform float portFloor;
float portHash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1031,.103,.0973));
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float portJoint(float t) {
  float w = max(.002,fwidth(t));
  return (1.-smoothstep(.002,.004+w,abs(fract(t+.5)-.5))) * min(1.,.009/w);
}
` + sh.fragmentShader.replace('#include <opaque_fragment>', `{
        vec3 p = portP;

        ${ship ? `
        // The form stores the assembled ship's metre coordinates on each bone.
        float u = abs(p.x) > 6.2 || p.y > -28.9 ? p.y : p.x;
        float h = p.z - 9.971;
        vec2 panel = h < -.035 ? vec2(u/3.5,h/1.3) : vec2(p.x/1.5,p.y/3.);
        float seam = max(portJoint(panel.x),portJoint(panel.y));
        float grain = portHash(floor(vec2(u+p.x,h+p.y)*76.));
        float salt = portHash(floor(vec2(u*15.,h*.7)));
        float stain = pow(salt,9.) * exp(-abs(h+.3)*.94)*smoothstep(.04,.22,abs(h));
        vec3 pigment = h < -.035 ? vec3(.31,.43,.49) : h < .04 ? vec3(.52,.45,.33) : vec3(1.23,1.03,.83);
        if(h < -2.42) pigment = vec3(1.15,.185,.075);
        if(abs(h+2.36)<.065) pigment = vec3(.045);
        if(abs(h+.31)<.09) pigment = vec3(1.75,.59,.09);
        float variation = .92 + .13*portHash(floor(panel)) + .09*grain;
        outgoingLight *= pigment * variation * (1.-.46*seam);
        outgoingLight = mix(outgoingLight,vec3(.105,.044,.019),stain*.68);
        vec2 aftLamp = vec2(abs(p.x)-1.1,p.y+29.15);
        float strip = exp(-dot(aftLamp,aftLamp)*.47);
        outgoingLight += vec3(.29,.135,.044)*strip*exp(-abs(h-1.2)*.52);
        float lamp = exp(-.105*pow(abs(mod(p.y+5.,12.)-6.),2.));
        outgoingLight += vec3(.14,.068,.019)*lamp*smoothstep(3.,7.5,abs(p.x))*smoothstep(-3.,1.,h);
        ` : `
        // Wet concrete, expansion joints and long highlights under the work lights.
        float rangeFade = 1.-smoothstep(18.,65.,length(cameraPosition - p));
        float left = p.x-portRect.x, right = p.x-portRect.z;
        float x = max(-left,right), y = p.y-portRect.y, z = p.z-portFloor;
        float localY = mod(y+1.,12.)-6.;
        vec2 v = vec2(x-4.,localY);
        float area = smoothstep(-2.,.5,x)*(1.-smoothstep(12.,17.,x))
          *smoothstep(-6.,0.,y)*(1.-smoothstep(portRect.w-portRect.y,portRect.w-portRect.y+6.,y));
        float wash = exp(-dot(v*v,vec2(.019,.067))) * area;
        float floorMask = 1.-smoothstep(.02,.12,abs(z));
        float grain = portHash(floor(p.xy*52.));
        float wet = portHash(floor(p.xy*vec2(9.,33.)));
        float seam = max(portJoint(x/2.5),portJoint(y/3.));
        vec3 n = normalize(cross(dFdx(p),dFdy(p)));
        vec3 eye = normalize(cameraPosition-p);
        vec3 lamp = normalize(vec3((4.-x)*sign(right),-localY,8.75-z));
        float sheen = pow(max(0.,dot(reflect(-lamp,n),eye)),18.)*(.15+.85*wet);
        vec3 warm = vec3(1.,.49,.17);
        float exposure = .15+.85*max(0.,dot(lamp,n));
        outgoingLight *= vec3(1.42,1.32,1.19);
        outgoingLight += diffuseColor.rgb*(vec3(.062,.083,.097)+warm*wash*.51*exposure);
        outgoingLight += warm*wash*(.007+.23*sheen);
        float foot = smoothstep(.0,.09,z)*(1.-smoothstep(.09,.52,z));
        outgoingLight *= 1.-foot*.62;
        outgoingLight *= 1. + floorMask*rangeFade*((grain-.5)*.19-seam*.45);
        `}
      }
      #include <opaque_fragment>`);
    };
    m.needsUpdate = true;
  }
  if (opening) scene.traverse(o => {
    if (o.geometry?.attributes.aLit) for (const m of [].concat(o.material)) coat(m, false);
  });
  if (opening) {
    // Contact under the level's actual stacks. Repeated tiers share a footprint.
    const footprints = new Map();
    for (const { min, max } of colliders) {
      const w = max[0]-min[0], d = max[1]-min[1];
      if (Math.abs(min[2]-floor) > .01 || min[1] < opening[1]-8 || max[1] > opening[3]+8) continue;
      if (!(max[0] <= opening[0] || min[0] >= opening[2])) continue;
      if (!(w === 1 && d === 1 || Math.abs(w-2.43)<.01 && Math.abs(d-6)<.01)) continue;
      const key = min.join(',');
      if (!footprints.has(key) || footprints.get(key).max[2] < max[2]) footprints.set(key, { min, max });
    }
    const pos = [], colors = [];
    for (const { min, max } of footprints.values()) {
      const [x,y] = min, w = max[0]-x, d = max[1]-y, h = max[2]-floor;
      const rect = t => [[x-t,y-t],[x+w+t,y-t],[x+w+t,y+d+t],[x-t,y+d+t]];
      const corners = [...rect(0), ...rect(.62)];
      for (let i=0; i<4; i++) {
        const j = (i+1)%4;
        for (const k of [i,i+4,j,j,i+4,j+4]) {
          pos.push(...corners[k], floor+.012);
          const shade = k < 4 ? .22 : 1;
          colors.push(shade, shade, shade);
        }
      }
      for (const s of [-1,1]) {
        const end = y + (s > 0 ? d : 0);
        for (const u of [.09, w-.09]) box(x+u,end,floor+h/2,.08,.06,h,0x323c3d);
        if (w > 2) {
          for (const u of [.33,1.11,1.32,2.1]) box(x+u,end+s*.05,floor+h/2,.044,.045,h-.15,0x77796d);
          box(x+.66,end+s*.061,floor+h-.52,.45,.02,.25,0xd69a43);
          for (let i=0;i<3;i++) box(x+1.68,end+s*.061,floor+h-.35-i*.09,.44,.02,.036,0xada792);
        } else {
          for (let z=.45;z<h;z+=.9) {
            box(x+.5,end+s*.02,floor+z,.2,.03,.12,0xcab797);
            box(x+.5,end,floor+z-.36,1,.04,.056,0x323c3d);
          }
        }
      }
    }
    if (pos.length) {
      batch('Quay freight hardware', false);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
      const shadow = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors:true, transparent:true,
        fog:false, depthWrite:false, premultipliedAlpha:true, blending:THREE.MultiplyBlending }));
      shadow.name = 'Freight contact';
      shadow.raycast = () => {};
      scene.add(shadow);
    }
  }
  // One atlas for the station signs and the vessel's painted service marks.
  // The canvas is generated locally, so there are no font or texture requests.
  if ((opening || supply) && typeof document !== 'undefined') {
    const atlas = document.createElement('canvas');
    atlas.width = 512;
    atlas.height = 2048;
    const ctx = atlas.getContext('2d'), uv = [], points = [];
    function label(row, text, solid) {
      const y = row * 128;
      if (solid) {
        ctx.fillStyle = '#1c292d';
        ctx.fillRect(0,y,512,128);
        ctx.fillStyle = '#e69a3e';
        ctx.fillRect(0,y,18,128);
      }
      ctx.fillStyle = solid ? '#ffdda4' : '#cec9b0';
      ctx.font = 'bold 92px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(text,256,y+96,438);
    }
    function mark(row, x, y, z, dx, dy, height) {
      for (const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
        points.push(x+dx*(u-.5),y+dy*(u-.5),z+height*(v-.5));
        uv.push(u,1-(row+1-v)/16);
      }
    }
    const texture = new THREE.CanvasTexture(atlas);
    texture.colorSpace = THREE.SRGBColorSpace;
    function signs(name, onShip) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      const m = new THREE.Mesh(g,new THREE.MeshBasicMaterial({ map:texture, alphaTest:.45 }));
      points.length = uv.length = 0;
      if (onShip) {
        m.position.set(...sea.at,sea.z);
        m.rotation.z = sea.heading-Math.PI/2;
        m.layers.enable(layer);
        trim.push(m);
      }
      m.name = name;
      m.raycast = () => {};
      scene.add(m);
    }
    if (opening) {
      const [left,start,right,end] = opening;
      let i = 0;
      for (let y=start+5; y<end && i<13; y+=12,i++) {
        label(i,'BAY '+String(i+1).padStart(2,'0'),true);
        for (const x of [left-4,right+4]) {
          mark(i,x,y-.315,floor+9.19,3.1,0,.77);
          mark(i,x,y+.315,floor+9.19,-3.1,0,.77);
        }
      }
      if (points.length) signs('Berth numbers',false);
    }
    if (supply) {
      label(13,'S  70',false);
      label(14,'KEEP CLEAR',false);
      mark(13,0,-35.07,floor-sea.z-1.33,5.7,0,1.38);
      mark(14,0,-29.3,floor-sea.z+.59,.93,0,.19);
      for (const s of [-1,1]) mark(13,s*5.63,-27.33,floor-sea.z+.67,0,s*2.49,.63);
      signs('Vessel markings',true);
    }
  }
  if (!supply) return;
  bodies.ship?.traverse(o => {
    if (o.isMesh && !o.userData.rlTwin) for (const m of [].concat(o.material)) if (m?.isMeshPhysicalMaterial) coat(m, true);
  });

  // Fittings in deck coordinates. The hull and the walking surface are unchanged.
  const deck = floor - sea.z, iron = 0x20292d, steel = 0x69747a, brass = 0xd78838;
  const fit = (x, y, z, w, d, h, color, gain) => box(x, y, deck + z, w, d, h, color, gain);
  const pane = () => random() < .32 ? 0xffc47b : 0x244454;
  for (const [y, w, z, h, length] of [[-29.097,11.2,0,2.9,12.5],[-27.597,10.4,2.85,2.8,10],[-24.597,9.6,5.6,2.9,6.5]]) {
    fit(0,y-.055,z+h-.12,w+.08,.17,.21,iron);
    fit(0,y-.148,z+h-.09,w+.1,.04,.045,brass);
    for (const side of [-1,1]) {
      fit(side*(w/2-.035),y+length/2-.25,z+h-.12,.25,length-.35,.21,iron);
      fit(side*(w/2-.04),y+length/2-.25,z+h+.16,.09,length-.38,.07,steel);
      for (let i = 0; i < length-1; i += 1.4) {
        fit(side*(w/2-.04),y+i+.22,z+h+.04,.065,.065,.34,steel);
        if (z >= 5) continue;
        const x = side*(w/2-.055);
        fit(x,y+i+.62,z+1.72,.16,.96,.64,iron);
        fit(x+side*.09,y+i+.62,z+1.72,.04,.8,.47,pane());
      }
      for (let j = 0; j < 3; j++) {
        const x = side*(1.6+j*1.22);
        fit(x,y-.04,z+1.66,1.05,.11,.7,iron);
        fit(x,y-.105,z+1.66,.9,.04,.52,pane());
        fit(x,y-.13,z+1.66,.05,.035,.57,steel);
      }
    }
  }
  // Aft weather door, recessed louvers, drain pipes, ladder and hooded lamps.
  fit(0,-29.15,1.18,1.39,.13,2.36,iron);
  fit(0,-29.24,1.16,1.14,.07,2.13,0x636d68);
  fit(0,-29.29,1.75,.69,.055,.54,iron);
  fit(0,-29.33,1.75,.54,.03,.4,0xffc889);
  fit(.34,-29.35,1.05,.31,.08,.065,brass);
  for (const s of [-1,1]) {
    fit(s*5.14,-29.2,1.4,.11,.16,2.8,0x924627);
    fit(s*2.65,-29.17,.7,1.9,.12,.69,iron);
    for (let j=0;j<6;j++) fit(s*2.65,-29.25,.46+j*.094,1.8,.06,.036,steel);
    fit(s*1.1,-29.3,2.47,.69,.42,.12,iron);
    fit(s*1.1,-29.34,2.39,.53,.22,.08,0xffc582,2.6);
    fit(4.82+s*.28,-29.35,1.54,.054,.07,3.08,brass);
    fit(s*6.02,-31.5,.035,.085,5,.035,brass);
    for(let i=0;i<3;i++) fit(s*6.48,-32.2+i*.58,.04,.53,.21,.025,0xd2a447);
  }
  for (let i=0;i<10;i++) fit(4.82,-29.35,.27+i*.29,.6,.075,.05,steel);
  // Funnel cap and heat shield, ventilators, rubbing rail, wheelhouse roof lights.
  for (let i = 0; i < 6; i++) fit(0,-29.73,6.25+i*.14,2.51,.36,.063,iron);
  fit(0,-27.55,7.37,2.68,4.24,.17,iron);
  fit(0,-27.55,7.1,2.71,4.25,.19,0xb14425);
  for (const s of [-1,1]) {
    fit(s*4.48,-24.23,8.76,.18,.2,.31,s<0 ? 0xec402c : 0x45d3b2,2);
    fit(s*4.95,-27.61,3.95,.09,.12,2.3,steel);
    for (let i=0;i<5;i++) fit(s*3.25,-29.18,.33+i*.18,.21,.05,.06,brass);
    for (let i=0;i<9;i++) fit(s*5.54,-19-i*.86,2.48,.1,.16,.16,iron);
    fit(s*5.57,-23.25,2.48,.1,11.6,.065,0x9f582d);
    fit(s*3.1,-35.03,-.33,.18,.055,.11,0xffd797,1.35);
    for (let i=0;i<8;i++) fit(s*5.74,-35.03,-.6-i*.22,i%2 ? .14 : .26,.065,.049,0xbfae8c);
  }
  // Segmented life rings hung against the aft bulkhead.
  for (const x of [-4.14,4.14]) {
    for (let i=0;i<32;i++) {
      const a = i*Math.PI/16;
      fit(x+.33*Math.cos(a),-29.24,.91+.33*Math.sin(a),.107,.14,.107,i%8<2 ? 0xece0c9 : 0xda4d1c);
    }
  }
  for (const c of cargo) {
    if (c.piece) continue;
    const [x,y] = c.at, [w,d,h] = c.size, z = c.z || 0;
    for (const s of [-1,1]) {
      for (let i=.16;i<w;i+=.33) fit(x-w/2+i,y+s*d/2,z+h/2,.085,.075,h-.1,c.colour || steel,.68);
      for (let i=.16;i<d;i+=.33) fit(x+s*w/2,y-d/2+i,z+h/2,.075,.085,h-.1,c.colour || steel,.68);
      fit(x,y+s*d/2,z+h-.07,w,.12,.14,iron);
      for (const u of [-1,1]) fit(x+u*(w/2-.1),y+s*d/2,z+h/2,.12,.15,h,steel);
    }
  }
  const fittings = batch('Supply ship fittings', true);
  fittings.layers.enable(0);
  trim.push(fittings);
}
