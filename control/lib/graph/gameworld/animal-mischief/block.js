// The playable street example. Coordinates in metres along and across the road,
// relative to the first intersection. Input is a direction and two edge presses.
export const den = [0, -9];
export const errands = [
  { at: [10,-9], label: 'Raid the pastry cart', verb: 'Snatch bun', done: 'Cinnamon bun secured!' },
  { at: [22,8], label: 'Ring the bicycle bell', verb: 'Ring bell', done: 'An excellent diversion.' },
  { at: [34,-9], label: 'Pinch a striped sock', verb: 'Take sock', done: 'One sock. No regrets.' },
];
export const shelters = [[5,-8],[14,8],[27,-8],[37,8]];
export const cover = [[8,-6,1.6,.7],[16,6,2,.8],[24,6,1.4,.8],[29,-6,2.1,.8],[36,-6,1.4,.8],[2,6,1.7,.8]];
const obstacles = [...cover, ...shelters.map(([x,y])=>[x,y,.48,.48]),
  [10,-9,1,.52],[22,8,1.16,.19],[34,-9,1.55,.1]];
const dist = (p,q) => Math.hypot(q[0]-p[0], q[1]-p[1]);
const toward = (p,q) => Math.atan2(q[1]-p[1], q[0]-p[0]);
const inside = ([x,y], [a,b,w,h], pad=0) => Math.abs(x-a)<w+pad && Math.abs(y-b)<h+pad;
const clip = (x,a,b) => Math.max(a,Math.min(b,x));
export function startRound() {
  return { at:[...den], facing:0, time:0, done:[], hidden:false, cool:0, alerts:0, heat:0,
    message:'', until:0, won:false, watchers:[[11,-4],[21,4],[33,-4]].map(([x,y],i) =>
      ({ at:[x,y], home:[x,y], facing:i===1?Math.PI/2:-Math.PI/2, investigate:0, phase:i*2 })) };
}
export function focus(s) {
  if(s.won) return {verb:'Play again'};
  if(s.hidden) return {verb:'Leave cover'};
  const id=errands.findIndex((e,i)=>!s.done.includes(i) && dist(s.at,e.at)<2.25);
  if(id>=0) return {...errands[id],id};
  if(shelters.some(p=>dist(p,s.at)<1.65)) return {verb:'Hide in bin',hide:true};
  if(s.done.length===errands.length && dist(s.at,den)<2.2) return {verb:'Go home',home:true};
  return null;
}
export function sightDistance(w,angle) {
  const dx=Math.cos(angle),dy=Math.sin(angle);
  for(let r=.2;r<8;r+=.2) if(cover.some(b=>inside([w.at[0]+r*dx,w.at[1]+r*dy],b))) return r;
  return 8;
}
export function updateRound(s,dt,input={}) {
  if(s.won) return;
  s.time+=dt; s.cool=Math.max(0,s.cool-dt);
  const say=text=>{s.message=text;s.until=s.time+2};
  const f=focus(s);
  let noise=input.call && !s.hidden && !s.cool;
  if(input.use && f) {
    if(f.home) {s.won=true;return}
    if(s.hidden || f.hide) s.hidden=!s.hidden;
    else {s.done.push(f.id);say(f.done);if(f.id===1) noise=true}
  }
  if(noise) {
    s.cool=2.5;
    for(const w of s.watchers) if(dist(w.at,s.at)<14) {
      w.investigate=s.time+4;w.target=[...s.at];
    }
  }
  const dx=input.x||0,dy=input.y||0, speed=(input.sprint?7.8:4.5)/Math.max(1,Math.hypot(dx,dy));
  s.moving=!s.hidden && !!(dx||dy);
  if(s.moving){
    s.facing=Math.atan2(dy,dx);
    for(const k of [0,1]){
      const p=[...s.at];
      p[k]=clip(p[k]+[dx,dy][k]*speed*dt,k?-9.6:-4,k?9.6:40);
      if(!obstacles.some(b=>inside(p,b,.38))) s.at=p;
    }
  }
  let seen=false;
  for(const w of s.watchers){
    const distracted=w.investigate>s.time, phase=s.time*.88+w.phase;
    const target=distracted?w.target:[w.home[0]+3*Math.sin(phase),w.home[1]];
    const a=toward(w.at,target), d=dist(w.at,target);
    w.facing=distracted?a:(w.home[1]<0?-1:1)*Math.PI/2+1.38*Math.cos(phase);
    if(d>.15){
      const step=Math.min(d,dt*(distracted?2.6:1.65));
      const p=[w.at[0]+Math.cos(a)*step,w.at[1]+Math.sin(a)*step];
      if(!cover.some(b=>inside(p,b,.24))) w.at=p;
    }
    const ray=toward(w.at,s.at), distance=dist(w.at,s.at);
    w.sees=!s.hidden && (distance<1.25 || Math.cos(ray-w.facing)>Math.cos(.54)) && distance<sightDistance(w,ray);
    seen ||= w.sees;
  }
  s.heat=clip(s.heat+dt*(seen?(input.sprint ? .94 : .62):-.65),0,1);
  if(s.heat>=1) {
    s.alerts++; s.heat=0;s.at=[...den];s.facing=0;
    if(s.alerts===3) {s.done=[];s.alerts=0;say('Third strike! Your haul went back.')}
    else say('Spotted! Back at the den.');
  }
}
