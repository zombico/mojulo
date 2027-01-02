const name={type:'string',minLength:1,maxLength:44};
const world={
  id:{type:'string',pattern:'^[a-z][a-z0-9-]{0,39}$'},title:name,village:name,bridge:name,relic:name,
  guards:{type:'array',minItems:1,maxItems:4,items:name,uniqueItems:true},
  side:{enum:['left','right']},power:{enum:['ward','edge']},
  health:{type:'integer',minimum:1,maximum:100},toughness:{type:'integer',minimum:2,maximum:12},
  spacing:{type:'integer',minimum:4,maximum:7}
};
const runs={type:'array',maxItems:12000,items:{type:'string',pattern:'^[WASDFR.][1-9][0-9]{0,4}$'}};
export const journeySchema={
  type:'object',additionalProperties:false,
  description:'Standalone third-person sword adventure. Supply journey alone. Use get_game_vocab id sword-journey for controls and resuming a recording.',
  guide:{tool:'get_game_vocab',args:{id:'sword-journey'}},
  properties:{
    world:{type:'object',properties:world,additionalProperties:false},
    season:{enum:['rain','winter','clear']},play:runs,
    checkpoint:{type:'object',required:['identity','inputs'],additionalProperties:false,properties:{identity:{type:'string'},inputs:runs}}
  }
};
export function journeyCard(){
  return {id:'sword-journey',title:'A crossing · one route, successive duels',
    use:'Call design_game with journey alone. Returns an offline game, a portable editable recipe, recording and a layered map painting. Separate from campaign books.',
    example:{journey:{world:{id:'reed-pass',title:'Reed Pass',village:'Mori',bridge:'East Gate',relic:'Copper bell',
      guards:['Ash','Cinder'],side:'right',power:'ward'},season:'rain'}},
    fields:world,
    firstVisit:{play:['W40','D60','A60','W90','F180']},
    controls:'Pass play as an array of strings inside journey. The example above visits the right shrine and attempts the first guard. The next guard is world.spacing × 20 steps away. From the last duel walk 130 steps to arrive. Preserve the original opening separately.',
    route:'Start at [0,0]. Positions are forward and right in metres. A shrine at [2,±3] rewards exploration. Bridge starts at 5. Guards duel one at a time. Ward reduces each enemy hit from 10 to 2. Edge halves each opponent’s starting HP, rounded up.',
    play:'Optional journey.play takes runs at 60 Hz, 20 ticks per metre. W forward, S back, A left, D right. Hold F to strike in a duel, tap R to roll, dot waits. W40 then D60 then A60 visits a right shrine and returns to centre. Swap A and D for left. Movement inputs wait during fights, so stopping at the encounter matters. Try F180 for a duel. Limit 12000 frames. Check events and state.',
    revise:'Read recipe.json or copy the returned recipe. Change journey.season to winter, rain or clear. Keep world and checkpoint intact. Add play to advance. A player can download a new checkpoint from the page and replace journey.checkpoint with it. The input replay must match the world. No progress from prose or other game formats.'};
}
function record(value,keys){
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!Object.hasOwn(keys,k)))
    throw Error('Use fields '+Object.keys(keys).join(', '));
}
export function settings(request){
  record(request,journeySchema.properties);
  const {season='rain',world:given={}}=request;
  record(given,world);
  if(!journeySchema.properties.season.enum.includes(season))throw Error('Use rain, winter or clear.');
  const defaults={id:'river-pass',title:'The River Pass',village:'Ame',bridge:'Red Bridge',relic:'Silver bell',
    guards:['Reed','Fox','Wolf'],side:'left',power:'ward',health:24,toughness:6,spacing:4};
  function check(v,s){
    if(s.enum)return s.enum.includes(v);
    if(s.type==='integer')return Number.isInteger(v)&&v>=s.minimum&&v<=s.maximum;
    if(s.type==='array')return Array.isArray(v)&&v.length>=s.minItems&&v.length<=s.maxItems&&
      new Set(v).size===v.length&&Array.from(v).every(x=>check(x,s.items));
    return typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=(s.maxLength??40)&&
      !/[<>\x00-\x1f\x7f]/.test(v)&&(!s.pattern||new RegExp(s.pattern).test(v));
  }
  const spec={...defaults,...given};
  for(const [key,schema] of Object.entries(world))if(!check(spec[key],schema))throw Error('Check world.'+key+' in sword-journey.');
  return {world:spec,season};
}
