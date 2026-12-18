// Keep the small historical study on the same impact functions as the viewer.
import {valley as loadValley} from './runoff.mjs';
import terrain from './catchment.json' with {type:'json'};
import {impactProfiles} from '../../lib/graph/rupa/water-field.js';
export {surface,launch,travel,displace,waterHeights} from '../../lib/graph/rupa/water-impact.js';
export {step,tick} from './runoff.mjs';
export function valley(){
  const s=loadValley();
  return {...s,west:terrain.west,north:terrain.north,packets:impactProfiles(s.field.cell).packets};
}
