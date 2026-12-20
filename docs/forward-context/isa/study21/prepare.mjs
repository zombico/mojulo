import {readFileSync,writeFileSync} from 'node:fs';
const bed=JSON.parse(readFileSync('../study19/Study-19-Catalogue.json'));
bed.revision='0.2.1';
for(const w of Object.values(bed.witnesses))if(w.durationTicks||w.afterReleaseTicks)w.tickMs=50;
writeFileSync('Bed-0.2.1.json',JSON.stringify(bed,null,2)+'\n');
