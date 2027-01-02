import { expect,it } from 'vitest';
import { observationBook } from './observations.mjs';

const tool='run_experiment_sweep';
const gates=()=>({play:{flight:{realm:'earth',targets:[[1,2,3,4]]},trials:[{craft:'trainer'},{craft:'jet',replay:0}]}});
const fly=async (_,q)=>({ok:true,saved:false,trials:q.play.trials.map(({craft})=>({craft,reached:1,of:1,end:'finish',seconds:20}))});
it('retains only a measured, unaffected prefix and isolates caller copies',async()=>{
 const book=observationBook(fly);
 const q=gates();
 expect(book.recall(tool,q)).toBeNull();
 await book.measure(tool,q);
 const initial=book.recall(tool,q);
 initial.results[0].seconds=123;
 q.play.trials[1].craft='transport';
 expect(book.recall(tool,q)).toMatchObject({unchanged:1,results:[{seconds:20}]});
 q.play.trials[0].craft='jet';
 expect(book.recall(tool,q)).toBeNull();
 q.play.trials=gates().play.trials;
 q.play.flight.targets[0][1]++;
 expect(book.recall(tool,q)).toBeNull();
 expect(observationBook(fly).recall(tool,gates())).toBeNull();
});
it('never upgrades a failed result into evidence',async()=>{
 const book=observationBook(async()=>({ok:false}));
 await expect(book.measure(tool,gates())).rejects.toThrow();
 expect(book.recall(tool,gates())).toBeNull();
});
it('requires a matching journey identity and exact inputs including the season',async()=>{
 const book=observationBook(async()=>({ok:true,identity:'a',inherited:{tick:1},state:{tick:2}}));
 const q={journey:{season:'rain',checkpoint:{identity:'b',inputs:['W1']}}};
 await expect(book.measure('design_game',q)).rejects.toThrow();
 q.journey.checkpoint.identity='a';
 await book.measure('design_game',q);
 expect(book.recall('design_game',q).results.after.tick).toBe(2);
 q.journey.season='winter';
 expect(book.recall('design_game',q)).toBeNull();
});
