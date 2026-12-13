import { deckCue, mountDeckLight } from './deck-light.js';
// Decorative geometry only. +X faces the camera, Y follows the lane.
// Batch the static surfaces per zone so distant sections are frustum culled.
export function mountDecks(THREE,scene,world,lighting=mountDeckLight,cue=deckCue) {
  const profiles = {
    // running surface, armour, bevel, lane light, fasteners, inset
    roof:    [0x516e90,0x283954,0x546986,0x7df6ff,0xff8941,0x101f36],
    relay:   [0x45678d,0x263759,0x51678f,0x5cf6ff,0xfa762d,0x0c172e],
    bridge:  [0xffe1c2,0xeac8b4,0xfff4d6,0xffeb89,0xff9333,0x383450],
    plant:   [0x6c7580,0x344259,0x667691,0xffbb55,0xec6122,0x131b31],
    market:  [0x756595,0x45305f,0x925f9c,0xff9bec,0x59faff,0x201936],
    tower:   [0x65649c,0x332e58,0x6667a0,0xaebaff,0x5df1ff,0x141330],
    foundry: [0x607891,0x283a51,0x677d99,0xffbe5b,0xf06721,0x111929],
    reactor: [0x655477,0x382e4c,0x775776,0xff8154,0xffb33a,0x170f26],
  };
  const ink=0x080f20, steel=0x263451, shade=0x141c32;
  const material=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  const updateLight=lighting(THREE,material,cue);
  const colours=new Map(), terminals=[], rotors=[], spans=[];
  let vertices=[], rgb=[];
  function flush(name) {
    if (!vertices.length) return;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    const mesh=new THREE.Mesh(geo,material);
    mesh.name=name; mesh.raycast=()=>{}; scene.add(mesh);
    vertices=[]; rgb=[];
    return mesh;
  }
  function quad(a,b,c,d,tint) {
    if (!colours.has(tint)) colours.set(tint,new THREE.Color(tint));
    const col=colours.get(tint);
    vertices.push(...a,...b,...c,...a,...c,...d);
    for(let i=0;i<6;i++) rgb.push(col.r,col.g,col.b);
  }
  // A trapezoid with independently inset shoulders on the upper edge.
  function plate(x,l,r,lo,hi,col,dl=0,dr=0) {
    quad([x,l,lo],[x,r,lo],[x,r+dr,hi],[x,l+dl,hi],col);
  }
  function beam(x,y,z,Y,Z,w,col) {
    const k=.5*w/Math.hypot(Y-y,Z-z), a=(Z-z)*k,b=(y-Y)*k;
    quad([x,y+a,z+b],[x,y-a,z-b],[x,Y-a,Z-b],[x,Y+a,Z+b],col);
  }
  function ring(x,y,z,r,width,col,n=32,skip=0) {
    const p=(t,d)=>[x,y+d*Math.cos(t),z+d*Math.sin(t)];
    for(let i=0;i<n;i++) {
      const a=i*2*Math.PI/n,b=(i+1-skip)*2*Math.PI/n;
      quad(p(a,r),p(b,r),p(b,r-width),p(a,r-width),col);
    }
  }
  function cable(x,l,r,z,sag,w,col) {
    const at=t=>z-4*t*(1-t)*sag;
    for(let i=0;i<12;i++) beam(x,l+(r-l)*i/12,at(i/12),l+(r-l)*(i+1)/12,at((i+1)/12),w,col);
  }
  function surface(x,X,l,r,z,Z,col) {
    quad([x,l,z],[X,l,Z],[X,r,Z],[x,r,z],col);
  }
  for(const zone of world.camera.rule.zones) {
    const deck=zone.deck;
    if(!deck) continue;
    const {profile,spans:pieces}=deck;
    const [top,paint,lip,light,clip,deep]=profiles[profile];
    const bridge=profile==='bridge', foundry=profile==='foundry', reactor=profile==='reactor';
    // Vertical wall-kick runs need vertical cues, distinct from landing edges.
    for(const [l,r,b,t] of deck.walls || []) {
      const n=Math.max(1,Math.ceil((t-b)/4)), h=(t-b)/n;
      plate(1.57,l,r,b,t,deep);
      for(let i=0;i<n;i++) {
        const z=b+i*h;
        for(const s of [l+.12,r-.12]) {
          plate(1.59,s-.09,s+.09,z,z+h,paint);
          plate(1.61,s-.045,s+.045,z+h*.28,z+h*.68,light);
        }
        if(r-l<2) continue;
        plate(1.6,l+.27,r-.27,z+.11,z+h-.1,paint,.24,-.24);
        plate(1.62,l+.61,r-.61,z+.3,z+h-.42,shade,.51,-.51);
        for(const s of [l+1.3,r-1.3]) {
          if(r-l<4) break;
          for(let j=0;j<4;j++) plate(1.64,s-.16,s+.16,z+h*(.25+j*.12),z+h*(.3+j*.12),lip,.09,.09);
        }
        if(r-l>5) {
          const mid=(l+r)/2;
          beam(1.65,mid-1.3,z+.2,mid+1.3,z+h-.2,.41,steel);
          beam(1.66,mid-1.45,z+.2,mid+1.15,z+h-.2,.062,lip);
        }
      }
    }
    for(const [a,b,base,z] of pieces) {
      spans.push([a,b,z]);
      const width=b-a, h=z-base, n=Math.max(1,Math.round(width/5.4)), step=width/n;
      // Top-facing polygons extend behind the runner. A physical chamfer
      // joins them to the front instead of drawing a line across the feet.
      surface(-1.57,1.46,a,b,z+.026,z+.026,top);
      surface(1.46,1.7,a,b,z+.026,z-.083,lip);
      plate(1.705,a,b,base,z-.08,deep);
      surface(-1.5,-1.28,a,b,z+.035,z+.035,deep);
      surface(.89,1.04,a,b,z+.035,z+.035,lip);
      for(let j=0;j<n;j++) {
        const l=a+step*j,r=l+step,c=(l+r)/2;
        const bars=Math.max(1,Math.round(step/1.8));
        for(let k=0;k<bars;k++) {
          const y=l+k*step/bars;
          surface(-1.55,1.45,y,y+.035,z+.041,z+.041,deep);
          surface(1.14,1.4,y+.06,y+step/bars-.06,z+.042,z+.042,light);
          plate(1.72,y+.07,y+step/bars-.07,z-.225,z-.11,light);
        }
        if(h<1.6 || step<2) {
          plate(1.73,l+.02,r-.02,Math.max(base,z-1.18),z-.26,paint);
          continue;
        }
        // The underframe sits behind the lit outer skin and in front of the
        // solid. Supports and cables terminate inside their own span.
        const low=Math.max(base+.08,z-4.9);
        if(z-low>2.3) {
          if(!bridge) for(const s of [l+.24,r-.24]) {
            plate(1.74,s-.16,s+.16,low,z-.8,steel);
            plate(1.75,s-.13,s-.09,low,z-.8,lip);
          }
          if(!zone.panorama) {
            // Recessed service conduits and alternating banks of cooling fins.
            for(let k=1;k<=3;k++) {
              const d=1.59+k*.17;
              if(z-d>low) plate(1.73,l+.29,r-.29,z-d,z-d+.085,k===2?steel:shade);
            }
            if(z-low>3.5) for(let k=0;k<9;k++) {
              const y=c+(k-4)*step*.061;
              plate(1.73,y-.05,y+.05,low,z-2.39,shade);
            }
          }
          if(!bridge) {
            for(let k=0;k<2;k++) {
              cable(1.77,l+.22,r-.22,z-1.09,.77+k*.31,.13,ink);
              cable(1.78,l+.22,r-.22,z-1.03,.77+k*.31,.025,lip);
            }
            const end=Math.min(c-l-.35,z-low-1.35);
            for(const s of [-1,1]) {
              const y=c+s*(step*.5-.26);
              beam(1.8,y,low,y-s*end,low+end,.34,steel);
              beam(1.81,y,low+.14,y-s*end,low+end+.14,.054,lip);
            }
          } else {
            plate(1.74,l,r,z-1.49,z-1.12,deep);
            plate(1.75,l,r,z-1.48,z-1.42,steel);
            plate(1.75,c-.69,c+.69,z-1.99,z-1.16,steel,-.4,.4);
            plate(1.76,c-.49,c+.49,z-1.88,z-1.55,ink,-.15,.15);
            for(let k=-2;k<=2;k++) plate(1.77,c+k*.18-.05,c+k*.18+.05,z-1.79,z-1.61,light);
          }
        }
        plate(1.83,l,r,z-1.24,z-.27,shade);
        if(bridge) {
          for(let k=0;k<2;k++){
            const y=l+k*step/2;
            plate(1.88,y+.26,y+step/2-.39,z-.265,z-.18,clip,.07,-.07);
            plate(1.85,y,y+step/2-.49,z-1.32,z-.31,paint,.47,.47);
            plate(1.86,y+.45,y+step/2-.045,z-.41,z-.31,lip,.04,.04);
            plate(1.87,y,y+step/2-.49,z-1.38,z-1.28,0x9a7880,.05,.05);
          }
        } else {
          plate(1.85,l+.06,r-.06,z-1.09,z-.31,paint,.12,-.12);
          plate(1.87,l+.18,r-.18,z-.375,z-.31,lip);
          plate(1.88,c-.73,c+.73,z-1.12,z-.55,ink,.17,-.17);
          for(let k=0;k<3;k++) plate(1.89,c-.47,c+.47,z-.99+k*.13,z-.946+k*.13,steel);
          plate(1.91,l+.13,l+.48,z-1.04,z-.29,clip);
          plate(1.92,l+.2,l+.41,z-.83,z-.52,shade);
          for(const y of [l+.68,r-.37]) ring(1.93,y,z-.56,.071,.04,lip,8);
        }
        // A broken service lead, clear of the running surface.
        if (!bridge && h>2.1 && step>3 && j%3===1) {
          const y=c+.83;
          beam(1.95,y,z-.84,y+.2,z-1.26,.12,ink);
          beam(1.96,y,z-.84,y+.2,z-1.26,.047,clip);
          beam(1.95,y+.2,z-1.26,y+.51,z-1.44,.094,ink);
          beam(1.96,y+.2,z-1.26,y+.51,z-1.44,.036,clip);
          beam(1.97,y+.51,z-1.44,y+.62,z-1.52,.043,0xffe6ad);
          terminals.push([2,y+.62,z-1.52]);
        }
        // Near-camera conduit below the playable lane.
        if(j%3===1 && h>3.9 && !bridge) {
          plate(2.65,c-.53,c+.53,base,z-3.28,ink,.15,-.15);
          plate(2.67,c-.25,c+.25,z-3.56,z-3.47,clip);
          beam(2.64,l+.1,z-3.81,c,z-3.81,.17,ink);
        }
      }
      if(bridge && width>8.5) {
        const y=a+width*.55, high=z+(width>12?6.6:4.1);
        for(const s of [-1,1]) for(let k=0;k<4;k++) {
          const Y=y+s*Math.min(y-a-.1,b-y-.1)*(.46+.18*k);
          beam(-1.46,y,high-.4-k*.38,Y,z,.059,steel);
          plate(-1.37,Y-.14,Y+.14,z,z+.25,clip,.04,-.04);
        }
        plate(-1.32,y-.58,y+.58,z,high,deep,.38,-.38);
        plate(-1.29,y-.43,y+.43,z,high-.14,paint,.34,-.34);
        plate(-1.26,y-.1,y+.1,z,high-.55,clip,.05,-.05);
        plate(-1.24,y-.86,y+.86,z,z+.8,steel,.35,-.35);
      }
      if(['tower','roof','plant','market'].includes(profile) && width>=4) {
        for(let k=0;k<width-2;k+=7) {
          const y=a+k+1, up=z+(profile==='tower'?2.2:.98);
          plate(-1.32,y-.48,y+.48,z,up,deep,.16,-.16);
          plate(-1.26,y-.26,y+.26,z,up-.13,steel);
          for(let i=1;i<4;i++) plate(-1.23,y-.15,y+.15,up-.16-i*.136,up-.12-i*.136,i===1?light:deep);
          if (k+9<width) cable(-1.3,y+.28,y+6.72,up-.26,.47,.064,ink);
        }
      }
      if(profile==='relay' && width>=8) {
        const y=a+width*.7;
        plate(-1.38,y-1.3,y+1.3,z,z+.9,steel,.42,-.42);
        beam(-1.31,y,z+.7,y-.27,z+2.42,.48,deep);
        beam(-1.28,y+.67,z+.7,y-.27,z+2.25,.14,clip);
        ring(-1.23,y-.24,z+2.1,.43,.4,ink);
        ring(-1.21,y-.24,z+2.1,.26,.15,lip);
        // Parabolic reflector with a recessed bowl and a raised feed.
        const dish=(u,d)=>[-1.2,y+u*.78+d*.62,z+2.6-u*.62+d*.78];
        for(let k=-8;k<8;k++) {
          const u=k*.23,v=u+.23, curve=t=>t*t*.23;
          quad(dish(u,curve(u)),dish(v,curve(v)),dish(v,.82),dish(u,.82),k%3?0x354b72:0x425c87);
          quad(dish(u,.82),dish(v,.82),dish(v,.9),dish(u,.9),lip);
        }
        const [,Y,Z]=dish(0,1.95);
        for(const u of [-1.33,1.33]) {
          const [,A,B]=dish(u,.87); beam(-1.15,A,B,Y,Z,.066,shade);
        }
        ring(-1.1,Y,Z,.14,.13,light,10);
      }
    }
    if ((foundry || reactor) && pieces.length) {
      const [a,b,,z]=pieces[0], mid=(a+b)/2, roof=zone.rect[3]-.55;
      const back=foundry?0x15273c:0x1c1733, beamCol=foundry?0x374d68:0x48355a;
      plate(-1.45,a,b,z,roof,back);
      for(let i=0;i<12;i++){
        const y=a+(i+.5)*(b-a)/12;
        plate(-1.4,y-.81,y+.81,z,roof,shade);
        plate(-1.37,y-.76,y-.65,z,roof,beamCol);
        for(let j=0;j<4;j++) plate(-1.36,y-.49,y+.49,z+.42+j*.32,z+.53+j*.32,back);
        if(i%3===0) {
          plate(-1.32,y-.28,y+.28,z+2.1,roof,beamCol);
          plate(-1.31,y-.091,y+.091,z+3,roof-.25,foundry?0xb16a38:0x974355);
        }
      }
      for(const s of [-1,1]){
        const y=mid+s*9.5;
        beam(-1.23,y,z+1.3,y-s*2.4,roof,.73,beamCol);
        beam(-1.22,y,z+1.3,y-s*2.4,roof,.24,deep);
        cable(-1.17,mid,y,roof,1.75,.12,ink);
        plate(-1.11,y-.51,y+.51,z,roof,steel);
        for(let k=0;k<6;k++) plate(-1.09,y-.21,y+.21,z+2+k*.53,z+2.17+k*.53,light,.11,.11);
      }
      if(foundry) {
        for(const s of [-1,1]) {
          const y=mid+s*4.4;
          plate(-1.08,y-2.37,y+2.37,z+1.32,z+6.91,deep,.32,-.32);
          ring(-1.04,y,z+4.23,2.18,.22,beamCol);
          ring(-1.02,y,z+4.23,1.92,.06,0xcc7943,48,.24);
          plate(-1.01,y-2.25,y+2.25,z+6.48,z+6.78,clip);
        }
      } else {
        for (let i=0;i<5;i++) ring(-1.05+i*.01,mid,z+4.66,3.86-i*.56,.23,i%2?0x783e57:beamCol,48,.09);
        ring(-.97,mid,z+4.66,1.14,1.08,0x762d46);
        ring(-.95,mid,z+4.66,.67,.52,0xef6543,8);
      }
    }
    flush('deck-'+profile);
    if (foundry || reactor) for(const [a,b,,z] of pieces.slice(0,1)) {
      for(const s of foundry?[-1,1]:[0]){
        if(foundry) {
          for(let k=0;k<8;k++){
            const p=(a,r)=>[0,Math.cos(a)*r,Math.sin(a)*r],t=k*Math.PI/4;
            quad(p(t,.36),p(t+.38,.36),p(t+.72,1.79),p(t+.23,1.79),0x334867);
          }
          ring(.02,0,0,.47,.45,shade);
          ring(.03,0,0,.34,.1,clip);
        } else {
          ring(0,0,0,3.5,.17,0xff7746,12,.45);
          ring(0,0,0,1.62,.1,light,7,.23);
        }
        const mesh=flush('machinery-'+profile);
        mesh.position.set(-.91,(a+b)/2+s*4.4,z+(foundry?4.23:4.66));
        rotors.push([mesh,s || -.29]);
      }
    }
  }
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(1,24),
    new THREE.MeshBasicMaterial({color:ink,transparent:true,depthWrite:false}));
  shadow.name='pilot-contact'; shadow.raycast=()=>{}; shadow.visible=false;scene.add(shadow);
  function updateDecks() {
    for(const [m,speed] of rotors) m.rotation.x=world.time*speed;
    const e=world.byId[world.pilotId];
    updateLight(e,world.time);
    shadow.visible=false;
    if(!e || e.gone || e.downed || !e.grounded) return;
    const [x,y,z]=e.transform.pos;
    for(const [a,b,h] of spans) if(y>=a && y<=b && Math.abs(z-h)<.1) {
      const l=Math.max(a,y-.58),r=Math.min(b,y+.58);
      shadow.position.set(x,(l+r)/2,h+.055);
      shadow.scale.set(.4,(r-l)/2,1);
      shadow.material.opacity=.64;
      shadow.visible=true;
      break;
    }
  }
  updateDecks.terminals=terminals;
  return updateDecks;
}

export function deckScript() {
  return 'const __updateDecks = ('+mountDecks.toString()+')(THREE, scene, __world, '+mountDeckLight.toString()+', '+deckCue.toString()+');\n';
}
