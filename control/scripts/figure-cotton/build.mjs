import { heroRecord, expandLayeredManifest, validateHeroSpec } from '@/lib/mcp/tools/layered.js';
import { withFigureDefaults } from '@/lib/graph/polygonizer/figure-defaults.js';
import { compileLayered } from '@/lib/graph/polygonizer/station-loft.js';
import fs from 'node:fs';
import v8 from 'node:v8';
const cast = process.argv[2];
const spec = withFigureDefaults({
  cast,
  form: 'realistic',
  palette: { Top: '#f2f1eb', Bottom: '#34405a' },
  outfit: {
    type: 'outfit',
    style: 'casual',
    language: {
      head: false,
      top: { ...(process.argv.includes('--scoop') ? { neckline: 'scoop' } : {}), fit: 'fitted', sleeve: 'none', cloth: 'cotton' },
      bottom: { fit: 'fitted', leg: 'long' },
    },
  },
});
const errors = validateHeroSpec(spec);
if (errors.length) throw Error(errors.join(' / '));
const hero = heroRecord(spec),
  { recipe, dials } = expandLayeredManifest({ kind: 'layered', hero });
console.log('expanded', cast, recipe.palette, recipe.parts.top_body?.group);
const mesh = compileLayered(recipe, dials);
console.log(cast, mesh.faces.length);
if (process.argv.includes('--scoop')) {
  const { checkScoop } = await import('./check-scoop.mjs');
  checkScoop(mesh, recipe, hero.outfit.language);
} else {
  fs.writeFileSync(process.env.COTTON_DIR + '/' + cast + '.v8', v8.serialize({ hero, recipe, dials, mesh }));
}
