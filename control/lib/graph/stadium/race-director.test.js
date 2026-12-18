import {it,expect} from 'vitest';
import {recordRace,raceEdit,raceFrame,raceShot,screenAt} from './race-director.js';
import {meetArenaData} from '../contest/meet-arena.js';
import {projectPoint} from '../shoot/frame.js';

const data=(event,players=0)=>meetArenaData({event,seed:3,players,register:'realistic'});
const styles=['realistic','anime','arcade'];
it('leaves interactive races and field events to the live simulation',()=>{
  for(const cfg of [data('sprint',1),data('longJump')])
    expect(()=>recordRace(cfg)).toThrow('timed exhibition');
});
for(const event of ['sprint','hurdles']){
  const tape=recordRace(data(event));
  it(event+' keeps the referee time through the hold, replay and result',()=>{
    const first=tape.frames.at(-1).placings[0];
    for(const style of styles)for(const highlight of [false,true]){
      const edit=raceEdit(tape,style,highlight);
      const at=screenAt(edit,tape.finish);
      const sample=raceFrame(tape,edit,at+.2);
      expect(sample.t).toBeCloseTo(tape.finish,6);
      expect(sample.clock).toBe(first.value);
      expect(tape.winner).toBe(first.who);
      expect(raceFrame(tape,edit,edit.tl.length).clock).toBe(first.value);
      const before=tape.finish-2;
      expect(raceFrame(tape,edit,screenAt(edit,before)).frame).toBe(tape.frames[Math.round(before*60)]);
    }
  });
  it(event+' fits the pack on portrait and wide screens',()=>{
    for(const style of styles)for(const highlight of [true,false]){
      const edit=raceEdit(tape,style,highlight);
      for(const aspect of [.55,2.8])for(let t=0;t<edit.tl.length;t+=.25){
        const sample=raceFrame(tape,edit,t),shot=raceShot(tape,edit,sample,aspect);
        for(const r of sample.frame.r){
          if(sample.frame.over&&r.id!==tape.winner)continue;
          for(const z of [0,1.9]){
            const {u,v}=projectPoint(shot,[tape.track.x0+r.x,tape.track.lanesY[r.lane],z],{aspect});
            expect(Math.max(Math.abs(u-.5),Math.abs(v-.5))).toBeLessThan(.48);
          }
        }
      }
    }
  });
  it(event+' keeps reduced motion on the side rail',()=>{
    const edit=raceEdit(tape,'anime',false,true);
    for(const t of [0,6,edit.tl.length]){
      const shot=raceShot(tape,edit,raceFrame(tape,edit,t),1.6);
      expect(shot.name).toBe('Side rail');
      expect(shot.roll).toBe(0);
    }
  });
}
