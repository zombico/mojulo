// Books and practice pages resolve the same named line. Keep full canonical
// actions for replay, but return only the public move names to book readers.
export function practiceLine(T, K, moves) {
  if (!Array.isArray(moves) || moves.length > 24) throw Error('Use up to 24 public move names.');
  let state = T.start(K);
  const line = [];
  for (const name of moves) {
    const legal = T.legal(K,state);
    if (T.outcome(K,state,legal)) throw Error('The example continues after the game ends.');
    const found = legal.filter(m => m.name === name);
    if (found.length !== 1) throw Error('Expected one legal move at step ' + (line.length+1) + '. Choose from ' + legal.map(m=>m.name).join(', '));
    const s = T.actor(state), m = found[0];
    line.push({ s, name, side: K.players[s].id, action: JSON.stringify(m), got: (m.cap || []).map(q=>state.pieces[q].kind) });
    state = T.apply(K,state,m);
  }
  return { state, line };
}
