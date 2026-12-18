// Fit a programme of existing venue manifests into one permanent stadium.
// Keep each simulation and its camera in their local frame. A renderer adds
// offset to the event group AND camera, or subtracts it from the shared shell.
import { readStadium } from './stadium-words.js';
import { readVenue } from './venue.js';

export function stadiumProgramme(events, venue = 'olympic') {
  if (!Array.isArray(events) || !events.length) throw Error('A programme needs at least one event');
  readVenue(venue, msg => { throw Error(msg); });
  const ids = new Set();
  let w = 0, d = 0;
  const slots = events.map(({id, manifest}) => {
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) throw Error('Use a unique event id');
    ids.add(id);
    if (manifest?.kind !== 'stadium') throw Error(id + ' needs an event manifest with a venue');
    const {field} = readStadium(manifest);
    const at = manifest.camera?.worldFraming?.cameraPosition;
    if (!Array.isArray(at) || at.length < 2 || ![field.x, field.y, ...at].every(Number.isFinite)) throw Error(id + ' needs a finite field and camera');
    const x = field.x + field.w/2, y = field.y + field.d/2;
    w = Math.max(w, field.w, 2*(Math.abs(at[0]-x)+3));
    d = Math.max(d, field.d, 2*(Math.abs(at[1]-y)+3));
    return {id, field, offset:[-x || 0, -y || 0, 0]};
  });
  const {surface, ...spec} = typeof venue === 'string' ? {preset:venue} : venue;
  const stadium = readStadium({...spec,field:{w,d,x:-w/2,y:-d/2,surface:surface ?? 'grass'}});
  if (!stadium.bowl) throw Error('A shared stadium needs a seating bowl');
  return {stadium, slots};
}
