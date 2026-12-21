import { paint2D } from './index.js';
import { encodePng } from '../landscape/surface-textures.js';

export function bakePainting(recipe) {
  const { state, rgb, w, h } = paint2D(recipe);
  return { state, w, h, png: encodePng(Buffer.from(rgb.buffer), w, h) };
}
