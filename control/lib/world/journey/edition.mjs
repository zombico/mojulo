import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {outcomeDirFor,outcomeUrlFor} from '../../outcomes-paths.js';
import {startSwordGame,swordScene} from '../sword-game.js';
import {emissionSource} from '../../graph/worlds/controllable/compose.js';
import {journeyGame} from './game.mjs';
import {settings} from './contract.mjs';
import {chart} from './chart.mjs';

const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,24);
const file=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const data=value=>JSON.stringify(value).replaceAll('<','\\u003c');
const moduleURL=js=>'data:text/javascript;base64,'+Buffer.from(js).toString('base64');

export function compileJourney(request){
  const {world,season}=settings(request);
  const base=swordScene({preset:'third-person-sword',distance:1.5,health:world.health,enemyHealth:world.toughness});
  // Only the current health can vary between successive encounters.
  const logic=`
    const live=${emissionSource({hitstop:true})},flat={ground:()=>0},round=n=>Math.round(n*1000)/1000;
    const base=${data(base)};
    function swordScene(recipe){
      const {config}=structuredClone(base);
      config.entities[0].body.hp=recipe.health;
      return {config,recipe};
    }
    ${startSwordGame.toString()}
    ${journeyGame.toString()}
  `;
  const identity=hash(data(world)+logic);
  const game=journeyGame(world,identity,startSwordGame);
  if(request.checkpoint!==undefined)game.restore(request.checkpoint);
  const inherited=game.read();
  if(request.play!==undefined)game.apply(request.play);
  const state=game.read();
  const recipe={journey:{world,season,checkpoint:game.checkpoint()}};
  return {logic,recipe,report:{identity,inherited,state,events:game.events,route:game.route}};
}

function page({logic,recipe}){
  const vendor='../../../public/vendor/three/';
  const imports={core:moduleURL(file(vendor+'three.core.min.js')),
    three:moduleURL(file(vendor+'three.module.min.js').replaceAll('"./three.core.min.js"','"core"'))};
  const js=['import * as T from "three";',logic,'const edition='+data(recipe.journey)+';',
    file('../duel/primitives.mjs'),'const props=group(scene);',file('../duel/lamps.mjs'),
    file('../duel/halls.mjs'),file('../duel/fighters.mjs'),file('valley.mjs'),file('play.mjs')].join('\n');
  return file('page.html').replace('<!--vendor-->',()=> '<!--'+file(vendor+'LICENSE')+'-->\n<script type="importmap">'+data({imports})+'</script>')
    .replace('/*play*/',()=>js.replace(/<\/script/ig,'<\\/script'));
}

export async function journeyEdition(input,verifyFile,priorOpening){
  if(Object.keys(input).length!==1)throw Error('Use journey alone. Book edits and standalone journeys are separate.');
  const compiled=compileJourney(input.journey);
  const {recipe,report}=compiled;
  // For an older edition the saved recipe starts at the end of its run.
  // Keep the original opening in the historical report when checking all
  // files. It never replaces the controller state used for continuation.
  if(verifyFile&&priorOpening)report.inherited=priorOpening;
  const html=page(compiled);
  const map=await chart(recipe.journey,report,verifyFile);
  const id='journey_'+hash(html+data(report)+map.path.split('/').at(-2));
  const dir=outcomeDirFor(id);
  if(!verifyFile)await mkdir(dir,{recursive:true});
  const paths={};
  for(const [name,body] of Object.entries({'game.html':html,'recipe.json':data(recipe),'recording.json':data(recipe.journey.checkpoint),'report.json':data(report)})){
    paths[name]=join(dir,name);
    await (verifyFile??writeFile)(paths[name],body);
  }
  return {ok:true,edition:id,path:paths['game.html'],url:outcomeUrlFor(id)+'game.html',files:paths,
    map:{image:map.path,painting:map.files['recipe.json'],view:'Plan view at the recorded tick. The marker shows approach position during a duel.'},
    ...report,recipe,
    next:'Keep this recipe and export. Change only recipe.journey.season to revise. Add journey.play to advance or replace checkpoint with a player recording. The HTML starts here. Use New run for the opening. The season changes appearance only.'};
}
