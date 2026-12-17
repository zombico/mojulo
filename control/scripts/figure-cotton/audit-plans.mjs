import {upperRoute} from '../../lib/graph/outfit/upper-ease.js';
import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {SEEDED_OUTFITS} from '../../lib/graph/outfit/styles.js';
import {OUTFIT_LAWS_VERSION} from '../../lib/graph/outfit/principles.js';
import {fitOutfit} from '../../lib/graph/outfit/fit.js';
import {humanoidPlan} from '../../lib/graph/polygonizer/humanoid-plan.js';
import {lowerOutfit,resolveOutfitNames} from '../../lib/graph/polygonizer/figure-outfit.js';

const fits=['slim','regular','relaxed'];
const results=[];
function check(source,name,body,make) {
  try {
    const variants=fits.map(make);
    const changed=new Set(variants.map(v=>JSON.stringify(v.geometry))).size>1;
    results.push({source,name,body,status:changed?'responsive':'review',variants});
  } catch(e) {
    results.push({source,name,body,status:'error',reason:e.message});
  }
}
for(const name of Object.keys(SEEDED_OUTFITS)) for(const body of ['male','female']) {
  check('hero',name,body,fit=>{
    const {outfit,value,layers,language}=fitOutfit({type:'outfit',style:name,laws:OUTFIT_LAWS_VERSION},fit);
    const plan=humanoidPlan({preset:body,outfit});
    const geometry=(plan.garments??[]).map(({id,ease,flare,hang,girth,swell})=>({id,ease,flare,hang,girth,swell}));
    return {fit,value,layers,upper:upperRoute(language),geometry};
  });
}
const dir=join(import.meta.dirname,'../../book/chapters/wardrobe');
const book=new Map();
for(const name of readdirSync(dir).sort()) for(const kind of ['garment','outfit']) {
  try {
    const spec=JSON.parse(readFileSync(join(dir,name,kind+'.json'),'utf8'));
    book.set(name,{kind,spec});
  } catch(e) { if(e.code!=='ENOENT' && e.code!=='ENOTDIR') throw e; }
}
for(const [name,{kind,spec}] of book) check(kind,name,null,fit=>{
  const base=kind==='outfit'?resolveOutfitNames(name,book):{layers:[spec]};
  const geometry=lowerOutfit({...base,fit}).map(g=>typeof g==='string'?g:{
    id:g.id,ease:g.ease_cm,clearance:g.pieces.map(p=>p.clearance)
  });
  return {fit,geometry};
});
const summary={};
for(const {source,status} of results) {
  const counts=summary[source]??={};
  counts[status]=(counts[status]??0)+1;
}
console.log(summary);
writeFileSync(process.argv[2]??'Wardrobe-Plans.json',JSON.stringify({scope:'plan only',laws:OUTFIT_LAWS_VERSION,summary,results}),{flag:'wx'});
if(results.some(x=>x.status==='error')) process.exitCode=1;
