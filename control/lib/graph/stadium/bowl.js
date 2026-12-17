// The World renderer consumes full facade cards. Interactive venue editors
// can use the same geometry with lightweight facade descriptors instead.
import { buildFacadeCard } from '../architecture/facade-card.js';
import { bowlGeometry } from './bowl-geometry.js';
export { ringPoint } from './bowl-geometry.js';

export function bowlFaces(B, options) {
  return bowlGeometry(B, options, buildFacadeCard);
}
