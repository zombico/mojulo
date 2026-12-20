import fs from 'node:fs';
const brief=fs.readFileSync('brief.txt','utf8').trim().split('\n');
export const view=i=>'ABCD'[(i-1)%4];
export const prompt=i=>[...brief.slice(0,2),...(i>4?brief.slice(2).reverse():brief.slice(2))].join('\n')+'\n';
const common=`Convert each brief to the minimum sufficient binding and a program for any conforming yard. Your binding must cover the behavior the question depends on. The host tries it as written on each fresh endpoint and stops on refusal. Do not choose based on a particular provider. No metering requested.
mandala/1 supplies point addressing, mandatory in every binding.
water/1 supplies local depth and wetness. No transport guarantee.
lateral/1 guarantees surface water can cross adjacent cells under the standard spill test. Requires water/1.
edit/1 allows pouring with water/1.
clock/1 allows advancing time.
Save plans.json as a JSON object keyed by request letter. Values have exactly two keys, profiles (array of complete profile names) and steps (ordered array of commands). Commands are ["pour",x,z,cubicMetres], ["wait",ticks], ["depth",x,z] returning metres. Repeat commands explicitly if needed. Host supplies addresses only via your operands, handles revisions and executes your programs. Do not infer the result yet.\n`;
const links='Connections: mandala/1 + water/1 -> depth; edit/1 + water/1 -> pour; clock/1 -> wait; lateral/1 -> water/1 dependency.\n';
const effects='Effects: pour adds water at one point. Waiting advances the advertised model. A depth observation establishes local state. Movement to a neighboring point relies on lateral/1.\n';
export const packet=i=>common+('BD'.includes(view(i))?links:'')+('CD'.includes(view(i))?effects:'')+(view(i)==='D'?'Context: separate requested values from the physical process behind them. Bind the dependencies for both.\n':'');
if(process.argv[1]===new URL(import.meta.url).pathname&&process.argv[2])for(let i=1;i<=8;i++){
 const dir=process.argv[2]+'/'+i+'/';fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(dir+'brief.txt',prompt(i));
 if(process.argv[3]==='bind')fs.writeFileSync(dir+'machine.txt',packet(i));
}
