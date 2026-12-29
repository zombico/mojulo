function build(job){
  const parts=[];
  const box=(...args)=>parts.push(["box",...args]);
  const cyl=(...args)=>parts.push(["cyl",...args]);
  const ball=(...args)=>parts.push(["ball",...args]);

  // Link ends specified in plan. Positive rotation about Y takes +X toward -Z.
  function arm(a,b,y,w,h,role) {
    let dx=b[0]-a[0], dz=b[1]-a[1];
    box((a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.hypot(dx,dz),h,w,role,
      0,-Math.atan2(dz,dx)*180/Math.PI);
  }
  if(job==="laundry"){
    // Open-sided table, integral stack well at right
    for (const x of [-3.3,3.3]){
      box(x,.11,0,.67,.22,5.45,"rubber");
      for(const z of [-2,2]) box(x,.87,z,.35,1.58,.35,"frame");
    }
    box(-.18,1.59,0,7.1,.32,4.6,"frame");
    box(-1.32,1.9,0,5.84,.3,5.34,"shell");
    box(3.06,1.31,-1.18,3.05,.22,2.98,"shell");
    for(const x of [1.68,4.45]) box(x,1.62,-1.18,.15,.58,2.96,"frame");
    box(3.06,1.62,-2.63,2.92,.58,.14,"frame");
    for(let i=0;i<2;i++)
      box(3.06,1.54+i*.24,-1.19,2.42,.215,2.48,"work");
    // Registration deck. Gaps between narrow ribs admit the fork on pickup.
    for(let i=-3;i<=3;i++)
      box(-1.32+i*.341,2.09,0,.166,.08,5.21,"rubber");
    for(const x of [-3.38,.74]) box(x,2.075,0,1.56,.05,5.21,"shell");
    box(-1.32,2.167,0,5.48,.074,4.86,"work");
    // Cantilevered rotary links, telescoping quill and the wrist drive
    const shoulder=[.45,-3.16], elbow=[-1.37,-.29], wrist=[-4.12,-2.75];
    box(.45,1.65,-2.85,1.02,.46,1.91,"frame");
    cyl(.45,3.56,-3.16,.69,3.7,.69,"shell");
    cyl(.45,5.41,-3.16,.99,.46,.99,"frame");
    arm(shoulder,elbow,5.75,.88,.51,"shell");
    arm(elbow,wrist,5.11,.62,.39,"shell");
    cyl(.45,5.76,-3.16,.9,.62,.9,"shell");
    cyl(elbow[0],5.47,elbow[1],1.03,1.25,1.03,"frame");
    cyl(elbow[0],6.14,elbow[1],.7,.15,.7,"tool");
    box(-1.37,4.72,-.29,.58,.39,.54,"frame");
    ball(-1.37,4.5,-.29,.41,.29,.41,"sensor");
    cyl(-4.12,4.64,-2.75,.73,1.73,.73,"frame");
    cyl(-4.12,3.13,-2.75,.384,1.37,.384,"shell");
    cyl(-4.12,2.36,-2.75,.7,.47,.7,"tool",0,0,90);
    // Single jaw, shown acquiring the western selvage
    cyl(-4.12,2.32,0,.24,5.14,.24,"frame",0,0,90);
    for(const z of [-2.38,0,2.38]) box(-4.08,2.38,z,.20,.55,.16,"tool");
    box(-3.81,2.61,0,.7,.12,4.99,"tool");
    box(-3.76,2.51,0,.54,.09,4.83,"rubber");
    box(-4.14,2.121,0,.23,.031,4.96,"tool");
    for(let i=-7;i<=6;i++)
      box(-3.8,2.119,(i+.5)*.341,.69,.021,.127,"tool");
    // At packet pickup the inner six tape springs extend from a common reel.
    cyl(-4.36,2.35,0,.44,2.16,.44,"frame",0,0,90);
    for(const z of [-1.04,1.04]) cyl(-4.36,2.35,z,.48,.09,.48,"tool",0,0,90);
    return {
      name:"Selvage",
      principle:"One swivelling fork jaw carries each edge through an arc over a ribbed, high-friction bed. The same jaw turns across the bed to lift the folded packet into a side well.",
      limit:"The gap estimate comes from reference packets. Jaw entry, cloth tension, wrist clearance and release over the stack need tests with real garments.",
      kit:{stations:[],movers:1,retain:true,transfer:false,gap:50},parts
    };
  }
  if(job==="leaves"){
    // Bridge chassis and paired traction bogies
    box(0,1.29,-.42,8.72,.42,3.65,"frame");
    for(const s of [-1,1]){
      box(s*3.93,.71,-.48,.95,1.42,3.52,"rubber");
      for(const z of [-2.24,1.28]){
        cyl(s*3.93,.71,z,1.42,.95,1.42,"rubber",90);
        cyl(s*4.43,.71,z,.88,.11,.88,"shell",90);
      }
      box(s*3.94,1.6,-.5,1.14,.33,4.24,"shell");
      box(s*3.98,1.61,2.22,.29,.37,2.69,"frame",0,0,26);
      cyl(s*4.04,1.03,3.35,.91,.53,.91,"tool",90);
    }
    // Removable bin, cyclone cap and intake plenum
    box(0,2.48,-1.04,6.44,1.93,3.57,"shell");
    box(0,3.48,-1.04,6.7,.22,3.69,"frame");
    cyl(0,3.99,-1.17,2.03,.83,2.03,"tool");
    cyl(0,4.43,-1.17,1.67,.1,1.67,"rubber");
    for(let i=-1;i<=1;i++) box(0,4.52,-1.17+.36*i,1.29,.075,.082,"frame");
    for (const s of [-1,1]){
      box(s*2.49,2.68,.83,.29,2.22,.24,"frame");
      ball(s*2.49,3.9,.83,.53,.45,.52,"sensor");
    }
    box(0,2.45,1.05,5.81,.72,.84,"shell");
    // One common lift shaft. Each bank has its own cam, cuff and slot gate.
    cyl(0,1.03,3.35,.32,8.36,.32,"frame",90);
    for(const x of [-2.45,0,2.45]){
      box(x,1.5,1.69,.86,2.37,.74,"frame",0,0,-17);
      box(x,.39,2.04,2.39,.46,.69,"shell");
      box(x,.177,2.28,2.22,.19,.14,"rubber");
      cyl(x,1.03,3.35,.58,2.29,.58,"tool",90);
      box(x,1.23,3.11,2.30,1.04,.14,"shell",0,0,-17);
      box(x,.73,3.26,2.3,.15,.19,"rubber",0,0,-17);
      for(let j=-2;j<=2;j++)
        box(x+j*.461,.546,3.50,.078,1.06,.129,"tool",0,0,-17);
    }
    return {
      name:"Mudlark",
      principle:"A three-bank tracked rake combs the litter, then slides a skirt down the tines to push it to the headland. Independently gated suction shoes feed a removable bin for delivery.",
      limit:"The passes assume turn space and dry leaves. Wet clumps could jam the skirt or bridge an inlet, and the tracked chassis still needs a turf damage test.",
      kit:{span:3,release:true,carry:true,collect:true,shared:true},parts
    };
  }
  // Three helium cells lashed into a lenticular envelope, four reversible drive pods
  for(const x of [-1.97,1.97]) ball(x,6.48,0,3.98,4.86,7.15,"shell");
  ball(0,6.47,0,4.67,5.67,8.04,"shell");
  for(const s of [-1,1]){
    ball(0,6.51,s*3.85,1.49,1.47,.58,"tool");
    box(s*2.04,3.94,0,.29,.21,4.54,"frame");
    for(const z of [-1.76,1.76]){
      box(s*2.04,4.52,z,.16,1.05,.18,"tool");
      box(s*1.22,3.52,z,.19,1.95,.18,"frame",-s*62);
    }
    box(s*.64,3.07,0,.25,.27,4.27,"frame");
    box(s*.55,2.43,0,.44,.89,2.87,"shell");
    // Outriggers terminating in swivel drives. Fore and aft pairs shown at right angles.
    for(const d of [-1,1]){
      let x=s*3.1,z=d*1.62;
      box(s*2.53,3.93,z,.99,.21,.21,"frame");
      cyl(x,3.56,z,.25,.84,.25,"tool");
      const side=d<0;
      cyl(x,2.93,z,.43,.79,.43,"frame",side?90:0,0,side?0:90);
      let u=side?s*.421:0,v=side?0:.421;
      ball(x+u,2.93,z+v,.33,.33,.33,"tool");
      for(const k of [-1,1]){
        let q=s*k;
        ball(x+u+(side?0:q*.20),2.93+k*.32,z+v+(side?q*.20:0),
          .145,.80,.23,"rubber",side?0:-s*32,0,side?s*32:0);
      }
    }
  }
  box(0,2.58,0,1.24,.96,3.37,"frame");
  cyl(0,2.22,1.36,1.01,.53,1.01,"shell");
  cyl(0,2.01,1.36,.87,.32,.87,"sensor");
  cyl(0,1.71,1.36,.67,.29,.67,"frame");
  ball(0,1.27,1.36,1.26,1.21,1.23,"shell");
  cyl(0,1.25,1.91,.9,.55,.9,"frame",0,0,90);
  ball(0,1.25,2.18,.73,.73,.239,"sensor");
  return {
    name:"Sundog",
    principle:"A buoyant three-cell airship starts at canopy clearance. Reversible swivel propellers translate the underslung scanner and zoom camera between confirmed clear cells.",
    limit:"The grid tests the camera position alone. Envelope clearance, lift margin, station keeping in gusts and reliable optical reads need separate trials.",
    kit:{travel:true,high:true,range:1,view:3,diagonal:false},parts
  };
}

function act(job,kit,obs,memory){
  const send=command=>({command,memory});
  if(job==="laundry"){
    for(const edge of ["W","E","S"])
      if(!obs.done.includes(edge)) return send([edge]);
    return send(obs.ready?"transfer":"wait");
  }
  if(!obs.fresh) return send("wait");
  if(job==="leaves"){
    for(const [field,op] of [["bound","release"],["loose","carry"],["row","collect"]]){
      const items=obs[field];
      const start=items.findIndex(v=>v>0);
      if(start<0) continue;
      if(kit.shared && op!=="collect" && obs.mode!==op) return send("switch");
      let end=Math.min(start+kit.span,items.length);
      while(end>start+1 && !items[end-1]) end--;
      return send([op,start,end-start]);
    }
    return send("hold");
  }
  if(typeof obs.code==="string") return send(["report",obs.code]);
  // Optimistic breadth-first route, recomputed after every fresh scan.
  // A route can cross unseen cells later. Its first step must be clear right now.
  const seen=memory.blocked || {};
  const clear={};
  for(const [x,z,blocked] of obs.cells){
    seen[x+9*z]=blocked;
    if(!blocked) clear[x+9*z]=true;
  }
  memory.blocked=seen;
  const q=[[obs.x,obs.z,null]], visited={[obs.x+9*obs.z]:true};
  for(let i=0;i<q.length;i++){
    const [x,z,first]=q[i];
    if(x===4 && z===10) return send(first||"wait");
    const toward=x>4?-1:1;
    for(const [dx,dz] of [[0,1],[toward,0],[-toward,0],[0,-1]]){
      const a=x+dx,b=z+dz,k=a+9*b;
      if(a<0||a>8||b<0||b>10||visited[k]||seen[k]||(!first&&!clear[k])) continue;
      visited[k]=true;
      q.push([a,b,first||[dx,dz]]);
    }
  }
  return send("hold");
}
