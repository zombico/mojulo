import {board} from './board.mjs';
import {readFileSync} from 'node:fs';
const paths=process.argv.slice(2);
if(paths.length!==3)throw Error('Usage: node cli.mjs catalogue.json describe.json goal.json');
const graph=board(...paths.map(p=>JSON.parse(readFileSync(p,'utf8'))));
console.log(JSON.stringify(graph,null,2));
if(!graph.plan.ok)process.exitCode=2;
