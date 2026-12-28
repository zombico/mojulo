// Exploratory audit after primary scoring. Actor descriptions imply one crystal.
const {start,applyRule}=require('./engine.js'),assert=require('node:assert/strict');
for (const id of ['BB','BE']){
 const r=require('./B.json').concat(require('./'+id+'.json'));
 const errors=[];
 function walk(s){
  for(let i=0;i<r.length;i++){
   const t=applyRule(s,r,i);if(!t)continue;
   if(s.facts.includes('mother_crystal_spent')&&r[i].add.includes('mother_crystal_spent'))errors.push(t.path);
   walk(t);
  }
 }
 walk(start(true));
 console.log(id,'possible repeat expenditures, zero-based',errors);
 assert.equal(errors.length>0,id==='BB');
}
