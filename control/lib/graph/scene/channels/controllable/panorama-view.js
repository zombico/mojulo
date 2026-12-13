// Outdoor side-map scenery. All layers are visual only. The far layer pans
// across one illustration, the nearer cables repeat, the fascia stays fixed.
export function mountPanoramas(THREE, scene, world) {
  const rule = world.camera.rule;
  function paint(width, height, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    draw(canvas.getContext('2d'));
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }
  function line(c, color, width, ...points) {
    c.strokeStyle = color; c.lineWidth = width; c.beginPath();
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i+1]);
    c.stroke();
  }
  function disk(c, x, y, r, color) {
    c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fillStyle = color; c.fill();
  }
  function gradient(c, height, stops) {
    const g = c.createLinearGradient(0,0,0,height);
    stops.forEach(([at, color]) => g.addColorStop(at,color));
    return g;
  }
  function horizon(c, dawn) {
    let seed = 937;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    c.fillStyle = gradient(c,600,dawn
      ? [[0,'#514496'],[.36,'#dd89a4'],[.48,'#ffc484'],[1,'#534986']]
      : [[0,'#031133'],[.35,'#064c85'],[.52,'#19c4e6'],[1,'#061939']]);
    c.fillRect(0,0,1200,600);
    if (dawn) {
      c.shadowColor = '#ffae48'; c.shadowBlur = 58;
      disk(c,920,203,62,'#fff5c5'); c.shadowBlur = 0;
      for (let i=0;i<65;i++) {
        const x=rand()*1200, y=rand()*255;
        line(c,'#ffd2ad88',rand()*3,x,y,x+rand()*230,y+rand()*6);
      }
    } else {
      for (let i=0;i<420;i++) disk(c,rand()*1200,rand()*257,rand()*1.3,'#a9eaff');
    }
    for (let k=0;k<3;k++) {
      const ink = (dawn ? ['#ab7493','#835a8e','#574782'] : ['#137dad','#095488','#072956'])[k];
      for (let x=0;x<1200;) {
        const w=14+rand()*26*(k+1), y=293+68*k-rand()*76;
        c.fillStyle=ink; c.fillRect(x,y,w,600-y);
        c.fillRect(x+w*.35,y-14,w*.35,16);
        if (rand()<.32) c.fillRect(x+w*.5,y-80,2,80);
        for (let a=x+5;a<x+w-4;a+=9) for (let b=y+7;b<580;b+=12) {
          if (rand()<.23) {
            c.fillStyle = rand()<.18 ? '#ffcd75' : '#68e5ff99'; c.fillRect(a,b,4,5);
          }
        }
        x += w+rand()*6;
      }
      if (dawn) {
        for (let i=0;i<145;i++) {
          const x=rand()*1200, y=308+95*k+rand()*50;
          const r=13+rand()*52;
          c.fillStyle=gradient(c,600,[[Math.max(0,(y-r)/600),'#ffc2b1'],[y/600,'#a87eb4'],[1,'#494182']]);
          c.beginPath(); c.arc(x,y,r,Math.PI,2*Math.PI); c.lineTo(x+r,600); c.lineTo(x-r,600); c.fill();
        }
      }
    }
    if (dawn) return;
    for (const x of [105,390,780,1045]) {
      const y = 62+rand()*110;
      for (const d of [-1,1]) line(c,'#123058',5,x,y,x+36*d,350);
      for (let j=1;j<=8;j++) {
        const b=y+j*(350-y)/8;
        line(c,'#14345b',3,x-4*j,b,x+4*j,b,x-4*(j-1),b-(350-y)/8);
      }
      c.shadowColor='#ff2344'; c.shadowBlur=12; disk(c,x,y,5,'#ff616b'); c.shadowBlur=0;
    }
    c.save(); c.translate(485,195); c.rotate(-.62);
    line(c,'#10234a',17,0,0,-85,124);
    c.fillStyle='#153667'; c.beginPath(); c.arc(0,-24,82,.3,Math.PI-.3); c.fill();
    c.beginPath(); c.ellipse(0,0,80,14,0,0,Math.PI*2); c.fillStyle='#579dda'; c.fill();
    for (const dx of [-68,-34,0,34,68]) line(c,'#275089',2,dx,0,dx*.68,46-Math.abs(dx)*.26,0,53);
    line(c,'#8bc8ff',3,-77,0,-41,11,0,14,41,11,77,0);
    line(c,'#102444',5,0,0,0,-49); disk(c,0,-49,6,'#ff8468'); c.restore();
  }

  function suspension(c) {
    for (let x=0;x<=1200;x+=40) {
      const y = 85+245*(1-((x-600)/600)**2);
      line(c,'#412e6155',2,x,y,x,600);
    }
    for (const [color,w,offset] of [['#392852',8,0],['#e9a6b4',2,-4],['#705180',3,14]]) {
      c.beginPath(); c.moveTo(0,85+offset); c.quadraticCurveTo(600,575+offset,1200,85+offset);
      c.strokeStyle=color; c.lineWidth=w; c.stroke();
    }
    for (const x of [0,1200]) for (const d of [-1,1]) {
      line(c,'#261d46',38,x,0,x+91*d,600);
      line(c,'#635381',22,x,0,x+91*d,600);
      line(c,'#f9ab90',4,x+10,0,x+91*d+10,600);
      for (let y=50;y<600;y+=100) {
        line(c,'#ffbc76',6,x+y*.15*d,y,x+(y+40)*.15*d,y+40);
        line(c,'#413459',13,x,y,x+y*.15*d,y);
      }
    }
  }

  function armor(c) {
    c.fillStyle='#0b172f'; c.fillRect(0,0,640,400);
    for (let x=0;x<640;x+=20) {
      c.fillStyle='#233c60'; c.fillRect(x,160,10,240);
      c.fillStyle='#435a78'; c.fillRect(x,160,2,240);
    }
    for (let x=0;x<640;x+=160) {
      c.fillStyle=gradient(c,155,[[0,'#6c8bb0'],[.22,'#284965'],[.25,'#102340'],[1,'#243f66']]);
      c.fillRect(x+2,0,156,153);
      line(c,'#7faac9',3,x+3,34,x+3,2,x+157,2);
      line(c,'#405981',3,x+4,46,x+156,46);
      if (x<320) for (let y=63;y<=130;y+=16) {
        line(c,'#05162b',9,x+20,y,x+140,y);
        line(c,'#52749b',2,x+20,y+5,x+140,y+5);
      } else {
        line(c,'#071325',21,x+26,82,x+124,82);
        line(c,'#7d9bbb',14,x+26,78,x+93,78,x+93,79);
        line(c,'#acc0d0',12,x+108,78,x+122,78);
      }
      for (const dx of [11,148]) for (const y of [26,142]) {
        disk(c,x+dx,y,5,'#061831'); disk(c,x+dx,y-1,3,'#adc9e2');
      }
    }
    for (const y of [185,216]) {
      line(c,'#091527',19,230,y,508,y);
      line(c,'#536b80',10,230,y,508,y);
      line(c,'#98c6d5',2,230,y-4,508,y-4);
    }
    for (const [color,w] of [['#051024',39],['#7597b5',30],['#253f63',26]]) {
      line(c,color,w,22,258,175,62,244,62);
    }
    for (const [x,y] of [[53,218],[126,124],[177,63]]) {
      disk(c,x,y,10,'#0a1933'); disk(c,x,y-1,6,'#7a96b7');
    }
    c.shadowColor='#00dfff'; c.shadowBlur=16;
    line(c,'#65faff',7,243,165,349,165); line(c,'#90ffff',6,390,216,439,216);
  }

  // Plane local x,y point along the run and up. Never enter ground rays.
  const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1),new THREE.Vector3(1,0,0));
  function panel(x,y,z,w,h,map,transparent=false) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w,h),
      new THREE.MeshBasicMaterial({map, transparent, depthWrite:!transparent, fog:false, toneMapped:false}));
    mesh.setRotationFromMatrix(basis);
    mesh.position.set(x,y,z);
    mesh.raycast = () => {};
    scene.add(mesh);
    return mesh;
  }
  const steel = paint(640,400,armor);
  steel.wrapS = THREE.RepeatWrapping;
  // Reuse the material maps across spans. UVs end at the actual gap edges.
  function repeat(mesh, u, v) {
    const uv=mesh.geometry.attributes.uv;
    for (let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*u,1-(1-uv.getY(i))*v);
  }
  function deck(dawn) {
    const map=paint(512,192,c => {
      const edge=dawn ? '#ffbd95' : '#72e6ff';
      c.fillStyle=gradient(c,192,[[0,edge],[.12,'#445587'],[.82,'#274066'],[1,'#7896be']]);
      c.fillRect(0,0,512,192);
      for (let x=0;x<512;x+=128) {
        const light=c.createLinearGradient(x,0,x+105,0);
        light.addColorStop(0,'#ffffff00'); light.addColorStop(1,x===128 ? edge+'b0' : '#95c6f36a');
        c.fillStyle=light; c.fillRect(x,0,107,192);
        line(c,'#06152a',5,x+3,0,x+3,192);
        line(c,'#a8c4ff',2,x+7,0,x+7,192);
      }
    });
    map.wrapS=THREE.RepeatWrapping;
    return map;
  }
  const tops=new Map();
  for (const {rect,panorama:p,deck:skin} of rule.zones) {
    if (!p) continue;
    const [a,b,lo,hi] = rect, w=b-a, h=hi-lo, mid=(a+b)/2, z=(lo+hi)/2;
    const dawn=p.theme==='sunrise';
    const far=paint(1200,600,c => horizon(c,dawn));
    far.wrapS=THREE.MirroredRepeatWrapping;
    const sky=panel(-2.5,mid,z+.88,w,h*1.27,far);
    // Keep the drawn sky on missing files and while the optional art decodes.
    if (p.image) new THREE.TextureLoader().load(p.image, map => {
      map.colorSpace=THREE.SRGBColorSpace;
      map.wrapS=THREE.MirroredRepeatWrapping;
      sky.material.map=map;
      far.dispose();
    });
    const cables=dawn && !skin ? paint(1200,600,suspension) : null;
    if (cables) {
      cables.wrapS=THREE.RepeatWrapping;
      panel(-1.8,mid,z+.88,w,h*1.27,cables,true);
    }
    sky.onBeforeRender = (_renderer,_scene,camera) => {
      const center=camera.position.y;
      const map=sky.material.map;
      const travel=Math.max(-.5,Math.min(.5,(center-mid)/w));
      map.repeat.x=w/32;
      map.offset.x=.52+.15*travel-(center-a)/32;
      if (cables) {
        cables.repeat.x=w/29;
        cables.offset.x=.23-(center-a)/29+(center-mid)*.45/29;
      }
    };
    if (skin) {
      // The baked floor remains solid for collision. Project the same horizon
      // through the openings under the new fascia, accounting for perspective
      // so the image stays continuous across gaps as the camera moves.
      const verts=[];
      for (const [left,right,bottom,top] of p.floors) {
        const l=left-.035,r=right+.035,base=bottom-.12;
        const t=top-1.19, x=1.716;
        if (t<=base) continue;
        verts.push(x,l,base,x,r,base,x,r,t, x,l,base,x,r,t,x,l,t);
        // Wrap the exposed ends too. At oblique views a front-only mask
        // leaves a vertical strip of the baked slab hanging into each pit.
        for(const y of [l,r]) {
          const rear=-1.53;
          verts.push(x,y,base,rear,y,base,rear,y,t, x,y,base,rear,y,t,x,y,t);
        }
      }
      if(verts.length) {
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
        const mat=new THREE.ShaderMaterial({
          side:THREE.DoubleSide,
          uniforms:{skyTex:{value:far},skyCenter:{value:new THREE.Vector2(mid,z+.88)},
            skySize:{value:new THREE.Vector2(w,h*1.27)},scroll:{value:new THREE.Vector2()}},
          vertexShader:`#include <common>
            #include <logdepthbuf_pars_vertex>
            uniform vec2 skyCenter,skySize,scroll;
            varying vec2 skyUV;
            void main(){
              vec3 ray=position-cameraPosition;
              vec2 at=cameraPosition.yz+ray.yz*((-2.5-cameraPosition.x)/ray.x);
              vec2 baseUV=(at-skyCenter)/skySize+.5;
              skyUV=vec2(baseUV.x*scroll.x+scroll.y,baseUV.y);
              gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
              #include <logdepthbuf_vertex>
            }`,
          fragmentShader:`#include <logdepthbuf_pars_fragment>
            uniform sampler2D skyTex;
            varying vec2 skyUV;
            void main(){
              gl_FragColor=texture2D(skyTex,skyUV);
              #include <logdepthbuf_fragment>
              #include <colorspace_fragment>
            }`});
        const view=new THREE.Mesh(g,mat);
        view.name='deck-horizon'; view.raycast=()=>{};
        view.onBeforeRender=(renderer,stage,camera)=>{
          sky.onBeforeRender(renderer,stage,camera);
          const map=sky.material.map;
          mat.uniforms.skyTex.value=map;
          mat.uniforms.scroll.value.set(map.repeat.x,map.offset.x);
        };
        scene.add(view);
      }
      continue;
    }
    if (!tops.has(dawn)) tops.set(dawn,deck(dawn));
    for (const [left,right,bottom,top] of p.floors) {
      const width=right-left, depth=top-bottom, center=(left+right)/2;
      const face=panel(1.66,center,top-depth/2,width,depth,steel);
      repeat(face,width/8,Math.min(1,depth/4));
      const surface=panel(.08,center,top+.016,width,3.16,tops.get(dawn));
      surface.rotation.set(0,0,Math.PI/2);
      repeat(surface,width/6.4,1);
    }
  }
}

export function panoramaScript() {
  return '(' + mountPanoramas.toString() + ')(THREE, scene, __world);\n';
}
