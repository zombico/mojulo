// Bounds on the added displacement at 30 Hz, in mm. These are regression
// budgets for this specific sequence, not limits on anatomical motion.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
for(const name of ['Anime','Saikyo','Realistic']){
  const stats=JSON.parse(readFileSync(process.argv[2]+'/'+name+'.json'));
  assert.equal(stats.length,301);
  const peak=(field,from=0,to=301)=>Math.max(...stats.slice(from,to).map(s=>s[field]));
  assert(peak('change',0,45)<.5,name+' walking');
  assert(peak('change',45,135)<5,name+' running and settling');
  assert(peak('change',135,207)>30,name+' missing crouch correction');
  assert(peak('change',207)>30,name+' missing twist correction');
  assert(peak('change')<75,name+' maximum excursion');
  assert(peak('step')<11,name+' frame step');
  assert(peak('secondDifference')<3,name+' abrupt change');
  assert.equal(stats[300].change,0);
  console.log(name, 'peak mm',peak('change'),'step',peak('step'),'second difference',peak('secondDifference'));
}
if(process.argv.includes('--coverage')){
  for(const name of ['Anime','Saikyo','Realistic']){
    const rows=JSON.parse(readFileSync(process.argv[2]+'/'+name+'.coverage.json'));
    const fitted=rows.filter(row=>row.mode==='shared');
    assert.equal(fitted.length,301);
    for(const {k,front,back} of fitted){
      assert(front.belt>=5000,name+' front belt at '+k);
      assert.equal(back.body,0,name+' rear body at '+k);
      assert(front.body/front.total<=(name==='Saikyo' ? .0025 : 0),name+' front body at '+k);
    }
  }
}
