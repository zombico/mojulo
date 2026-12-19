import {readFileSync,writeFileSync} from 'node:fs';
import {motorScreen} from '../../../lib/graph/fabricator/articulated.js';
const rows=['run','balanced'].map(id=>{
 const r=JSON.parse(readFileSync(id+'.json'));
 return {id,joints:motorScreen(r.peakNm).map((s,i)=>({...s,rpmAtPeakSpeed:s.reduction*r.maxRadSec[i]*30/Math.PI}))};
});
writeFileSync('screen.json',JSON.stringify(rows,null,2));
