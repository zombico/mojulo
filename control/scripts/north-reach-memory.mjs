import {readFileSync,writeFileSync} from 'node:fs';
import {recipeFile} from './recipes.mjs';
import {reachMatter} from './north-reach-matter.mjs';

const manifest=reachMatter();
manifest.participantWorld.independentStudy=true;
manifest.participantWorld.depictionStudy=true;
manifest.participantWorld.earthStudy="memory";
manifest.participantWorld.roleDepiction={axes:true,props:["iron","lamps","shutter","rim",...Array.from({length:manifest.participantWorld.apron.ny},(_,i)=>"divider-"+i)]};
const {version}=JSON.parse(readFileSync(new URL('../package.json',import.meta.url)));
writeFileSync(process.argv[2],recipeFile({ref:'memory02',title:'North Reach · Independent world',manifest},version),{flag:'wx'});
