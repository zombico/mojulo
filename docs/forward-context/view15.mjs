import {load} from './prepare15.mjs';
import {inspect} from './audit15.mjs';
import {readFileSync} from 'node:fs';
const {create,replayPatch}=await load(process.argv[2]);
const table={};
for(let mm=706;mm<=724;mm++){
  const {patch}=create([85,300000,mm/1000]);
  const row=table[mm]={heights:patch.heights};
  for(const kg of [85,86,103,104]) for(const jointPa of [300000,304110,304111,305000,311173,311174]){
    const {pass,area,loss,gap,moment,capacity}=inspect(replayPatch,{...patch,kg,jointPa});
    row[kg+'-'+jointPa]={pass,area,loss,gap,moment,capacity};
  }
}
console.log(readFileSync('view15.template','utf8').replace('DATA_15',JSON.stringify(table)));
