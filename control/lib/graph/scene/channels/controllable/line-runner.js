// AY-02A. Model space is four metres along Y. The top stays exactly at Z=0.
// Bake the key and sky bounce into the facets so the side map needs no extra
// lights or shadow passes. Batch by independent transform, not by material.
export function buildLineRunner(T, width, travel) {
  const shell = new T.Group(), guide = new T.Group();
  shell.name = 'gantry-line-runner';
  guide.name = 'gantry-guide';
  const ink=0x0a1326, blue=0x193656, alloy=0x547799, silver=0xa5c7da;
  const cyan=0x37efff, ice=0xbaffff, teal=0x078bb9;
  const beacons=[], joints=[];
  let coords=[], colors=[];
  function bake(g, tint, light=false) {
    const {position:v,normal:n}=g.attributes, c=new T.Color(tint);
    for(let i=0;i<(g.index?.count ?? v.count);i++) {
      const k=g.index ? g.index.getX(i) : i;
      const a=n.getX(k), b=n.getY(k), h=n.getZ(k);
      const key=Math.max(0,.53*Math.abs(a)-.32*b+.77*h);
      const rim=Math.pow(Math.max(0,.74*Math.abs(a)+.67*h),18);
      const f=light ? 1 : .23+.97*key;
      const spec=light ? 0 : rim*.23;
      coords.push(v.getX(k),v.getY(k),v.getZ(k));
      colors.push(c.r*f+spec*.54,c.g*f+spec*.8,c.b*f+spec);
    }
    g.dispose();
  }
  const mat=new T.MeshBasicMaterial({vertexColors:true});
  function finish(parent,name) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const m=new T.Mesh(g,mat);
    m.name=name;
    m.raycast=()=>{};
    parent.add(m);
    coords=[]; colors=[];
    return m;
  }
  // Profile vertices are longitudinal position and height. Extrude across the lane.
  function plate(points,x,depth,color,bevel=0,lit=false) {
    const s=new T.Shape(points.map(([y,z])=>new T.Vector2(y,z)));
    const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelSegments:1,
      bevelThickness:bevel,bevelSize:bevel});
    g.applyMatrix4(new T.Matrix4().set(0,0,1,x-depth/2, 1,0,0,0, 0,1,0,0, 0,0,0,1));
    bake(g,color,lit);
  }
  function box(x,y,z,d,w,h,c,lit=false) {
    bake(new T.BoxGeometry(d,w,h).translate(x,y,z),c,lit);
  }
  function disk(x,y,z,r,d,c,count=20,lit=false) {
    bake(new T.CylinderGeometry(r,r,d,count).rotateZ(Math.PI/2).translate(x,y,z),c,lit);
  }
  function arch(y,z,r,d,x,c,lit=false) {
    bake(new T.TorusGeometry(r,d,6,24).rotateY(Math.PI/2).translate(x,y,z),c,lit);
  }
  // A low, recessed rail. Its crown touches the wheel treads.
  const span=width+travel;
  for(const side of [-1,1]){
    const x=side*.52;
    box(x,0,-.949,.105,span,.13,blue);
    box(x,0,-.893,.175,span,.03,alloy);
    box(x,0,-1.015,.16,span,.028,ink);
    for(let i=0;i<span-.2;i+=.32) box(x+side*.056,i-span/2+.16,-.956,.015,.16,.035,ink);
    for(const end of [-1,1]){
      const y=end*(span/2-.085);
      box(x,y,-.79,.22,.17,.49,ink);
      box(x,y,-.79,.24,.12,.34,alloy);
      const a=coords.length;
      box(x,y,-.575,.25,.16,.065,cyan,true);
      beacons.push({a,b:coords.length,end});
    }
  }
  finish(guide,'Rail and buffers');
  // Spine, chamfered pressure shell, inset tread and full-width landing line.
  plate([[-1.94,-.13],[1.94,-.13],[1.94,-.36],[1.71,-.49],[1,-.49],
    [.72,-.68],[-.72,-.68],[-1,-.49],[-1.71,-.49],[-1.94,-.36]],0,1.12,ink,.03);
  plate([[-1.98,-.24],[-1.81,-.052],[1.81,-.052],[1.98,-.24],[1.98,-.32],
    [1.72,-.22],[-1.72,-.22],[-1.98,-.32]],0,1.29,teal,.018);
  box(0,0,-.045,1.24,3.64,.054,blue);
  for (const sign of [-1,1]) {
    box(0,1.792*sign,-.009,1.08,.055,.018,alloy);
    plate([[1.82,-.028],[1.995,-.203],[1.995,-.314],[1.82,-.16]]
      .map(([y,z])=>[sign*y,z]),0,1.17,blue);
    for(const x of [-.39,0,.39]) box(x,sign*1.995,-.245,.25,.007,.043,teal);
  }
  for(let i=-4;i<=4;i++){
    box(0,i*.39,-.010,.94,.37,.016,i%2 ? alloy : 0x355773);
    for(const x of [-.4,.4]) box(x,i*.39,-.004,.045,.24,.008,ink);
  }
  for(const side of [-1,1]){
    const x=side;
    box(.568*x,0,-.012,.038,3.52,.024,ice,true);
    box(.658*x,0,-.098,.025,3.62,.064,cyan,true);
    box(.666*x,0,-.069,.016,3.6,.016,ice,true);
    plate([[-.96,-.27],[.96,-.27],[.7,-.57],[-.7,-.57]],x*.595,.06,0x071226,.012);
    box(.62*x,0,-.625,.035,1.32,.024,silver);
    for(const sign of [-1,1]){
      const y=sign*1.396;
      const part=(points,at,depth,c,b=0,lit=false)=>plate(points.map(([u,z])=>[u*sign,z]),x*at,depth,c,b,lit);
      part([[.72,-.165],[.81,-.1],[1.796,-.1],[1.972,-.25],[1.972,-.395],
        [1.86,-.395],[1.72,-.218],[.79,-.218]],.66,.062,0x20bade,.012);
      part([[.88,-.149],[1.77,-.149],[1.86,-.225],[1.735,-.193],[.94,-.193]],.7,.013,cyan,0,true);
      const arm=coords.length;
      part([[.63,-.58],[.96,-.293],[1.79,-.293],[1.945,-.44],[1.945,-.61],
        [1.87,-.61],[1.72,-.398],[1.04,-.398],[.705,-.659]],.602,.093,blue,.019);
      part([[.68,-.56],[.969,-.308],[1.755,-.308],[1.8,-.35],[.99,-.35],[.71,-.601]],.66,.018,alloy);
      for(const u of [.98,1.73,1.89]) disk(.682*x,sign*u,u===1.89?-.47:-.337,.025,.023,silver,8);
      joints.push({a:arm,b:coords.length,y,kind:"arm"});
      box(.52*x,y,-.702,.195,.778,.116,blue);
      box(.52*x,y,-.536,.09,.078,.248,silver);
      const spring=coords.length;
      for(const z of [-.43,-.63]) box(.55*x,y,z,.215,.235,.048,alloy);
      const coil=Array.from({length:49},(_,i)=>new T.Vector3(
        .547*x+.087*Math.cos(i*Math.PI/6),y+.087*Math.sin(i*Math.PI/6),-.438-i*.00355));
      bake(new T.TubeGeometry(new T.CatmullRomCurve3(coil),48,.017,6,false),cyan);
      joints.push({a:spring,b:coords.length,y,kind:"spring"});
      disk(.637*x,y,-.695,.071,.048,alloy,8);
      disk(.67*x,y,-.695,.033,.025,silver,8);
      for(const u of [y-.253,y+.253]){
        const a=coords.length;
        disk(.52*x,u,-.714,.164,.18,ink,24);
        disk(.617*x,u,-.714,.134,.025,alloy,24);
        disk(.638*x,u,-.714,.103,.024,blue);
        arch(u,-.714,.112,.009,.655*x,cyan,true);
        disk(.658*x,u,-.714,.07,.03,ink,12);
        disk(.682*x,u,-.714,.046,.025,silver,8);
        disk(.68*x,u,-.81,.018,.02,ice,8,true);
        for(let i=0;i<6;i++) disk(.66*x,u+.086*Math.cos(i*Math.PI/3),-.714+.086*Math.sin(i*Math.PI/3),.009,.012,silver,6);
        joints.push({a,b:coords.length,y:u,kind:"wheel"});
      }
    }
  }
  const body=finish(shell,'Deck and bogies');
  for(const i of [-1,0,1]) for(const x of [-.64,.64]){
    plate([[-.126,.116],[-.008,.116],[.115,0],[-.008,-.116],[-.126,-.116],[-.012,0]]
      .map(([y,z])=>[i*.277+y,z-.415]),x,.018,cyan,0,true);
  }
  const arrows=finish(shell,'Direction');
  shell.scale.y=width/4;
  // Work against immutable bind positions. Keep the tread, wheel centres and
  // collision plane fixed. The load is taken up below the deck.
  const pos=body.geometry.attributes.position, rest=pos.array.slice();
  pos.setUsage(T.DynamicDrawUsage);
  const streaks=new T.BufferGeometry();
  const ends=new T.BufferAttribute(new Float32Array(12*6),3);
  streaks.setAttribute('position',ends);
  const sparks=new T.LineSegments(streaks,new T.LineBasicMaterial({
    color:0xffce73,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  sparks.raycast=()=>{};
  sparks.visible=false;
  sparks.frustumCulled=false;
  shell.add(sparks);
  const lamps=guide.children[0].geometry.attributes.color;
  const base=lamps.array.slice();
  const clack=[
    {type:'sweep',wave:'triangle',from:'D3',to:'D1',dur:.126,at:0,vol:.55},
    {type:'sweep',wave:'square',from:'E6',to:'B3',dur:.027,at:.003,vol:.087},
    {type:'sweep',wave:'sine',from:'G5',to:'E5',dur:.074,at:.053,vol:.14}
  ];
  let last, docked, riding=false, impact=-Infinity, bias=0;
  function update(t,offset,p,foot,play) {
    const continuous=last!=null && t>=last && t-last<.3;
    if(!continuous) impact=-Infinity;
    if(continuous && foot!=null && !riding) {
      impact=t;
      bias=Math.max(-1,Math.min(1,foot/(width*.5)));
    }
    riding=foot!=null;
    if(continuous && p.dock!==docked && p.age<.25 && play) play(clack);
    last=t;
    docked=p.dock;
    const direction=p.dock%2 ? 1 : -1;
    const landed=t-impact;
    const shock=landed<.6 ? .104*Math.exp(-8*landed)*Math.sin(26*landed) : 0;
    const brake=p.dock && p.age<.48 ? .068*Math.sin(28*p.age)*Math.exp(-9*p.age) : 0;
    const angle=-offset/.164, cos=Math.cos(angle), sin=Math.sin(angle);
    for(const {a,b,y,kind} of joints) {
      const side=Math.sign(y);
      const squeeze=shock*(1+.46*bias*side)+brake*(1+.55*direction*side)+.018*p.approach*p.dir*side;
      for(let i=a;i<b;i+=3) {
        const u=rest[i+1], z=rest[i+2];
        if(kind==='wheel'){
          pos.array[i+1]=y+cos*(u-y)-sin*(z+.714);
          pos.array[i+2]=-.714+sin*(u-y)+cos*(z+.714);
        }else{
          const weight=kind==='spring'?Math.max(0,Math.min(1,(z+.63)/.2)):1;
          pos.array[i+2]=z-weight*squeeze;
        }
      }
    }
    pos.needsUpdate=true;
    arrows.scale.y=p.dir;
    arrows.visible=p.count>0;
    arrows.geometry.setDrawRange(0,arrows.geometry.attributes.position.count*p.count/3);
    for(const {a,b,end} of beacons){
      const light=end===p.dir ? .42+.58*p.approach : .1;
      for(let j=a;j<b;j++) lamps.array[j]=base[j]*light;
    }
    lamps.needsUpdate=true;
    sparks.visible=p.dock>0 && p.age<.24;
    if(sparks.visible){
      sparks.material.opacity=1-(p.age/.24)**2;
      for(let i=0;i<12;i++) for(let j=0;j<2;j++){
        const dt=Math.max(0,p.age-j*.032);
        ends.setXYZ(2*i+j,.741,direction*(1.83-dt*(1.2+2.7*Math.abs(Math.cos(i*17)))),
          -.84+dt*(.45+2.9*Math.sin(i*13))-8*dt*dt);
      }
      ends.needsUpdate=true;
    }
  }
  return {shell,guide,arrows,update};
}
// Read motion from the same shuttle clock as the feet. Only a landing needs
// history. Repeated draws and scrubbed previews never replay a dock sound.
export function runnerClock(q,t) {
  const leg=q.seconds+q.dwell, index=Math.floor(t/leg), local=t-index*leg;
  const dir=index%2 ? -1 : 1, half=q.dwell/2;
  const dock=Math.floor((t+half)/leg);
  const age=t+half-dock*leg;
  const u=Math.max(0,Math.min(1,(local-half)/q.seconds));
  return {dir,dock,age,approach:Math.max(0,(u-.73)/.27),
    count:local>=leg-half ? 0 : Math.min(3,1+Math.floor(3*local/half))};
}
