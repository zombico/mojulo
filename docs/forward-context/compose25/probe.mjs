import {rows,testCase} from './run.mjs';
const all=[];
for(const i of [4,5,6]){
 const {compose}=await import('./'+i+'/compose.mjs');
 for(const row of rows)for(const mode of ['strict','best'])for(const cap of [1,2]){
  const x=testCase(compose,row,mode,cap);
  const other=testCase(compose,[String(+row[0]+101),...row.slice(1)],mode,cap);
  all.push({operator:i,...x,stable:JSON.stringify(x.answer)===JSON.stringify(other.answer)&&x.bytes===other.bytes});
 }
}
console.log(JSON.stringify(all,null,2));
