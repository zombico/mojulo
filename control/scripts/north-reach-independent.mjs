import {readFileSync,writeFileSync} from 'node:fs';
import {recipeFile} from './recipes.mjs';
import {reachMatter} from './north-reach-matter.mjs';

const manifest=reachMatter();
manifest.participantWorld.independentStudy=true;
const {version}=JSON.parse(readFileSync(new URL('../package.json',import.meta.url)));
writeFileSync(process.argv[2],recipeFile({ref:'independent02',title:'North Reach · Independent world',manifest},version),{flag:'wx'});
