// Shared coverage fixture for the capillary and materials studies.
import sharp from 'sharp';
import { loadFace } from '../lib/graph/image-outcomes/fonts/font-shelf.js';
import { tideBook } from '../lib/graph/publication/tide-book.js';

export const w = 400, h = 224;
const face = loadFace('im-fell');
function lettering(text, x, y, size) {
  return `<path fill="black" stroke="none" d="${face.getPath(text,x,y,size).toPathData(3)}"/>`;
}
const dial = tideBook.chapters[0].blocks[1].figure
  .replace('<svg ', '<svg x="133" y="6" width="320" height="164" ')
  .replace(/<text x="(\d+)" y="(\d+)">(.)<\/text>/g, (_, x, y, c) => lettering(c, +x - 8, +y, 21))
  .replace(/#fff\w{3}/g, 'white').replace(/#[a-f0-9]{6}/gi, 'black');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
<rect width="100%" height="100%" fill="white"/>${dial}
${lettering('Bell', 17, 126, 89)}
<path d="M21 178H379" stroke="black" stroke-width="2"/>
${lettering('Leave room for the return passage.', 22, 207, 20)}</svg>`;
export const grey = await sharp(Buffer.from(svg)).greyscale().raw().toBuffer();
