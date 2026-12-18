import { audienceStyle } from './audience.js';
import { broadcastData } from '../broadcast/broadcast-package.js';

// Resolve the World page's raw channel through the same colour separation
// as its broadcast. A standalone building retains its original seat mosaic.
export function manifestAudience(S, m) {
  const channel = ['meet', 'court', 'pitch', 'innings', 'turns', 'holo'].find(key => m[key]);
  const game = m[channel];
  let audience = null;
  if (channel === 'holo') audience = audienceStyle(S, channel, game);
  else if (channel) {
    const kind = channel === 'meet' ? 'lanes' : channel === 'turns' ? 'seats' : 'sides';
    const count = Math.max(1,Math.min(8,Number(game.lanes ?? game.seats ?? 2)||2));
    const broadcast = broadcastData(game.broadcast, { kind, count, register: game.register, where: channel });
    audience = audienceStyle(S, channel, { ...game, broadcast });
  }
  return audience;
}
