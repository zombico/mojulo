import {fitSeatTension} from '../../lib/graph/polygonizer/seat-tension.js';
import {fitGarments} from '../../lib/graph/outfit/fit-garments.js';
import {fitOutfit} from '../../lib/graph/outfit/fit.js';
import { athleticTop } from './athletic-top.js';
import { sportsWaist } from './leg-fit.js';
import { joinTrouserSeat } from '../../lib/graph/outfit/trouser-seat.js';
import { fitTrousers } from '../../lib/graph/outfit/trouser-fit.js';
// Run with node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/wardrobe.mjs
import { fitNeckline } from '@/lib/graph/polygonizer/neckline-fit.js';
import { fittedSleeves } from './check-sleeves.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild-wasm';
import { heroRecord, expandLayeredManifest, validateHeroSpec } from '@/lib/mcp/tools/layered.js';
import { withFigureDefaults } from '@/lib/graph/polygonizer/figure-defaults.js';
import {fitDressShoes} from '../../lib/graph/footwear/dress-last.js';
import { compileLayered } from '@/lib/graph/polygonizer/station-loft.js';
import { rack, rackSpec } from './rack-fixtures.mjs';
import { checkScoop } from './check-scoop.mjs';
import { packFigure, swatches, verifyPack } from './wardrobe-pack.mjs';

const file = name => join(import.meta.dirname,name);
const read = name => readFileSync(file(name),'utf8');
const out = process.argv[2] || 'Cotton-Wardrobe.html';
if(!out.endsWith('.html')) throw Error('Expected an HTML output file');
const tops=process.argv.includes('--tops');
const yoke=process.argv.includes('--yoke');
const activewear=yoke || process.argv.includes('--activewear');
const legs=activewear || process.argv.includes('--legs');
const seat=legs || process.argv.includes('--seat');
const trousers=seat || process.argv.includes('--trousers');
const seams=trousers || process.argv.includes('--seams');
const trim=seams || process.argv.includes('--trim');
const tension=process.argv.includes('--tension');
const collars=process.argv.includes('--collars');
const compare=trim || tension || collars || process.argv.includes('--compare');
const tailored=tops || compare || process.argv.includes('--rack');
const bases=new Map();
async function figure(cast) {
  if(tops) {
    const key=cast==='crop'?'tee':'tank';
    if(!bases.has(key)) {
      const top={fit:'fitted',cloth:'cotton',...(key==='tee'?{sleeve:'short'}:{sleeve:'none',neckline:'scoop'})};
      const spec=withFigureDefaults({cast:'female',form:'realistic',outfit:{type:'outfit',style:'casual',
        language:{head:false,top,bottom:{fit:'fitted',leg:'long',family:'knit'},feet:'shoes'}}});
      const errors=validateHeroSpec(spec);
      if(errors.length) throw Error(errors.join(' / '));
      const {recipe:baseRecipe,dials}=expandLayeredManifest({kind:'layered',hero:heroRecord(spec)});
      const recipe=fitDressShoes(baseRecipe);
      const mesh=compileLayered(recipe,dials);
      bases.set(key,{recipe,mesh:key==='tee'?fitNeckline(fittedSleeves(mesh,recipe),recipe,'casual'):mesh});
    }
    const {mesh,recipe}=bases.get(key);
    const dressed=fitSeatTension(sportsWaist(joinTrouserSeat(athleticTop(mesh,recipe,cast),recipe),recipe),recipe,{family:'knit'});
    const packed=packFigure(dressed,recipe,'casual');
    await verifyPack(dressed,recipe,packed);
    return {...packed,name:cast};
  }
  const spec=activewear ? withFigureDefaults({cast:'female',form:'realistic',outfit:{type:'outfit',style:'casual',language:{
    head:false,top:{fit:'fitted',sleeve:'short',cloth:'cotton',hem:'waist'},
    bottom:{fit:'fitted',leg:'long',family:'knit'},feet:'shoes'}}}) : tailored ? rackSpec(cast) : withFigureDefaults({
    cast, form:'realistic', palette:{Top:'#f2f1eb',Bottom:'#34405a'},
    outfit:{type:'outfit',style:'casual',language:{
      head:false, top:{neckline:'scoop',fit:'fitted',sleeve:'none',cloth:'cotton'},
      bottom:{fit:'fitted',leg:'long'},
    }},
  });
  const errors=validateHeroSpec(spec);
  if(errors.length) throw Error(errors.join(' / '));
  const hero=heroRecord(spec);
  const {recipe:baseRecipe,dials}=expandLayeredManifest({kind:'layered',hero});
  const recipe=fitDressShoes(baseRecipe);
  const source=compileLayered(recipe,dials);
  if(tailored && !compare) {
    const {mesh}=fitGarments(source,recipe,fitOutfit(spec.outfit));
    const packed=packFigure(mesh,recipe,spec.outfit.style);
    await verifyPack(mesh,recipe,packed);
    return {...packed,name:cast};
  }
  const fitted=tailored ? fittedSleeves(source,recipe) : source;
  const cut=tailored && (collars || tension || trim) ? fitNeckline(fitted,recipe,spec.outfit.style) : fitted;
  const joined=seat ? joinTrouserSeat(cut,recipe) : cut;
  if(seat && !joined.seatJoin) throw Error("Missing trouser seat join");
  const dressed=activewear ? sportsWaist(joined,recipe) : trousers ? fitTrousers(joined,recipe,{tuck:trousers}) : cut;
  const mesh=fitSeatTension(dressed,recipe,activewear?{family:'knit'}:spec.outfit.language?.bottom);
  if(!tailored) checkScoop(mesh,recipe,hero.outfit.language);
  const packed=packFigure(mesh,recipe,trim || tension ? spec.outfit.style : null,seat);
  await verifyPack(mesh,recipe,packed);
  if(legs) packed.before=true;
  else if(seat) {
    const baseline=fitTrousers(cut,recipe,{tuck:true});
    const old=packFigure(baseline,recipe,spec.outfit.style,true);
    await verifyPack(baseline,recipe,old);
    packed.before=Object.fromEntries(Object.entries(old.layers).filter(([k,v])=>v!==packed.layers[k]));
    packed.beforeSeams=old.seams;
  } else if(tension || trim) packed.before=true;
  else if(compare) packed.before=packFigure(collars ? fitted : source,recipe).layers;
  return {...packed,name:cast};
}
const data={swatches:swatches(),figures:[],tailored,collars,tension,trim,seams,trousers,seat,legs,activewear:activewear||tops,yoke,tops};
for(const cast of tops ? ['bra','tank','crop'] : trim ? ["shirt"] : tailored ? Object.keys(rack) : ["female","male"]) data.figures.push(await figure(cast));
if(tops) for(const f of data.figures.slice(1)) for(const k of Object.keys(f.layers))
  if(f.layers[k]===data.figures[0].layers[k]) delete f.layers[k];
const bundle=await build({entryPoints:[file('wardrobe-view.js')],bundle:true,format:'esm',minify:true,write:false});
const js=bundle.outputFiles[0].text.replaceAll('</script','<\\/script');
const page=read('wardrobe.html')+'<!--'+read('../../public/vendor/three/LICENSE')+'-->'+
  '<script type="application/json" id="data">'+JSON.stringify(data)+'</script><script type="module">'+js+'</script></html>';
writeFileSync(out,page,{flag:'wx'});
console.log('HTML bytes',Buffer.byteLength(page));
for(const f of data.figures) for(const [key,value] of Object.entries(f.layers))
  console.log(f.name,key,Buffer.byteLength(value));
