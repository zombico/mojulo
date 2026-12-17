import {fitSeatTension} from '../polygonizer/seat-tension.js';
import {fitReach} from './reach-fit.js';
import {fitLayerMotion} from './layer-motion.js';
import {fitLayers} from './layer-fit.js';
import {heroTape} from '../polygonizer/hero-sizing.js';
import {fitUpper,upperRoute} from './upper-ease.js';
import {fitHipEase} from './fabric-ease.js';
import {fitWaistMotion} from './waist-fit.js';
import {fitJacket} from './jacket-fit.js';
import {sleeveGrid,stitchSleeves,visibleSleeves} from '../polygonizer/sleeve-stitch.js';
import {fitNeckline} from '../polygonizer/neckline-fit.js';

import {joinTrouserSeat} from './trouser-seat.js';
import {fitTrousers} from './trouser-fit.js';

// Dispatch on both intent and actual lofts. Missing or painted layers
// never acquire an unrelated replacement shell.
export function fitGarments(source,recipe,profile) {
  const parts=recipe.parts;
  const bottom=profile.language.bottom;
  const applied=[],review=[];
  let mesh=source;
  const sleeves=['top','skinTop','outer'].filter(k=>(parts[k+'_body']||parts[k+'_torso']) && (parts[k+'_armR']||parts[k+'_upperArmR']));
  const compatible=sleeves.filter(k=>sleeveGrid(parts,k));
  if(compatible.length<sleeves.length) review.push('independent sleeve grid retained');
  if(compatible.length && !mesh.sleeveJoins) {
    const joined=stitchSleeves(mesh,recipe);
    if(joined.sleeveJoins?.length===compatible.length*2) {
      mesh=visibleSleeves(joined);
      applied.push('sleeves');
    } else review.push('sleeve joins incomplete');
  }
  const outer=profile.language.outer;
  if(outer?.front==='zip' && outer.open===false && parts.outerRib_waist) {
    mesh=fitJacket(mesh,recipe);
    if(mesh.jacketFit) applied.push('jacket');
    else review.push('zip and waistband layout unmatched');
  }
  const style=profile.outfit.style;
  const known=['casual','blouse','suit','sundress'].includes(style);
  if(known && mesh.sleeveJoins && !mesh.tankPins && (parts.top_body||parts.top_torso)) {
    mesh=fitNeckline(mesh,recipe,style);
    applied.push('neckline');
  }
  const tape=recipe.rig?heroTape(source,recipe.rig):null;
  mesh=fitUpper(mesh,source,recipe,profile,tape);
  if(mesh.upperEase) {
    applied.push('upper ease');
    for(const [key,m] of Object.entries(mesh.upperEase)) {
      if(m.ease<0 || Math.abs(m.ease-m.target)>3) review.push(key+' ease outside target');
    }
  }
  else if(upperRoute(profile.language)==='candidate') review.push('upper panels unmatched');
  if(upperRoute(profile.language)==='layered' && !mesh.jacketFit) {
    mesh=fitLayers(mesh,recipe,profile);
    if(mesh.layerFit) {
      applied.push('layer clearance');
      for(const [name,m] of Object.entries(mesh.layerFit)) if(m.after) review.push(name+' overlap at rest');
    } else review.push('layer panels unmatched');
  }
  const prefix=bottom?.fit==='skin'?'skinBottom':'bottom';
  if(bottom?.kind!=='skirt' && bottom?.leg==='long' && !bottom.into) {
    const joined=joinTrouserSeat({...mesh,clothPins:mesh.clothPins??mesh.tankPins??[]},recipe,prefix);
    if(joined.seatJoin) {mesh=joined;applied.push('seat')}
    else review.push('seat topology unmatched');
    mesh=fitHipEase(mesh,source,recipe.rig,profile,tape);
    if(mesh.fabricEase) applied.push('fabric ease');
    if(prefix==='bottom') mesh=fitTrousers(mesh,recipe);
    if(mesh.tailoring) applied.push('belt loops');
  }
  mesh=fitWaistMotion(mesh,recipe);
  mesh=fitLayerMotion(mesh,recipe);
  if(mesh.layerMotion) applied.push('shared torso motion');
  mesh=fitReach(mesh,recipe,profile);
  if(mesh.reachFit) applied.push('reach clearance');
  if(parts.skinTop_torso && !compatible.includes('skinTop')) review.push('second-skin top retained');
  mesh=fitSeatTension(mesh,recipe,bottom);
  if(mesh.seatTension) applied.push('seat tension');
  return {mesh,applied,review};
}
