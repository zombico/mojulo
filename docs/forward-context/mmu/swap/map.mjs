import {restore} from './world.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const fix=[{op:'move',id:'pavilion',x:6,z:-12},{op:'rain',region:'coast',on:false},{op:'soft',region:'inland',value:.35}];
const wait={op:'wait',ticks:20};
const a=restore('N'),b=restore('N');
assert(a.apply([...fix,wait]).ok && b.apply([wait,...fix]).ok);
const delta=b.state().grid.d;const base=a.state().grid.d;
const mm=delta.map((v,i)=>1000*(v-base[i]));
console.log(Math.min(...mm),Math.max(...mm));
let s='<svg xmlns="http://www.w3.org/2000/svg" width="3000" height="1980" viewBox="0 0 1500 990" font-family="Arial,sans-serif" fill="#f8f3df"><rect width="1500" height="990" fill="#071622"/>';
function t(x,y,label,size=24,c='#f8f3df'){s+='<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+c+'">'+label+'</text>'}
t(67,64,'MOJULO   /   CONTEXT MMU 02                                      MANDALA    +    TRIAL N                                      TICK 60',20,'#89ddd7')
t(63,148,'What a one-second delay leaves behind',61)
t(67,201,'Both runs end with the same roof, rainfall and soil settings. The water records when the agent intervened.',26,'#c0d3dd')
const colors=['#193147','#285675','#308993','#73dac7','#ffbf71','#cf8eba'];
for(let i=0;i<mm.length;i++){
 const d=mm[i],col=d< -1e-6?5:d<=1e-6?0:d<1?1:d<2?2:d<=3.000001?3:4;
 s+='<rect x="'+(67+7*(i%96))+'" y="'+(253+7*Math.floor(i/96))+'" width="7" height="7" fill="'+colors[col]+'"/>'
}
s+='<path d="M67 589H739" stroke="#ecf8fe" stroke-dasharray="6 6"/><rect x="431" y="596" width="84" height="70" fill="none" stroke="white" stroke-width="2"/>'
t(87,291,'INLAND',19);t(87,570,'COAST BELOW',18);t(67,961,'48 × 48 metres   /   Each square represents 0.25 m².',21,'#b3cad7')
t(810,293,'3,366 extra litres',49,'#ffbe72')
t(810,340,'The late run let coastal rain fall for 20 ticks.',25)
t(810,378,'The agent then restored all three settings.',25)
t(810,443,'The outlined roof sheltered 30 m² of coast',25)
t(810,481,'during that second. It kept 90 litres off the',25)
t(810,519,'ground compared with rain alone.',25)
t(810,606,'Change in water depth after the delay',29)
;['Unchanged within 0.000001 mm','Below 1 mm','1 to under 2 mm','2 to 3 mm','Above 3 mm','Local decrease'].forEach((v,i)=>{s+='<rect x="810" y="'+(625+40*i)+'" width="30" height="24" fill="'+colors[i]+'"/>';t(858,645+40*i,v,22)})
t(810,909,'Late repair minus immediate repair at tick 60.',21,'#b3cad7')
t(810,944,'Values come from the simulated water grid.',21,'#b3cad7')
writeFileSync('Delay.svg',s+'</svg>');
