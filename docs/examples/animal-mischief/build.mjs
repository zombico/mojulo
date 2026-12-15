// From control: node ../docs/examples/animal-mischief/build.mjs output.html
import { registerMojuloLoader } from '../../../control/scripts/register-loader.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { mischiefHero, mischiefTown } from '../../../control/lib/graph/gameworld/animal-mischief/recipe.js';
await registerMojuloLoader();
const base = '../../../control/lib/graph/';
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
async function hero() {
  const { rollMascot } = await import(base+'egocube/mascot.js');
  const { mascotPlanFromSheet } = await import(base+'egocube/mascot-form.js');
  const { expandPlan } = await import(base+'polygonizer/station-loft-plan.js');
  const { WORLD_KINDS } = await import(base+'worlds/world-kinds.js');
  const { facesToGlb } = await import(base+'scene/scene-gltf.js');
  const sheet = mischiefHero();
  sheet.tune.detail = 'gen7';
  const { spec } = mascotPlanFromSheet(rollMascot({ ...sheet, seed:1 })).create;
  const { figures } = await WORLD_KINDS.layered.resolve({ ...spec, recipe:expandPlan(spec.plan) }, {});
  return facesToGlb({ faces:[], figures }, { skinned:true, clips:'_all' }).bytes;
}
async function town() {
  const { assembleGeotownScene } = await import(base+'geotown/scene.js');
  const scene = assembleGeotownScene({ cube:'valley-morning', seed:7, geotown:{ ...mischiefTown(), hills:{height:0} } });
  return { faces:scene.faces.map(f=>[f.corners,f.fill,f.group]) };
}
const args = process.argv.slice(2);
const night = args.includes('--night');
const bakery=args.includes('--bakery');
const yard=args.includes('--yard');
const gardens=args.includes('--gardens');
const vertical=args.includes('--vertical');
const corner = args.includes('--leap') || args.includes('--footwork') || vertical || args.includes('--crossings') || gardens || yard || bakery || night || args.includes('--corner');
const [out,model,layout] = args.filter(arg => arg !== '--leap' && arg !== '--footwork' && arg !== '--vertical' && arg !== '--crossings' && arg !== '--gardens' && arg !== '--yard' && arg !== '--bakery' && arg !== '--corner' && arg !== '--night');
if(!out) throw Error('Supply an output HTML path');
const bytes = model ? readFileSync(model) : await hero();
const { faces } = layout ? JSON.parse(readFileSync(layout)) : await town();
// One street, in the local frame of the first two blocks.
const street = faces.filter(([p])=>p.some(([x,y])=>x<150 && y>46 && y<160))
  .map(([p,c,g])=>[p.map(([x,y,z])=>[+(x-43).toFixed(3),+(y-105.5).toFixed(3),z]),c,g]);
// Reserve a contiguous foreground lot for the handcrafted corner. GeoTown
// fills the perimeter, leaving the view down the street open for the skyline.
const backdrop = corner ? street.filter(([p]) =>
  p.every(([x,y]) => x>52 || x< -28 || y>35 || y< -25) &&
  !p.some(([x,y]) => y>26 && x> -18 && x<30)) : street;
const uri = code => 'data:text/javascript;base64,'+Buffer.from(code).toString('base64');
const vendor = path => read('../../../control/public/vendor/three/'+path);
const imports = { core:uri(vendor('three.core.min.js')), three:uri(vendor('three.module.min.js').replaceAll('./three.core.min.js','core')),
  buffer:uri(vendor('addons/utils/BufferGeometryUtils.js')), skeleton:uri(vendor('addons/utils/SkeletonUtils.js')),
  loader:uri(vendor('addons/loaders/GLTFLoader.js').replaceAll('../utils/BufferGeometryUtils.js','buffer').replaceAll('../utils/SkeletonUtils.js','skeleton')),
  ...(corner ? {
    reactions:uri(read(base+'rupa/reactions.js')),
    backyard:uri(read('backyard.mjs').replace('../../../control/lib/graph/rupa/reactions.js','reactions')),
    groom:uri(read('groom.mjs')),
    fur:uri(read('fur.mjs')),
    brush:uri(read('brush.mjs')),
    pace:uri(read('pace.mjs')),
    residential:uri(read('lots.mjs')),
    neighbours:uri(read('neighbours.mjs').replace('./backyard.mjs','backyard').replace('./yards.mjs','yards')),
    gardenSet:uri(read('garden-set.mjs').replace('./backyard.mjs','backyard')),
    bakery:uri(read('bakery.mjs').replace('../../../control/lib/graph/gameworld/animal-mischief/chain.js','chain')),chain:uri(read(base+'gameworld/animal-mischief/chain.js')),pasticceria:uri(read('pasticceria.mjs')),meal:uri(read('meal.mjs')),dig:uri(read('dig.mjs')),scent:uri(read('scent.mjs').replaceAll("'./pack.mjs'","'pack'").replaceAll("'./yards.mjs'","'yards'")),look:uri(read(base+'gameworld/animal-mischief/look.js')),pack:uri(read('pack.mjs')),bin:uri(read('bin.mjs')),vertical:uri(read('vertical.mjs')),crossings:uri(read('crossings.mjs').replace("'./climb.mjs'","'climb'")),climb:uri(read('climb.mjs')),evening:uri(read('evening.mjs')),yards:uri(read('yards.mjs'))} : {}),
  block:uri(read(base+'gameworld/animal-mischief/block.js')) };
const pack = data => gzipSync(data).toString('base64');
writeFileSync(out,read(corner ? 'corner.html' : 'street.html').replace('/*modules*/',JSON.stringify({imports}))
  .replace('/*leap*/false',String(args.includes('--leap')))
  .replace('/*footwork*/false',String(args.includes('--footwork')))
  .replace('/*vertical*/false',String(vertical))
  .replace('/*crossings*/false',String(args.includes('--crossings')))
  .replace('/*gardens*/false',String(gardens))
  .replace('/*yard*/false',String(yard))
  .replace('/*bakery*/false',String(bakery))
  .replace('/*clock*/false',String(night))
  .replace('/*model*/',pack(bytes)).replace('/*street*/',pack(JSON.stringify(backdrop)))
  .replace('/*license*/',vendor('LICENSE')));
