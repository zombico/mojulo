// A stateless view of a captured feed. Layout, typography and playback controls
// can change independently of the playhead. All times in seconds.
export function broadcastView(data, game, time) {
  if (game === "street") {
    const marks = [0,3,9,13,16];
    const stage = marks.reduce((a,t,i)=>time>=t?i:a,0);
    const index = Math.max(0,Math.min(data.street.samples.length-1, Math.floor((time-3)*20)));
    return {marks,stage,duration:22,age:time-marks[stage],winner:data.street.winner,sample:data.street.samples[index]};
  }
  const duel = game === 'board', {gun, places, moves} = data;
  const last = Math.max(...places.map(p => p.value));
  const finish = duel ? moves.length * 2 + 3 : gun + last;
  const marks = [0, duel ? 3 : gun, duel ? 3 + 2 * moves.findIndex(m => m.move.cap.length) : gun + 6, finish, finish + 3];
  const stage = marks.reduce((a,t,i) => time >= t ? i : a,0);
  const base = {marks,stage,duration:finish+9,age:time-marks[stage]};
  if (duel) {
    const q = Math.max(0,(time - 3)/2), index = Math.floor(q);
    const item = moves[Math.min(index,moves.length-1)];
    return {...base,item,progress:Math.max(0,Math.min(1,(q-index-0.28)*2.4)),
      pieces:stage >= 3 ? data.final : item.pieces, winner:data.end.winner};
  }
  const elapsed = Math.max(0,time-gun);
  const frame = Math.max(0,Math.min(data.frames.length-1,time*20-1));
  const i = Math.floor(frame);
  const distances = data.frames[i].map((x,k) => {
    const mark = places.find(p => p.lane === k+1).value;
    return elapsed >= mark ? 100 : (x + (frame-i)*((data.frames[i+1]?.[k] ?? x)-x))/100;
  });
  return {...base,elapsed,distances,clock:Math.min(elapsed,places[0].value).toFixed(3),
    gap:(places[1].value-places[0].value).toFixed(3), winner:places[0].lane-1};
}
