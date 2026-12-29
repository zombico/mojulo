// One model unit is local to each drawing.
function build(job) {
  const parts = []
  function box(...p) { parts.push(["box", ...p]) }
  function cyl(...p) { parts.push(["cyl", ...p]) }
  function ball(...p) { parts.push(["ball", ...p]) }

  if (job === "laundry") {
    // Combined folding deck and passive receiving shelf.
    box(0,1.78,0,9,.48,7.3,"frame")
    box(-1.34,2.09,0,6.22,.16,7.2,"shell")
    box(3.13,2.09,-1.35,2.49,.16,3.4,"shell")
    for (const x of [-4.22,4.22]) {
      for (const z of [-3.37,3.37]) {
        box(x,2.56,z,.23,4.92,.23,"frame")
        cyl(x,.08,z,.46,.16,.46,"rubber")
      }
      box(x,5.1,0,.33,.23,7.22,"shell")
      box(x,5.23,0,.15,.05,7,"frame")
      box(x,5.31,-2.85,.49,.35,.74,"tool")
    }
    // Low ribs grip the packet. Open grooves accept the three lower fingers.
    for (const dx of [-.82,-.275,.275,.82]) {
      box(-1.35+dx,2.235,-1.35,.295,.13,2.7,"rubber")
      box(-1.35+dx,2.235,1.35,.295,.13,2.64,"rubber")
      box(3.13+dx,2.235,-1.35,.295,.13,2.7,"frame")
    }
    for (const x of [-2.3,-.4]) box(x,2.18,0,.027,.02,5.4,"frame")
    box(-1.35,2.18,0,5.7,.02,.027,"frame")
    // Two folded pieces already stacked, one held above the ribs.
    for (let i=0;i<2;i++) {
      box(3.13,2.45+i*.32,-1.35,1.9,.30,2.7,"work")
      cyl(3.13,2.45+i*.32,0,.30,1.9,.30,"work",90)
    }
    box(-1.35,2.79,-1.35,1.9,.33,2.7,"work")
    cyl(-1.35,2.79,0,.33,1.9,.33,"work",90)
    // Bridge, sliding hoist, yaw bearing and tilting jaw.
    box(0,5.48,-2.85,8.64,.26,.33,"frame")
    box(-1.35,5.51,-2.85,.94,.52,.78,"shell")
    cyl(-1.35,4.99,-2.85,.46,.67,.46,"frame")
    cyl(-1.35,4.32,-2.85,.29,.84,.29,"shell")
    cyl(-1.35,3.89,-2.85,.62,.16,.62,"tool")
    box(-1.35,3.54,-2.85,.43,.62,.34,"frame")
    cyl(-1.35,3.24,-2.85,.4,1.9,.4,"tool",90)
    cyl(-.33,3.24,-2.85,.3,.17,.3,"frame",90)
    box(-1.35,2.9,-2.85,1.89,.66,.20,"tool")
    box(-1.35,3.11,-2.54,1.89,.18,.73,"shell")
    box(-1.35,2.99,-2.5,1.88,.08,.62,"rubber")
    for (const dx of [-.55,0,.55]) {
      box(-1.35+dx,2.59,-1.76,.17,.07,2.33,"tool")
    }
    ball(-.92,5.22,-2.51,.26,.28,.26,"sensor")
    return {
      name:"Reed",
      principle:"One bridge-mounted jaw turns and extends along each hem, sweeps it over a passive grip bed, then uses its lower fingers as a fork to stack the packet.",
      limit:"The narrow margin at 50 mm comes from archived mesh results. Hem capture, finger withdrawal and crease tension still need cloth trials.",
      kit:{stations:[],movers:1,retain:true,transfer:false,gap:50},parts
    }
  }

  if (job === "leaves") {
    // Rolling frame, sealed leaf hopper and fan.
    box(0,1.24,-.84,4.15,.35,4.63,"frame")
    for (const side of [-1,1]) {
      for (const z of [-2.42,.41]) {
        cyl(side*2.1,.87,z,1.74,.52,1.74,"rubber",90)
        cyl(side*2.38,.87,z,.88,.09,.88,"shell",90)
        cyl(side*2.45,.87,z,.38,.12,.38,"tool",90)
      }
    }
    box(0,2.41,-1.88,3.71,2.05,2.57,"shell")
    box(0,3.46,-1.88,3.89,.16,2.69,"frame")
    box(0,3.63,-1.88,3.7,.2,2.51,"shell")
    for (const x of [-1.2,1.2]) box(x,3.75,-1.88,.15,.12,2.45,"tool")
    cyl(0,2.45,-.36,1.86,.77,1.86,"frame",0,0,90)
    cyl(0,2.45,.06,1.49,.16,1.49,"tool",0,0,90)
    cyl(0,2.45,.44,.82,.78,.82,"shell",0,0,90)
    ball(0,2.43,.83,.84,.87,.84,"shell")
    cyl(0,1.55,1.17,.82,1.89,.82,"shell",0,0,-22)
    box(0,.55,1.54,5.77,.78,.4,"shell")
    box(0,.39,1.74,5.54,.43,.1,"rubber")
    // Pivot arms and a reversible tine drum ahead of the inlet.
    for(const side of [-1,1]) {
      box(side*1.92,1.43,1.11,.22,.28,.88,"frame")
      box(side*2.57,1.43,1.49,1.43,.28,.26,"frame")
      box(side*3.17,1.25,2.11,.21,.29,1.52,"frame",0,0,14)
      cyl(side*3.17,1.08,2.8,.72,.41,.72,"shell",90)
      cyl(side*3.39,1.08,2.8,.39,.09,.39,"tool",90)
      cyl(side*2.91,1.08,2.8,1.3,.12,1.3,"tool",90)
    }
    cyl(0,1.08,2.8,.46,6.14,.46,"frame",90)
    for (let i=0;i<10;i++) {
      let x = (i-4.5)*.575
      box(x,.565,2.95,.107,1.121,.11,"tool",0,0,-16)
      box(x,1.51,3.13,.107,1.12,.11,"tool",0,0,38)
    }
    box(1.46,3.96,-.91,.2,.55,.2,"frame")
    ball(1.46,4.26,-.91,.54,.41,.54,"sensor")
    for (const x of [-1.38,-.49,.41,1.32]) {
      ball(x,.15,2.03,1.06,.3,.47,"work")
    }
    return {
      name:"Sedge",
      principle:"A three-strip rover pulses a spring rake to break adhesion, then locks the same teeth low and drags leaves to the row. A separate suction slot feeds a hopper for unloading at the collection point.",
      limit:"Each collection tick includes delivery and return. Wet clumps, fan capacity, travel time and tyre grip are untested.",
      kit:{span:3,release:true,carry:true,collect:true,shared:true},parts
    }
  }

  // Short-wheelbase orchard rover. The two wheel banks drive independently.
  box(0,1.62,0,4.36,.46,6.64,"frame")
  box(0,2.07,-.1,4.14,.51,6.29,"shell")
  for (const side of [-1,1]) {
    for (const z of [-2.03,2.03]) {
      const x=side*2.83
      cyl(x,1.28,z,2.56,1.1,2.56,"rubber",90)
      cyl(side*3.39,1.28,z,1.58,.11,1.58,"frame",90)
      cyl(side*3.47,1.28,z,1.1,.1,1.1,"tool",90)
      cyl(side*3.55,1.28,z,.49,.12,.49,"shell",90)
      cyl(side*2.04,1.28,z,.62,1.06,.62,"frame",90)
      box(side*1.85,1.4,z,.56,.88,1.13,"frame")
    }
    box(side*2.55,2.72,0,1.69,.17,6.42,"tool")
    box(side*2.05,2.5,0,.22,.52,6.12,"frame")
    box(0,1.66,side*3.43,4.52,.42,.25,"rubber")
  }
  // Removable battery aft, camera gimbal and rotating occupancy scanner.
  box(0,2.73,-1.39,3.82,.92,2.98,"shell")
  box(0,3.23,-1.39,3.89,.12,3.06,"frame")
  for(const x of [-1.11,1.11]) box(x,3.32,-1.39,.19,.08,3.04,"tool")
  cyl(0,2.55,1.46,2.32,.46,2.32,"frame")
  cyl(0,2.92,1.46,1.96,.29,1.96,"tool")
  for(const side of [-1,1]) {
    box(side*.88,3.66,1.46,.22,1.51,.8,"shell")
    cyl(side*.92,4.01,1.46,.66,.56,.66,"frame",90)
    cyl(side*1.22,4.01,1.46,.45,.1,.45,"tool",90)
  }
  ball(0,4.01,1.46,1.49,1.47,1.6,"tool")
  cyl(0,4.01,2.31,1.1,.91,1.1,"rubber",0,0,90)
  cyl(0,4.01,2.78,.81,.09,.81,"sensor",0,0,90)
  cyl(0,3.58,-1.2,1.26,.58,1.26,"shell")
  cyl(0,4.55,-1.2,.4,1.42,.4,"frame")
  cyl(0,5.28,-1.2,1.41,.15,1.41,"tool")
  cyl(0,5.57,-1.2,1.28,.45,1.28,"sensor")
  cyl(0,5.89,-1.2,1.41,.19,1.41,"shell")
  return {
    name:"Dormouse",
    principle:"Two powered wheel banks steer by differential speed beneath the canopy. A mast scanner checks adjacent cells and a forward gimbal reads the target along the column.",
    limit:"The model treats each move as a point translation. Turning clearance, scanner occlusion, braking on wet ground and camera resolution still need trials.",
    kit:{travel:true,high:false,range:1,view:1,diagonal:false},parts
  }
}

function act(job,kit,obs,memory) {
  const send = command => ({command,memory})
  if (job === "laundry") {
    for (const edge of ["W","E","S"]) {
      if (!obs.done.includes(edge)) return send([edge])
    }
    return send(obs.ready ? "transfer" : "wait")
  }
  if (!obs.fresh) return send("wait")
  if (job === "leaves") {
    for (const [op,amount] of [["release",obs.bound],["carry",obs.loose],["collect",obs.row]]) {
      const first = amount.findIndex(n=>n>0)
      if (first < 0) continue
      if (kit.shared && op!=="collect" && obs.mode!==op) return send("switch")
      let end = Math.min(first+kit.span,amount.length)
      while (amount[end-1]===0) --end
      return send([op,first,end-first])
    }
    return send("hold")
  }
  if (typeof obs.code === "string") return send(["report",obs.code])

  // Search optimistically beyond the current scan, validating the first step.
  const map = memory.blocked || (memory.blocked={})
  const now = {}
  for (const [x,z,b] of obs.cells) map[z*9+x]=now[z*9+x]=b
  const seen = {[obs.z*9+obs.x]:true}
  const queue = [[obs.x,obs.z,null]]
  for (let i=0;i<queue.length;i++) {
    const [x,z,first] = queue[i]
    if (first && x===4 && z===10) return send(first)
    for (const [dx,dz] of [[0,1],[1,0],[-1,0],[0,-1]]) {
      const u=x+dx,v=z+dz,id=v*9+u
      if (u<0 || v<0 || u>8 || v>10 || map[id] || seen[id]) continue
      if (!first && now[id]!==false) continue
      seen[id]=true
      queue.push([u,v,first || [dx,dz]])
    }
  }
  return send("hold")
}
