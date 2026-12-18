// Pure planning only. The CLI loads the solid kernel after the user requests files.
import { mechanicalFit, mountHole } from './mech-tables.js';
import { INVENTORY } from './inventory.js';

export function latchSettings(options={}) {
  const {clearance}=mechanicalFit(options);
  const {play=.6,cover=3,width=88,depth=76}=options;
  if (![play,cover,width,depth].every(Number.isFinite) || clearance<.15 || clearance>.5 ||
      play<.2 || play>1.2 || cover<2 || cover>8 || width<80 || depth<60)
    throw Error('Unsupported latch dimensions');
  return {clearance,play,cover,width,depth};
}

export function receiverMount({width,depth}) {
  return {size:'M4', diameter:mountHole('M4','normal',.1), pitch:[width-12,depth-12]};
}

export function toolingJob(r,need,id,count) {
  if (r.strategy!=='quarter-turn') throw Error('Unknown tooling strategy');
  if (need.at!==undefined || need.parts!==undefined || need.part!==undefined || need.axis!==undefined)
    throw Error('The quarter-turn kit is a standalone assembly. Place its instances in the parts graph.');
  const settings=latchSettings(need);
  const request={units:'mm',id,...settings};
  if (!Number.isSafeInteger(count)) throw Error('Expected a safe integer kit count');
  for(const key of ['material','pushN','friction','ballastGrams','bed']) {
    if(need[key]!==undefined) request[key]=need[key];
  }
  const components=r.parts.map(p=>({part:p.part,id:INVENTORY[p.part].component,quantity:p.qty*count}));
  return {need:id, strategy:r.strategy, count, components, fit:mechanicalFit(settings),
    mounting:receiverMount(settings),
    script:'print-latch',request:{...request,count}};
}
