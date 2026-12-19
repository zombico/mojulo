import { writeFileSync } from 'node:fs';
import { registerMojuloLoader } from '../register-loader.mjs';
await registerMojuloLoader();
const { heroRecord }=await import('../../lib/mcp/tools/layered.js');
const { stampAuthoredMotion }=await import('../../lib/graph/polygonizer/motion-stamp.js');
const { exportFitted }=await import('../../lib/graph/face-acting/sand/export.js');
const source={cast:'male',form:'realistic',face:{seed:553,ethnicity:'western'},
  outfit:{type:'outfit',style:'flight'}};
const hero=heroRecord(stampAuthoredMotion({figures:{world:{hero:source}}}).figures.world.hero);
hero.sandSurface={plate:'erik',quality:'portrait',grain:true};
hero.perform={attention:{seconds:6,beats:[
  {at:0,face:'neutral'},{at:1.6,face:'surprise'},{at:2.8,face:'neutral'},
  {at:4.2,face:'happiness'},{at:5.8,face:'neutral'}]}};
const {html,sand}=await exportFitted({hero,kind:'layered'},{body:true,take:'attention'});
console.log(sand);
writeFileSync(process.argv[2],html);
