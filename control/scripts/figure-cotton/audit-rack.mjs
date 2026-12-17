import {heroTape} from '../../lib/graph/polygonizer/hero-sizing.js';
import {hipEase} from './hip-tape.js';
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {heroRecord,expandLayeredManifest,validateHeroSpec} from '../../lib/mcp/tools/layered.js';
import {withFigureDefaults} from '../../lib/graph/polygonizer/figure-defaults.js';
import {fitDressShoes} from '../../lib/graph/footwear/dress-last.js';
import {compileLayered} from '../../lib/graph/polygonizer/station-loft.js';
import {fitOutfit} from '../../lib/graph/outfit/fit.js';
import {fitGarments} from './fit-garments.mjs';
import {auditMesh} from './audit-mesh.mjs';
import {packFigure,verifyPack} from './wardrobe-pack.mjs';
import {SEEDED_OUTFITS} from '../../lib/graph/outfit/styles.js';
import {report} from './audit-report.mjs';

const [dir,...args]=process.argv.slice(2);
if(!dir) throw Error('Supply a new output directory and optional case IDs');
const cases=args.length?args:['male-heavyset-casual-slim','male-heavyset-casual','male-heavyset-casual-relaxed',
  'male-jacked-suit','female-skinny-tracksuit','female-athletic-yoga'];
// One representative body per layered card, including the two zip and suit controls.
function layeredCases() {
  const bodies={suit:'male-jacked',tracksuit:'female-skinny',skirtsuit:'female-heavyset',business:'male-heavyset',
    biker:'female-athletic',runner:'female-athletic',studio:'female-athletic',trousersuit:'female-athletic',
    corporate:'female-athletic',noble:'female-athletic'};
  return Object.keys(SEEDED_OUTFITS).filter(style=>fitOutfit(style).language.outer)
    .map(style=>(bodies[style]??'male-athletic')+'-'+style);
}
const ids=cases.flatMap(s=>s==='--layered'?layeredCases():s==='--all'?Object.keys(SEEDED_OUTFITS).flatMap(style=>
  ['male','female'].flatMap(body=>['athletic','skinny','heavyset','jacked'].map(shape=>[body,shape,style].join('-')))):s);
mkdirSync(dir);
const rows=[];
for(const id of new Set(ids)) {
  try {
    if(!/^(male|female)-(athletic|skinny|heavyset|jacked)-\w+(-(slim|regular|relaxed))?$/.test(id)) throw Error('Invalid case ID');
    const [cast,physique,style,fit='regular']=id.split('-');
    const profile=fitOutfit({type:'outfit',style,language:{head:false}},fit);
    const spec=withFigureDefaults({cast,physique,form:'realistic',outfit:profile.outfit});
    const errors=validateHeroSpec(spec);
    if(errors.length) throw Error(errors.join(' / '));
    const {recipe:baseRecipe,dials}=expandLayeredManifest({kind:'layered',hero:heroRecord(spec)});
    const recipe=fitDressShoes(baseRecipe);
    const source=compileLayered(recipe,dials);
    const {mesh,applied,review}=fitGarments(source,recipe,profile);
    // The fixed outfit removes covered skin, so read the body on the source.
    const hipCm=mesh.seatJoin?hipEase(mesh,recipe.rig,heroTape(source,recipe.rig)):null;
    const {strip,...stats}=await auditMesh(mesh,recipe);
    const packed=packFigure(mesh,recipe);
    await verifyPack(mesh,recipe,packed);
    writeFileSync(join(dir,id+'.png'),strip);
    rows.push({id,applied,review,hipCm,layerFit:mesh.layerFit,upperCm:mesh.upperEase,fabricEase:mesh.fabricEase,...stats,bytes:Buffer.byteLength(JSON.stringify(packed))});
  } catch(e) {
    rows.push({id,error:e.message});
    process.exitCode=1;
  }
  console.log(id,rows.at(-1).error??'checked');
  writeFileSync(join(dir,'progress.json'),JSON.stringify(rows));
}
report(dir,rows,id=>readFileSync(join(dir,id+'.png')));
