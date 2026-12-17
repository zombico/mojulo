// Resolve parts into ordinary venue words, usable unchanged by venueManifest,
// stadiumProgramme and the single-event hosts. No renderer or game state here.
import {readStadium,STADIUM_PRESET_IDS,STADIUM_LIVERIES,STADIUM_LOOKS,SKYLINE_FORMS} from './stadium-words.js';
import {readVenue} from './venue.js';

const presets=STADIUM_PRESET_IDS;
const options=key=>[...new Set(presets.map(preset=>readStadium({preset}).bowl[key]))];
export const venueParts={
  footprint:presets, tiers:presets, perimeter:presets,
  roof:options('roof'), facade:options('facade'), landmark:options('landmark'),
  screens:[0,1,2], masts:[0,2,4,6,8], livery:Object.keys(STADIUM_LIVERIES),
  look:Object.keys(STADIUM_LOOKS), skyline:[...presets,'off'],
  crowd:[0,.25,.5,.75,1],
};

export function composeVenue(preset, parts={}) {
  if(!presets.includes(preset))throw Error('Unknown venue preset');
  const result={preset}, bowl={};
  for(const [part,value] of Object.entries(parts)){
    if(!Object.hasOwn(venueParts,part) || !venueParts[part].includes(value))throw Error('Unknown choice for '+part);
    if(['footprint','tiers','perimeter'].includes(part)){
      const b=readStadium({preset:value}).bowl;
      // Reset omitted donor defaults explicitly to avoid inheriting another rake or open end.
      if(part==='footprint')Object.assign(bowl,{shape:b.shape,open:[...b.open]});
      if(part==='tiers')Object.assign(bowl,{rows:[...b.rows],rise:b.rise??.42});
      if(part==='perimeter')Object.assign(bowl,{gap:b.gap,apron:b.apron});
    }else if(part==='skyline'){
      const s=value==='off'?null:readStadium({preset:value}).skyline;
      result.skyline=s?{...s,height:[...s.height],forms:[...(s.forms??SKYLINE_FORMS)]}:false;
    }else if(['look','livery','masts'].includes(part))result[part]=value;
    else bowl[part]=value;
  }
  if(Object.keys(bowl).length)result.bowl=bowl;
  return readVenue(result,message=>{throw Error(message)});
}

// Imported venue words stay underneath editor overrides. Merge bowl keys
// separately so changing the roof never discards custom tiers or openings.
export function layerVenue(base, parts={}) {
  const fail=message=>{throw Error(message)};
  readVenue(base,fail);
  if(typeof base==='string')base={preset:base};
  if(base.bowl===false)throw Error('The venue gallery requires seating');
  const change=composeVenue(base.preset??'olympic',parts);
  const spec={...base,...change};
  if(change.bowl)spec.bowl={...base.bowl,...change.bowl};
  return readVenue(spec,fail);
}
