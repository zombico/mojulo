// Each drawing uses its own scale. A strut joins two world-space endpoints.
function studio() {
  const parts = [];
  const round = v => Math.round(v * 1000) / 1000;
  function part(kind,x,y,z,w,h,d,role,rz=0,ry=0,rx=0) {
    parts.push([kind,x,y,z,w,h,d,role,rz,ry,rx].map(v => typeof v === "number" ? round(v) : v));
  }
  function strut(a,b,r,role) {
    const [dx,dy,dz] = b.map((v,i) => v-a[i]);
    const k = 180 / Math.PI;
    part("cyl", ...a.map((v,i)=>(v+b[i])/2), r, Math.hypot(dx,dy,dz), r, role,
         -k*Math.atan2(dx,Math.hypot(dy,dz)),0,k*Math.atan2(dz,dy));
  }
  return {parts,box:part.bind(null,"box"),cyl:part.bind(null,"cyl"),ball:part.bind(null,"ball"),strut};
}

function laundry() {
  const {parts,box,cyl,strut}=studio();
  // Central bed and two rails running past the north end of the bed
  box(.8,1.93,1,5.2,.28,5.2,"shell");
  for (const s of [-1,1]) {
    const x=3.87*s;
    for(const z of [-3.94,3.88]) {
      box(x,2.35,z,.22,4.56,.22,"frame");
      cyl(x,.09,z,.51,.18,.51,"rubber");
      strut([x,3.35,z],[x,4.5,z-.95*Math.sign(z)],.13,"tool");
    }
    for(const z of [-1.19,3.28]) {
      box(s*1.93,1.67,z,3.9,.25,.18,"frame");
    }
    box(x,4.62,0,.29,.29,8.45,"shell");
    box(x,4.83,0,.12,.15,8.36,"frame");
    box(x,4.92,.94,.53,.4,.7,"tool");
  }

  // Rubber registration islands along the inner margins
  for(const x of [-1.53,1.53]) box(x,2.08,1,.22,.045,4.91,"rubber");
  box(0,2.08,.84,2.83,.045,.2,"rubber");
  // West wing, part way into the stroke
  const a=28*Math.PI/180;
  function wing(r,h,w,t,d,role) {
    box(-1.8-r*Math.cos(a)+h*Math.sin(a),2.09+r*Math.sin(a)+h*Math.cos(a),
        1,w,t,d,role,-28);
  }
  wing(.83,-.1,1.63,.2,5.2,"tool");
  cyl(-1.8,2.08,1,.19,5.48,.19,"frame",0,0,90);
  cyl(-1.8,2.08,3.88,.47,.49,.47,"shell",0,0,90);
  cyl(-1.8,2.08,4.15,.26,.08,.26,"sensor",0,0,90);
  // Presented article
  wing(.69,.044,1.35,.075,4.7,"work");
  box(.61,2.138,1,4.79,.074,4.7,"work");
  // Travelling beam, lift and rotary wrist
  box(0,5.16,.94,7.95,.37,.32,"frame");
  box(0,5.32,1.105,7.35,.09,.055,"tool");
  box(3.06,5.09,.94,.79,.87,.74,"shell");
  cyl(3.06,4.23,.94,.43,1.01,.43,"frame");
  cyl(3.06,3.51,.94,.66,.45,.66,"shell");
  cyl(3.06,3.24,.94,.7,.12,.7,"tool");
  box(3.06,3.04,.94,.31,.34,4.41,"frame");
  // Central and folding end segments of the jaw
  for (const [z,d] of [[-.995,.56],[.94,3.23],[2.875,.56]]) {
    box(3.06,2.63,z,.32,.55,d,"tool");
    box(2.927,2.331,z,.46,.07,d,"rubber");
    box(2.927,2.088,z,.46,.036,d,"frame");
  }
  for (const z of [-.71,2.59]) cyl(3.06,2.887,z,.185,.47,.185,"shell",90);
  box(3.25,2.84,1,.12,.21,.53,"sensor");
  // Recessed receiving bay with passive spring platform
  box(0,.58,-3.13,3.94,.29,2.9,"frame");
  for(const x of [-1.82,1.82]) {
    box(x,1.07,-3.13,.14,2.14,2.88,"shell");
    box(x,1.27,-3.13,.17,.11,2.92,"tool");
  }
  box(1.82,2.169,-1.97,.18,.15,.23,"sensor");
  box(0,2.033,-1.665,3.5,.043,.17,"shell",0,0,-7);
  cyl(0,.956,-3.13,1.11,.46,1.11,"frame");
  box(0,1.24,-3.13,3.47,.16,2.77,"shell");
  for(let j=0;j<3;j++) box(0,1.44+.244*j,-3.13,3.18,.23,2.36,"work");
  return {
    name:"Selvedge",
    principle:"A hinged west leaf and a travelling east jaw turn the sides together over a grippy bed. The jaw shortens, turns across the hem for the south fold and then slides the packet north onto a spring tray.",
    limit:"The model supplies the depth and extension estimates. The jaw must still capture every layer without snags, hold a straight fold and clear the wing and tray under load.",
    kit:{stations:["W"],movers:1,retain:true,transfer:false,gap:50},parts
  };
}

function leaves() {
  const {parts,box,cyl,ball,strut}=studio();
  // Low crawler with an open belly between the two track loops
  for (const s of [-1,1]) {
    const x=1.84*s;
    box(x,.68,-.61,.81,1.36,3.25,"rubber");
    for(const z of [-2.235,1.015]) {
      cyl(x,.68,z,1.36,.81,1.36,"rubber",90);
      cyl(x+s*.43,.68,z,1.01,.08,1.01,"shell",90);
      cyl(x+s*.51,.68,z,.47,.12,.47,"tool",90);
    }
    box(x,1.445,-.64,.93,.23,4.08,"shell");
    strut([x,1.39,.27],[s*2.41,.85,2.79],.23,"frame");
    strut([x,1.52,-.83],[s*2.41,.85,2.79],.137,"tool");
    cyl(s*2.41,.85,2.79,.64,.28,.64,"shell",90);
  }
  box(0,1.19,-.53,3.74,.59,3.36,"frame");
  // Split suction shoe at the trailing edge of the comb
  box(0,.76,1.68,3.26,.97,.63,"frame",0,0,20);
  box(0,1.37,1.43,4.69,.46,.64,"shell",0,0,20);
  for(const x of [-1.54,0,1.54]) {
    box(x,.31,1.89,1.5,.29,.54,"tool");
    box(x,.42,1.84,1.44,.16,.43,"rubber");
  }
  // Drum with three selectively clutched combs and retractable backing aprons
  cyl(0,.85,2.79,.25,4.99,.25,"frame",90);
  for(const x of [-1.54,0,1.54]) {
    cyl(x,.85,2.79,.71,1.43,.71,"tool",90);
    box(x,.624,2.47,1.43,.63,.115,"rubber",0,0,28);
    box(x,1.095,3.165,1.46,.14,.71,"shell",0,0,-20);
    for(const dx of [-.53,0,.53])
      strut([x+dx,.86,2.95],[x+dx,.049,3.215],.078,"tool");
  }
  // Fan, rigid duct to tipping leaf basket, and strip detector
  strut([0,1.25,1.49],[0,2.05,.64],.76,"frame");
  cyl(0,2.15,.65,1.62,1.09,1.62,"shell",90);
  cyl(.56,2.15,.65,1.08,.1,1.08,"tool",90);
  strut([0,2.54,.72],[0,3.54,-.78],.57,"frame");
  box(0,2.64,-1.62,2.94,2.11,2.28,"shell",0,0,-9);
  box(0,3.749,-1.814,3.09,.21,2.48,"tool",0,0,-9);
  box(0,2.541,-2.766,2.61,1.64,.12,"frame",0,0,-9);
  strut([-1.26,1.52,.54],[-1.26,3.12,1.34],.128,"frame");
  box(-1.26,3.16,1.4,.76,.37,.42,"sensor",0,0,25);
  // Material waiting at the collection line
  for(let i=0;i<5;i++) ball(-1.84+.92*i,.16,3.83+.18*(i%2),.89,.36,.59,"work",0,17*i);
  return {
    name:"Bristleback",
    principle:"One three-strip comb oscillates to free leaves, then locks its flexible backing down to rake them into a row. A gated pickup feeds a fan and tipping basket for delivery to the drop point.",
    limit:"Each command includes the relevant travel and tool stroke. Wet clumps, soil drag, fan blockage, hopper capacity and the trip to empty it still need timed testing.",
    kit:{span:3,release:true,carry:true,collect:true,shared:true},parts
  };
}

function grove() {
  const {parts,box,cyl,ball,strut}=studio();
  // Four powered wheels. Each fork can swivel a quarter turn about
  // a vertical pin directly over the contact patch for lateral translation.
  for (const sz of [-1,1]) {
    const z=sz*1.98;
    box(0,2.77,z,5.94,.36,.49,"frame");
    for (const sx of [-1,1]) {
      const x=2.82*sx;
      cyl(x,1,z,2,.81,2,"rubber",90);
      cyl(x+.405*sx,1,z,1.37,.11,1.37,"shell",90);
      cyl(x+.49*sx,1,z,.82,.16,.82,"frame",90);
      cyl(x+.59*sx,1,z,.41,.09,.41,"tool",90);
      cyl(x-.43*sx,1,z,.56,.46,.56,"frame",90);
      box(x-.585*sx,1.57,z,.19,1.35,.44,"tool");
      box(x-.25*sx,2.18,z,.86,.23,.44,"tool");
      cyl(x,2.454,z,.4,.36,.4,"frame");
      cyl(x,3.01,z,.57,.22,.57,"shell");
    }
  }
  // Narrow sealed battery tub and fore/aft brush guards
  box(0,1.63,0,2.61,.92,4.32,"frame");
  box(0,2.25,0,2.97,.76,4.78,"shell");
  box(0,2.765,0,2.84,.33,3.45,"shell");
  for (const s of [-1,1]) {
    box(0,2.03,s*2.429,2.92,.23,.18,"rubber");
    box(s*1.49,2.37,0,.08,.27,3.25,"tool");
    strut([s*1.12,2.92,0],[s*.29,3.61,0],.14,"frame");
  }
  // Fixed-height mast and horizontal occupancy scanner
  cyl(0,3.23,0,.62,.69,.62,"frame");
  cyl(0,3.59,0,1.22,.19,1.22,"shell");
  cyl(0,3.78,0,1.1,.21,1.1,"sensor");
  cyl(0,3.95,0,1.23,.14,1.23,"shell");
  // Invert the old camera yoke to carry the lens from below
  cyl(0,4.12,0,.87,.24,.87,"tool");
  for(const s of [-1,1]) {
    box(.59*s,4.56,0,.18,.94,.34,"frame");
    cyl(.57*s,4.91,0,.4,.4,.4,"tool",90);
  }
  box(0,4.21,0,1.35,.17,.33,"frame");
  ball(0,4.91,0,1.03,1.06,1.19,"shell");
  cyl(0,4.91,.58,.74,.6,.74,"rubber",0,0,90);
  cyl(0,4.91,.89,.62,.08,.62,"sensor",0,0,90);
  return {
    name:"Groundshuttle",
    principle:"Four independently steered hub drives translate a low mast along either grid axis under the canopy. A range ring checks adjacent cells and a gimballed lens reads the target from close by.",
    limit:"The grid checks the sensor origin only. Field trials must verify wheel sweep and chassis clearance, traction, scan coverage, image quality and time to steer and drive each step.",
    kit:{travel:true,high:false,range:1,view:1,diagonal:false},parts
  };
}

function build(job) {
  if(job==="laundry") return laundry();
  if(job==="leaves") return leaves();
  if(job==="grove") return grove();
}

function fold(o) {
  const sides=["W","E"].filter(edge=>!o.done.includes(edge));
  if (sides.length) return sides;
  if (!o.done.includes("S")) return ["S"];
  return o.ready ? "transfer" : "wait";
}

function gather(k,o) {
  if (!o.fresh) return "wait";
  // Cover the leftmost outstanding strip. Trim the trailing empty lanes.
  for (const [op,bins] of [["release",o.bound],["carry",o.loose],["collect",o.row]]) {
    const start=bins.findIndex(n=>n>0);
    if (start<0) continue;
    if (op!=="collect" && k.shared && o.mode!==op) return "switch";
    let end=Math.min(start+k.span,bins.length);
    while (end>start+1 && !bins[end-1]) --end;
    return [op,start,end-start];
  }
  return "hold";
}

function survey(k,o,m) {
  if (!o.fresh) return "wait";
  if (typeof o.code==="string") return ["report",o.code];
  if (!m.map) { m.map={}; m.visited={}; m.noView={}; }
  const id=(x,z)=>x+9*z;
  const here=id(o.x,o.z);
  const clearNow={};
  for (const [x,z,blocked] of o.cells) {
    if(x<0||z<0||x>8||z>10) continue;
    m.map[id(x,z)]=blocked;
    if (!blocked) clearNow[id(x,z)]=true;
  }
  m.visited[here]=1+(m.visited[here]||0);
  m.noView[here]=true;

  // Expand from the whole set of remaining possible sight lines.
  // An unseen cell may figure in a route, but never as a first step.
  const dist={},queue=[];
  for (let z=10;z>=10-k.view;--z) {
    const i=id(4,z);
    if (m.map[i]) break;
    if (m.noView[i]) continue;
    dist[i]=0;
    queue.push(i);
  }
  const dirs=[[0,1],[1,0],[-1,0],[0,-1]];
  for (let q=0;q<queue.length;++q) {
    const i=queue[q],x=i%9,z=Math.floor(i/9);
    for(const [dx,dz] of dirs) {
      const u=x+dx,v=z+dz,j=id(u,v);
      if(u<0||v<0||u>8||v>10||m.map[j]||dist[j]!==undefined) continue;
      dist[j]=1+dist[i];
      queue.push(j);
    }
  }
  let best=Infinity,chosen="hold";
  for (const [dx,dz] of dirs) {
    const x=o.x+dx,z=o.z+dz,j=id(x,z);
    if(x<0||z<0||x>8||z>10||!clearNow[j]||dist[j]===undefined) continue;
    const score=1000*dist[j]+10*(m.visited[j]||0)+Math.abs(x-4);
    if (score<best) { best=score; chosen=[dx,dz]; }
  }
  return chosen;
}

function act(job,kit,obs,memory) {
  let command="hold";
  if (job==="laundry") command=fold(obs);
  if (job==="leaves") command=gather(kit,obs);
  if (job==="grove") command=survey(kit,obs,memory);
  return {command,memory};
}
