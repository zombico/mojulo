import { registerMojuloLoader } from '../register-loader.mjs';
await registerMojuloLoader();
const { heroRecord }=await import('../../lib/mcp/tools/layered.js');
const { stampAuthoredMotion }=await import('../../lib/graph/polygonizer/motion-stamp.js');
const source={cast:'male',form:'realistic',face:{age:54,scalp:'short',seed:553,ethnicity:'western'},
  skin:{beard:.18,stubble:.6,beardStyle:'stubble'},palette:{Hair:'#7e7163',Iris:'#46555a'},
  outfit:{type:'outfit',style:'flight'}};
const hero=heroRecord(stampAuthoredMotion({figures:{world:{hero:source}}}).figures.world.hero);
hero.sandSurface={plate:'erik',quality:'portrait',grain:true};
const {joinedData}=await import('../../lib/graph/face-acting/sand/joined.js');
const {writeFileSync}=await import('node:fs');
writeFileSync(process.argv[2],JSON.stringify(await joinedData({hero,kind:'layered'})));
