// Y/Z contact in the side-map lane. Use the first entering face along the
// luminous blade. Outgoing faces and blades entirely inside a solid don't hit.
export function bladeContact(a,b,solids) {
  const dy=b.y-a.y, dz=b.z-a.z;
  let best=null, matter;
  function face(t,ny,nz,lo,hi) {
    if (!(t>=0 && t<=1) || (best && t>=best.t)) return;
    const y=a.y+t*dy, z=a.z+t*dz, along=ny ? z : y;
    if (along>=lo && along<=hi) best={y,z,ny,nz,t,matter};
  }
  for (const [l,r,base,top,id] of solids) {
    matter=id;
    if (dy>0) face((l-a.y)/dy,-1,0,base,top);
    if (dy<0) face((r-a.y)/dy,1,0,base,top);
    if (dz<0) face((top-a.z)/dz,0,1,l,r);
    if (dz>0) face((base-a.z)/dz,0,-1,l,r);
  }
  return best;
}

// Hot heads and cooling tails. Sample ballistics directly from world time so
// hitstop freezes the spray too. All emitters share the combat streak buffer.
export function sparkFan(streak,x,y,z,angle,age,seed,style) {
  const wire=style==='wire', scrape=style==='scrape', hit=style==='hit';
  const life=wire ? .32 : scrape ? .29 : hit ? .24 : .36;
  if (age<0 || age>=life) return;
  const t=age/life, scale=wire ? .68 : scrape ? 1 : hit ? 1.12 : .76;
  const tint=wire ? 0x28caff : scrape ? 0xffc145 : 0xff6124;
  const flash=Math.max(0,1-age/.08)*scale;
  if (flash) {
    for(const sign of [-1,1]) {
      streak(x,y,z,sign*.48*flash,sign*.055*flash,.046*flash,tint);
      streak(x,y,z,-sign*.04*flash,sign*.24*flash,.035*flash,0xffffff);
    }
  }
  let state=(seed|0)^0x31f84;
  function rnd() { state=(Math.imul(1664525,state)+1013904223)>>>0; return state/4294967296; }
  const n=scrape ? 17 : hit ? 12 : 7;
  for (let j=0;j<n;j++) {
    const a=angle+(rnd()-.5)*(hit ? 3.55 : 2.7);
    const v=(2.65+5.3*rnd())*scale, vy=v*Math.cos(a), vz=v*Math.sin(a);
    const fade=Math.max(0,1-t/(.52+.48*rnd()));
    const length=.018+.041*rnd();
    if (!fade) continue;
    const len=length*Math.sqrt(fade);
    const h=y+vy*age, k=z+vz*age-7*age*age;
    streak(x,h,k,-vy*len,-(vz-14*age)*len,.025*Math.sqrt(fade),j%4 ? tint : 0xfff4a6);
  }
}

export function mountSparks(world,streak,contact,fan,physics) {
  const solids=[], arcs=[];
  for (const zone of world.camera.rule.zones || []) {
    if (!zone.deck) continue;
    for (const [a,b,c,d,id] of [...zone.deck.spans,...(zone.deck.walls || [])])
      solids.push([a,b,c,d,id ?? zone.deck.matter ?? 'steel']);
  }
  let last=-Infinity, prev;
  function burst(x,y,z,ny,nz,closing,slip,id='steel',source='boot') {
    if (!physics) return;
    const response=physics.solve(physics.table[id],{closing,slip});
    if (response) {
      const hit={x,y,z,ny,nz,born:world.time,response,source,move:world.byId[world.pilotId]?.mvMove};
      arcs.push(hit);
      physics.accept?.(hit);
    }
  }
  function blade(e,a,b) {
    if (e.id!==world.pilotId || e.downed) return;
    const dt=world.time-prev?.time;
    const measured=prev?.pilot===e && dt>0 && dt<.09;
    // Keep the unclipped tip. A held pose during hitstop contributes no velocity.
    const vy=measured ? (b.y-prev.y)/dt : (b.y-a.y)*6;
    const vz=measured ? (b.z-prev.z)/dt : (b.z-a.z)*6;
    if(dt<0) { last=-Infinity; arcs.length=0; }
    if(dt!==0) prev={time:world.time,y:b.y,z:b.z,pilot:e};
    const h=contact(a,b,solids);
    if (!h) return;
    // Only shorten the temporary render endpoint. Never move a rig anchor.
    b.lerp(a,1-h.t);
    if (world.time-last<.085) return;
    last=world.time;
    if (!physics) arcs.push({...h,born:last});
    else burst(1.98,h.y,h.z,h.ny,h.nz,-vy*h.ny-vz*h.nz,vy*h.nz-vz*h.ny,h.matter,'blade');
  }
  function draw(terminals) {
    const now=world.time;
    for(let i=arcs.length-1;i>=0;i--) {
      const h=arcs[i], age=now-h.born;
      if (age<0 || age>=(h.response?.life ?? .3)) { arcs.splice(i,1); continue; }
      if (h.response) {
        const {ny,nz}=h;
        physics.sample(h.response,age,h.born*1000,(u,v,du,dv,w,c)=>{
          // Gravity in the tangent and normal directions of this face.
          streak(h.x,h.y+u*nz+v*ny,h.z-u*ny+v*nz-7*age*age*ny*ny,
            du*nz+dv*ny,-du*ny+dv*nz,w,c);
        },14*nz);
      } else fan(streak,1.98,h.y,h.z,Math.atan2(h.nz,h.ny),age,h.born*1000,'scrape');
    }
    const pilot=world.byId[world.pilotId];
    if (!pilot) return;
    const [,py,pz]=pilot.transform.pos;
    for (const [x,y,z] of terminals) {
      if (Math.abs(y-py)>15 || Math.abs(z-pz)>10) continue;
      const clock=now+Math.abs(y*1.37+z*.53), cycle=Math.floor(clock/3.7);
      const age=clock-cycle*3.7;
      fan(streak,x,y,z,-1.27,age,cycle+y*103,'wire');
      if (cycle%2) fan(streak,x,y,z,-1.82,age-.16,cycle+y*57,'wire');
    }
  }
  return {blade,draw,burst};
}
