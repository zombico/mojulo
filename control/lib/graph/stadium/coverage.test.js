import {it,expect} from 'vitest';
import {meetArenaData} from '../contest/meet-arena.js';
import {teamArenaData} from '../contest/team-arena.js';
import {teamContext,newTeam,stepTeam} from '../contest/team-sim.js';
import {matchArenaData} from '../contest/match-arena.js';
import {matchContext,newMatch,stepMatch} from '../contest/match-sim.js';
import {projectPoint} from '../shoot/frame.js';
import {recordJump,raceEdit,raceFrame,raceShot,screenAt} from './race-director.js';
import {ballShot} from './ball-director.js';

const options={register:'realistic',seed:3,players:0};
const styles=['realistic','anime','arcade'];
it('finds the winning attempt and holds the jumper before the referee resets the lane',()=>{
  const tape=recordJump(meetArenaData({...options,event:'longJump'}));
  const best=tape.frames.at(-1).placings[0];
  expect(tape.mark.value).toBe(best.value);
  expect(tape.winner).toBe(best.who);
  expect(tape.calls.filter(c=>c.kind==='mark')).toHaveLength(12);
  for(const style of styles){
    const edit=raceEdit(tape,style,true);
    const end=raceFrame(tape,edit,edit.tl.length);
    expect(end.frame.f).toBe(tape.mark.f-1);
    expect(end.frame.r.find(r=>r.id===best.who).hop).toBeTruthy();
    expect(raceShot(tape,edit,end,1.6).name).toBe('Flight path');
    const full=raceEdit(tape,style);
    expect(raceFrame(tape,full,screenAt(full,tape.finish)).frame.f).toBe(end.frame.f);
    expect(raceFrame(tape,full,full.tl.length).frame.over).toBe(true);
  }
});

const cases=[
 ['football',teamArenaData({...options,sport:'soccer',periods:1,seconds:60}),teamContext,newTeam,stepTeam],
 ['tennis',matchArenaData({...options,sport:'tennis',sets:1}),matchContext,newMatch,stepMatch]
];
for(const [game,cfg,context,create,step] of cases){
  it(game+' keeps live balls in view across lenses and aspect ratios',()=>{
    const ctx=context(cfg),state=create(ctx),shots=new Map(),names=new Set();
    let edge=0;
    for(let i=0;i<3600&&!state.over;i++){
      step(state,[],ctx);
      if(i%4||state.dead)continue;
      const [x,y,z]=state.sim.bodies[0].position;
      for(const style of styles)for(const aspect of [.6,2.2]){
        const key=style+aspect;
        const q=ballShot(state,cfg,aspect,style,shots.get(key),4/60);
        shots.set(key,q);names.add(q.name);
        const {u,v}=projectPoint(q,[x,y+(cfg.court.originY??cfg.court.netY),z],{aspect});
        edge=Math.max(edge,Math.abs(u-.5),Math.abs(v-.5));
      }
    }
    expect(edge).toBeGreaterThan(0);
    expect(edge).toBeLessThan(.5);
    expect([...names].sort()).toEqual(game==='football'?['Goal area','Open play','Possession']:['Baseline','Court rail']);
  });
}
