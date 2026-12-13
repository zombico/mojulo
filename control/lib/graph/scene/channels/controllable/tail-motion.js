// Runtime companion to the helmet's five-sided ponytail sweeps. Recover
// each ring once from the loft bands, independent of triangle winding.
// Return null for other hair layouts, including subdivided or welded bakes.
export function bindTails(mesh, range, count) {
  const geo=mesh?.geometry, pos=geo?.attributes.position;
  if (!range || !count || !pos || geo.index || range[1]-range[0]!==2*count*60 ||
      range[0]<0 || range[1]*3>pos.count) return null;
  const key=(a,i)=>a[i]+','+a[i+1]+','+a[i+2];
  const points=new Map(), locks=[];
  for (let l=0;l<count*2;l++) {
    const start=range[0]*9+l*540, nodes=new Map(), rings=[];
    for (let i=start;i<start+540;i+=3) {
      const id=key(pos.array,i);
      if (!nodes.has(id)) nodes.set(id,{x:pos.array[i],y:pos.array[i+1],z:pos.array[i+2],copies:[]});
      const node=nodes.get(id);
      node.copies.push(i);
      points.set(id,node);
    }
    if (nodes.size!==32) return null;
    const seen=new Set();
    function ring(offset,n,step) {
      const row=[];
      for (let t=0;t<n;t++) for (let k=0;k<9;k+=3) {
        const p=nodes.get(key(pos.array,start+offset+step*t+k));
        if (!seen.has(p)) { seen.add(p); row.push(p); }
      }
      const mean=k=>row.reduce((v,p)=>v+p[k],0)/row.length;
      rings.push({row,x:mean('x'),y:mean('y'),z:mean('z')});
    }
    // The back cap includes one stationary centre, the tip one moving point.
    ring(450,5,18);
    for (let i=0;i<5;i++) ring(i*90,10,9);
    ring(459,5,18);
    if (rings.some((r,i)=>r.row.length!==(i===0?6:i===6?1:5))) return null;
    const root=rings[0], rim=root.row.filter(p=>p.copies.some(i=>i<start+90));
    if (rim.length!==5) return null;
    for (const k of ['x','y','z']) root[k]=rim.reduce((sum,p)=>sum+p[k],0)/5;
    locks.push({rings,side:root.x>0?1:-1});
  }
  // Optional ink hulls duplicate vertices. Move their copies with the skin.
  const buffers=[geo];
  for (const child of mesh.children || []) if (child.userData?.ink && child.geometry) {
    const a=child.geometry.attributes.position.array;
    if (a.buffer===pos.array.buffer) continue;
    const slot=buffers.push(child.geometry)-1;
    for (let i=0;i<a.length;i+=3) {
      const node=points.get(key(a,i));
      if (node) (node.ink ||= []).push([slot,i]);
    }
  }
  for (const {rings} of locks) for (const {row} of rings) for (const p of row) {
    p.refs=[];
    const record=(slot,i)=>{
      const {position,normal}=buffers[slot].attributes;
      p.refs.push({i,a:position.array,n:normal?.array,nx:normal?.array[i],ny:normal?.array[i+1],nz:normal?.array[i+2]});
    };
    for (const i of p.copies) record(0,i);
    for (const [slot,i] of p.ink || []) record(slot,i);
  }
  return {buffers,locks,range};
}

// Damped angular springs. Each link follows its neighbour with a small
// delay. Use the simulation clock so hitstop, pause and replay agree.
export function stepTails(state,e,time,tilt) {
  const y=e.transform.pos[1], heading=e.transform.heading, vz=e.vel?.[2] || 0;
  const dt=time-state.time;
  if (dt===0) return false;
  if (!(dt>0 && dt<=.2) || Math.abs(y-state.y)>2.5) {
    Object.assign(state,{time,y,heading,vz,speed:0,turn:0,kick:0,chains:[1,-1].map(side=>({
      side,links:Array.from({length:6},()=>({pitch:0,roll:0,v:0,w:0}))
    }))});
    return true;
  }
  const speed=Math.min(12,Math.abs(y-state.y)/dt);
  const yaw=Math.atan2(Math.sin(heading-state.heading),Math.cos(heading-state.heading));
  const clamp=(v,r)=>Math.max(-r,Math.min(r,v));
  state.turn=clamp(state.turn*Math.exp(-dt*9)+yaw*.42,.65);
  state.kick=clamp(state.kick*Math.exp(-dt*12)+.034*(vz-state.vz)-.06*(speed-state.speed),.48);
  const steps=Math.ceil(dt*120), h=dt/steps;
  for (const {links,side} of state.chains) {
    const wave=Math.sin(3.8*time+side*.9);
    const trail=-.068*speed-.18*(e.dashT>0?1:0)+.035*vz+state.kick-.58*tilt+.043*wave;
    for (let n=0;n<steps;n++) for (let j=0;j<links.length;j++) {
      const b=links[j], prev=links[j-1], u=(j+1)/6;
      const pitch=Math.max(-1.22,Math.min(.31,trail*(.16+1.25*u)+side*(.11+.18*u)*Math.min(1,speed/6)+side*.065*u));
      const roll=clamp(state.turn-side*(.018*speed+.032*wave),.62)*u;
      const k=34-2*j+side;
      const aim=prev ? .58*pitch+.42*prev.pitch : pitch;
      const sway=prev ? .58*roll+.42*prev.roll : roll;
      b.v+=(k*k*(aim-b.pitch)-1.32*k*b.v)*h;
      b.w+=(k*k*(sway-b.roll)-1.42*k*b.w)*h;
      b.pitch+=b.v*h; b.roll+=b.w*h;
      b.c=Math.cos(b.pitch); b.s=Math.sin(b.pitch);
      b.a=Math.cos(b.roll); b.b=Math.sin(b.roll);
      // During a pivot let the ends trail the new heading.
      const twist=-state.turn*u*.78;
      b.h=Math.cos(twist); b.k=Math.sin(twist);
    }
  }
  Object.assign(state,{time,y,heading,vz,speed});
  return true;
}

export function poseTails(binding,state) {
  for (const {rings,side} of binding.locks) {
    const {links}=state.chains[side>0?0:1];
    let {x,y,z}=rings[0];
    for (let j=1;j<rings.length;j++) {
      const r=rings[j], prev=rings[j-1], {c=1,s=0,a=1,b=0,h=1,k=0}=links[j-1];
      // Rotate each rest segment, never stretch it. Rebuild from the tie.
      const dx=r.x-prev.x, dy=r.y-prev.y, dz=r.z-prev.z, t=s*dy+c*dz;
      const rx=a*dx+b*t, ry=c*dy-s*dz;
      x+=h*rx-k*ry; y+=k*rx+h*ry; z+=a*t-b*dx;
      for (const p of r.row) {
        const u=p.x-r.x, v=p.y-r.y, w=p.z-r.z, q=s*v+c*w;
        const px=a*u+b*q, py=c*v-s*w;
        for (const ref of p.refs) {
          const {i,a:out,n,nx,ny,nz}=ref;
          out[i]=x+h*px-k*py; out[i+1]=y+k*px+h*py; out[i+2]=z+a*q-b*u;
          if (n) {
            const d=s*ny+c*nz;
            const mx=a*nx+b*d, my=c*ny-s*nz;
            n[i]=h*mx-k*my; n[i+1]=k*mx+h*my; n[i+2]=a*d-b*nx;
          }
        }
      }
    }
  }
  for (const geo of binding.buffers) for (const attr of [geo.attributes.position,geo.attributes.normal]) {
    if (!attr) continue;
    if (geo===binding.buffers[0] && attr.addUpdateRange) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(binding.range[0]*9,(binding.range[1]-binding.range[0])*9);
    }
    attr.needsUpdate=true;
  }
}

export function mountTails(bind,step,pose) {
  const rigs=new WeakMap();
  return (rig,e,time)=>{
    if (!rig.fig.tailLocks) return;
    if (!rigs.has(rig)) {
      const i=rig.fig.bones.findIndex(b=>b.id==='head'), mesh=rig.boneMeshes[i];
      const binding=bind(mesh,rig.fig.parts[i]?.ranges?.hair,rig.fig.tailLocks);
      rigs.set(rig,binding ? {mesh,binding,state:{}} : null);
    }
    const item=rigs.get(rig);
    if (!item) return;
    const {mesh,binding,state}=item, m=mesh.matrix.elements;
    if (step(state,e,time,Math.atan2(-m[9],m[10]))) pose(binding,state);
  };
}
