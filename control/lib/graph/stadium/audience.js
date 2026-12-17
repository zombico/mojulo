// Stateless layout from the bowl's tagged treads. No seats in the aisles.
export function spectators(treads, occupancy, seed) {
  const random = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296;
  const mix = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
  const seats = [];
  for (const [a,b,c,d] of treads) {
    const rows = Math.max(1,Math.round(Math.hypot(d[0]-a[0],d[1]-a[1])/.82));
    for (let row=0;row<rows;row++) {
      const t=(row+.5)/rows;
      const u=mix(a,d,t), v=mix(b,c,t);
      const n=Math.round(Math.hypot(v[0]-u[0],v[1]-u[1])/.71);
      for (let j=0;j<n;j++) {
        const at=mix(u,v,(j+.5)/n);
        const occupied=random()<occupancy, phase=random(), kit=random();
        if (occupied) seats.push({at,phase,kit});
      }
    }
  }
  return seats;
}

// One independent envelope per event. Advance on the simulation clock, including
// during post-result shots. Clients can consume the same energy for sound or LEDs.
export function audienceResponse() {
  let source, cursor=0, last=0, energy=0, side=0;
  return (calls,seconds) => {
    if (calls!==source || seconds<last || cursor>calls.length) {
      source=calls; cursor=0; energy=0; side=0;
    }
    energy*=Math.exp(-(seconds-last)*.75);
    last=seconds;
    while(cursor<calls.length) {
      const c=calls[cursor++];
      const strength=({attack:.48,destroy:.88,promote:.85,check:.65,end:1,goal:1,finish:1,over:1,point:.78,mark:c.foul ? .16 : .92,
        save:.72,takeoff:.55,hit:.18,hop:.22,kick:c.goalward ? .58 : .08})[c.kind] || 0;
      if(strength>energy) {
        energy=strength;
        const team=c.side ?? c.winner;
        side=team==='a'?-1:team==='b'?1:0;
      }
    }
    return {energy,side};
  };
}

// The game supplies the supporter colours and cadence. Keep the stadium's
// drawing style and local colours independent of who is currently playing.
export function audienceStyle(S,type,cfg={}) {
  const {seat,accent,wall,boards,glow}=S.colours;
  const holo=type==='holo';
  const picks=holo ? cfg.duelists?.map(d=>d.colour) : cfg.broadcast?.colors?.map(c=>c.base);
  const teams=picks?.length ? picks : holo ? ['#36d6ff','#ff4f7a'] : [seat,accent];
  const look=cfg.look==='anime'||cfg.look==='voxel'||cfg.look==='shaded' ? cfg.look : S.look;
  const motion=holo?'pulse':type==='court'?'clap':type==='pitch'||type==='innings'?'chant':'wave';
  const pace=({realistic:1,action:1.22,platformer:1.38,pinball:1.6})[cfg.register]??1;
  const local=holo ? ['#13162f','#242543','#393361',boards] :
    S.livery==='stone' ? ['#e6c387','#fff3d7','#9c3932','#594335'] :
    [seat,accent,wall,boards,look==='anime'?'#ffe0a6':'#eceefa'];
  const share=({pulse:.22,clap:.28,wave:.55,chant:.79})[motion];
  return {look,motion,pace,teams,local,share,glow:glow??accent,
    palette:[...teams,...local.slice(0,Math.max(1,Math.round(teams.length*(1-share)/share)))]};
}

export function supporter(style,{at,kit,phase}) {
  const {teams,local,share}=style;
  const section=teams.length===2 ? Number(at[0]>=0) :
    Math.floor((Math.atan2(at[1],at[0])+Math.PI)*teams.length/(2*Math.PI))%teams.length;
  const team=teams[section];
  const shirt=kit<share ? team : local[Math.floor(phase*local.length)%local.length];
  return {team,shirt};
}
