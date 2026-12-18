import { readFile } from 'node:fs/promises';
import { plan2D } from '../lib/graph/animation2d/studio.js';
import { book2D } from '../lib/graph/animation2d/book.js';
import { frameLayers } from '../lib/graph/animation2d/composite.js';

const [mode, file, event, frame, who, model, output] = process.argv.slice(2);
try {
  if (
    !['plan', 'book', 'frame', 'rig'].includes(mode) ||
    !file ||
    (['frame', 'rig'].includes(mode) && (!event || !/^\d+$/.test(frame)))
  )
    throw new Error(
      'Usage: node scripts/animation2d.mjs plan|book|frame|rig recipe.json [event frame [who model.json output.png]]',
    );
  const input = JSON.parse(await readFile(file, 'utf8'));
  if (mode === 'book') console.log(book2D(input));
  else {
    const plan = plan2D(input);
    if (mode === 'rig') {
      if (!who || !model || !output) throw Error('Expected actor, model.json and output.png');
      const track = frameLayers(plan, event, Number(frame)).rigs?.find((t) => t.who === who);
      if (!track) throw Error('No active rig for ' + who);
      const asset = JSON.parse(await readFile(model, 'utf8'));
      if (track.ref !== asset.ref || track.revision !== asset.revision) throw Error('Wrong rig or revision');
      const { rigPlayer } = await import('../lib/graph/animation2d/rig-player.js');
      const { rigPass } = await import('../lib/graph/animation2d/rig-pass.js');
      const { default: sharp } = await import('sharp');
      const mesh = rigPlayer(asset.recipe)(track);
      const { width, height, data } = rigPass(mesh, asset.palette ?? asset.recipe.palette, {
        ...asset.projection,
        register: track.register,
      });
      await sharp(data, { raw: { width, height, channels: 4 } })
        .png()
        .toFile(output);
    } else console.log(JSON.stringify(mode === 'frame' ? frameLayers(plan, event, Number(frame)) : plan, null, 2));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
