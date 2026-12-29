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
      limit:"The model permits a second combing pass after rain. Real wet clumps could jam the skirt or bridge an inlet, and turning space and turf damage still need checks.",
      kit:{span:3,release:true,carry:true,collect:true,shared:true},parts
    };
  }
  // Four hub motors, independent trailing links and a shallow skid plate.
  box(0,.87,0,3.97,.39,5.21,"frame");
  box(0,1.39,0,4.41,.76,5.76,"shell");
  box(0,1.4,2.98,4.06,.5,.44,"rubber");
  box(0,1.4,-2.98,4.06,.5,.44,"rubber");
  for(const s of [-1,1]){
    box(s*1.46,1.45,3.21,.74,.20,.06,"tool");
    for(const d of [-1,1]){
      const x=3.29*s,z=2.07*d;
      cyl(s*2.27,1.42,z-.85,.56,.56,.56,"tool",90);
      box(s*2.41,1.27,z-.425,.34,.36,1.04,"frame",0,0,19);
      cyl(s*2.64,1.13,z,.48,.67,.48,"frame",90);
      cyl(x,1.13,z,2.26,1.29,2.26,"rubber",90);
      cyl(s*3.95,1.13,z,1.51,.12,1.51,"frame",90);
      cyl(s*4.03,1.13,z,1.13,.12,1.13,"shell",90);
      cyl(s*4.13,1.13,z,.58,.21,.58,"tool",90);
    }
    box(s*1.72,1.89,-.22,.28,.32,4.71,"frame");
  }
  // Removable battery cassette and mast base.
  box(0,2.04,-1.89,2.91,.57,1.36,"frame");
  box(0,2.35,-1.89,2.94,.11,1.39,"tool");
  for(const x of [-.78,-.39,0,.39,.78])
    box(x,2.42,-1.89,.13,.06,.91,"rubber");
  cyl(0,1.99,.31,1.86,.47,1.86,"frame");
  cyl(0,2.48,.31,1.27,.65,1.27,"shell");
  cyl(0,2.88,.31,1.42,.21,1.42,"tool");
  cyl(0,3.89,.31,.75,2.09,.75,"frame");
  // Hood over the underslung camera. Mast-top scanner has a full horizon.
  box(0,4.88,1.01,1.35,.36,2.51,"shell");
  cyl(0,5.15,.31,1.18,.26,1.18,"frame");
  cyl(0,5.45,.31,1.05,.39,1.05,"sensor");
  cyl(0,5.71,.31,1.17,.15,1.17,"shell");
  cyl(0,4.56,1.78,1.01,.39,1.01,"tool");
  cyl(0,4.28,1.78,.67,.29,.67,"frame");
  ball(0,3.84,1.78,1.26,1.21,1.23,"shell");
  cyl(0,3.82,2.33,.9,.55,.9,"frame",0,0,90);
  ball(0,3.82,2.60,.73,.73,.239,"sensor");
  return {
    name:"Sundog Rover",
    principle:"Four independently driven wheels skid-steer beneath the canopy. A mast scanner checks adjacent cells and a suspended camera reads the target at close range.",
    limit:"The grid only checks the sensor origin. Wheel slip, turning clearance, occluded trunks and code legibility from a low mast need field tests.",
    kit:{travel:true,high:false,range:1,view:1,diagonal:false},parts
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
