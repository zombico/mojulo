// From control, run node scripts/field-observatory/current/bake.mjs [output-prefix]
import { writeFileSync } from "node:fs";
import { registerMojuloLoader } from "../../register-loader.mjs";
await registerMojuloLoader();
const { assembleWorkbenchScene } = await import("../../../lib/graph/worlds/workbench.js");
const { emitThreeWorld } = await import("../../../lib/graph/scene/scene-three.js");

const lathes=[];
for (const sign of [-1,1]) {
  const x=sign*3;
  const add=(z,h,r,tint,brush)=>lathes.push({
    axisFrom:{x,y:0,z},axisTo:{x,y:0,z:z+h},tint,
    profile:[{t:0,radius:r},{t:1,radius:r}],...(brush?{brush}:{}),
  });
  add(0,.26,1.21,'#526778');
  add(.26,.09,1.06,'#c8924b');
  add(.35,.21,.82,'#324052');
  add(.56,3.68,.52,'#e6b564',{preset:'fluted-glass',hand:sign,turns:.45,pressure:.135});
  add(4.24,.18,.69,'#39495e');
  add(4.42,.12,.76,'#dbac56');
  add(4.54,.16,.62,'#39495e');
}
const taijiFields=[
  {id:'west',at:[-3,0,.38],chirality:'left',radius:1.62,height:4.57,turns:.26,shear:.7,dust:225},
  {id:'east',at:[3,0,.38],chirality:'right',radius:1.62,height:4.57,turns:.26,shear:.7,dust:225},
  {id:'crossing',path:[[-3,1.65,.25],[0,1.65,.45],[3,1.65,.25]],period:11,radius:.64,height:1.56,dust:0,leaves:25,lift:.5},
];
const recipe={kind:'workbench',title:'Opposing currents',lathes,taijiFields};
const payload=assembleWorkbenchScene(recipe);
const prefix=process.argv[2]||'Taiji-Currents';
writeFileSync(prefix+'.html',emitThreeWorld({...payload,inline:true,taijiFields}));
writeFileSync(prefix+'.json',JSON.stringify(recipe,null,2));
