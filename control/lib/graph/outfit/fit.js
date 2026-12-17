// Fit is relative to the designer's ease. The body is still supplied to
// the hero builder separately. Preserve explicit layer fits and pinned laws.
import { SEEDED_OUTFITS } from './styles.js';
import { outfitLanguage, validateOutfitBuild } from './expand.js';

const shifts={slim:-.2,regular:0,relaxed:.2};
export function fitOutfit(source,fit='regular') {
  if(!Object.hasOwn(shifts,fit)) throw Error('Unknown fit '+fit);
  const build=typeof source==='string'?{type:'outfit',style:source}:source;
  const errors=validateOutfitBuild(build);
  if(errors.length) throw Error(errors.join(' / '));
  const card=typeof build.style==='object'?build.style:SEEDED_OUTFITS[build.style??'casual'];
  const baseline=build.dials?.fit??card.dials?.fit??.5;
  const value=Math.max(0,Math.min(1,baseline+shifts[fit]));
  const outfit=structuredClone(build);
  if(value!==baseline) outfit.dials={...outfit.dials,fit:value};
  const language=outfitLanguage(outfit);
  const layers=[];
  for(const role of ['top','bottom','outer','waistcoat']) {
    const piece=language[role];
    if(!piece) continue;
    const family=piece.kind==='skirt'?'skirt':piece.family??(role==='top'?'knit':'woven');
    layers.push({role,family,fit:piece.fit??'default',cut:piece.cut??null,
      surface:piece.fit==='skin'?'skin':'cloth'});
  }
  return {outfit,fit,baseline,value,layers,language};
}
