// Run with node --import ./scripts/figure-cotton/register.mjs scripts/figure-cotton/wardrobe.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild-wasm';
import { heroRecord, expandLayeredManifest, validateHeroSpec } from '@/lib/mcp/tools/layered.js';
import { withFigureDefaults } from '@/lib/graph/polygonizer/figure-defaults.js';
import { compileLayered } from '@/lib/graph/polygonizer/station-loft.js';
import { checkScoop } from './check-scoop.mjs';
import { packFigure, swatches, verifyPack } from './wardrobe-pack.mjs';

const file = name => join(import.meta.dirname,name);
const read = name => readFileSync(file(name),'utf8');
const out = process.argv[2] || 'Cotton-Wardrobe.html';
if(!out.endsWith('.html')) throw Error('Expected an HTML output file');
async function figure(cast) {
  const spec=withFigureDefaults({
    cast, form:'realistic', palette:{Top:'#f2f1eb',Bottom:'#34405a'},
    outfit:{type:'outfit',style:'casual',language:{
      head:false, top:{neckline:'scoop',fit:'fitted',sleeve:'none',cloth:'cotton'},
      bottom:{fit:'fitted',leg:'long'},
    }},
  });
  const errors=validateHeroSpec(spec);
  if(errors.length) throw Error(errors.join(' / '));
  const hero=heroRecord(spec);
  const {recipe,dials}=expandLayeredManifest({kind:'layered',hero});
  const mesh=compileLayered(recipe,dials);
  checkScoop(mesh,recipe,hero.outfit.language);
  const packed=packFigure(mesh,recipe);
  await verifyPack(mesh,recipe,packed);
  return packed;
}
const data={swatches:swatches(),figures:[]};
for(const cast of ["female","male"]) data.figures.push(await figure(cast));
const bundle=await build({entryPoints:[file('wardrobe-view.js')],bundle:true,format:'esm',minify:true,write:false});
const js=bundle.outputFiles[0].text.replaceAll('</script','<\\/script');
const page=read('wardrobe.html')+'<!--'+read('../../public/vendor/three/LICENSE')+'-->'+
  '<script type="application/json" id="data">'+JSON.stringify(data)+'</script><script type="module">'+js+'</script></html>';
writeFileSync(out,page,{flag:'wx'});
console.log('HTML bytes',Buffer.byteLength(page));
for(const f of data.figures) console.log('Tank plus all finishes',Buffer.byteLength(JSON.stringify({tank:f.tank,swatches:data.swatches})));
