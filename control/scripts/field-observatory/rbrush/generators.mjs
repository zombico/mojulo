// From control: node scripts/field-observatory/rbrush/generators.mjs [prefix]
import {build} from 'esbuild-wasm';
import {writeFileSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {expandRBrush} from '../../../lib/graph/polygonizer/rbrush-generator.js';

const field={at:[0,0,0],radius:1.52,height:5.9,turns:.32,lift:1.55,shear:.48,seed:17,dust:145};
const spec={
  grid:false,
  taijiFields:[
    {...field,id:'spindle',at:[-5.3,0,0]},
    {...field,id:'shade'},
    {...field,id:'fork',at:[5.3,0,0],height:2.55,radius:.88,branches:[-1,1].map(x=>({
      axis:[x*.46,0,1],height:3.55,radius:1.08,chirality:x===1?'right':'left',
    }))},
  ],
  rbrush:[
    {id:'helix',form:'coil',field:'spindle',thickness:.145,tint:'#ed9560',variation:.35},
    {id:'shell',form:'lantern',field:'shade',ribs:10,thickness:.095,tint:'#f7cf80',variation:.32},
    {id:'sprout',form:'bloom',field:'fork',ribs:5,thickness:.071,tint:'#63d7c1',variation:.32,brush:{preset:'fluted-glass',pressure:.14}},
  ],
};
const recipe={kind:'workbench',title:'Forms in circulation',spec};
expandRBrush(spec);
const prefix=process.argv[2]||'RBrush-Generators';
const dir=fileURLToPath(new URL('.',import.meta.url));
const bundle=await build({entryPoints:[dir+'generator-view.js'],bundle:true,write:false,platform:'browser',minify:true,
  define:{__RECIPE__:JSON.stringify(recipe)},legalComments:'inline'});
const html=readFileSync(dir+'generator-view.html','utf8').replace('/*VIEW*/',()=>bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
writeFileSync(prefix+'.html',html);
writeFileSync(prefix+'.json',JSON.stringify(recipe,null,2));
