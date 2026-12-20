import {resolve} from './resolve.mjs';
import {readFileSync} from 'node:fs';
const [catalogue,description,goal]=process.argv.slice(2);
if(!goal)throw Error('Usage: node cli.mjs catalogue.json describe.json goal.json');
const result=resolve(...[catalogue,description,goal].map(path=>JSON.parse(readFileSync(path))));
console.log(JSON.stringify(result,null,2));
if(!result.ok)process.exitCode=2;
