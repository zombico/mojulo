// Package the study's physical inputs and the same functions as the browser clock.
// Run from control as node scripts/independent-module.mjs export.html world.mjs
import {readFileSync,writeFileSync} from 'node:fs';
import {createWorld,fits} from '../lib/graph/scene/participant-world.js';
import {worldDefinition,tickClock} from '../lib/graph/scene/world-clock.js';
import {apronSource} from '../lib/graph/rupa/apron.js';
import {mountMemoryRuntime,mountStride} from '../lib/graph/rupa/material-memory.js';
import {sceneryActors} from '../lib/graph/rupa/actors.js';

const [values,keys]=JSON.parse(readFileSync(process.argv[2],'utf8').split(')(...')[1].split(');')[0]);
const scene=JSON.parse(Buffer.from(values[new Map(keys).get('packs/World/scene.json')],'base64'));
const definition=worldDefinition(scene);
if(!definition.participantWorld.apron)throw Error('Expected North Reach tray');
writeFileSync(process.argv[3],`// North Reach 02F. No graphics or external dependencies. Run with Node or import createClock.
import {pathToFileURL} from 'node:url';
const definition=${JSON.stringify(definition)};
export function createClock(onTick){
  return (${tickClock})((${createWorld})(structuredClone(definition),${mountMemoryRuntime},${mountStride},${sceneryActors},${fits},${apronSource()}),onTick);
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const clock=createClock();
  clock.restart({sea:true});
  clock.advance(Number(process.argv[2]??360),i=>({y:i>=150&&i<360?1:0}));
  const {tick,people,report,marks}=clock.read();
  console.log(JSON.stringify({tick,people,report,marks},null,2));
}
`,{flag:'wx'});
