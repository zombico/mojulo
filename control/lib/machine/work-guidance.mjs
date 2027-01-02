// A guide is a read on verified local work. The owner's validators decide
// which edits are available. A comparison needs an actual parent.
import { availableChanges } from './difference.mjs';

export function workGuide(source,operations,instructions){
  const {from,evidence,result:{observe}}=source;
  const need=evidence?'why':'final';
  const ask={need,bytes:1600};
  return {ok:true,from,changes:availableChanges(operations),
    ...instructions,
    ...(observe?{outputs:observe}:{}),
    example:{work:{from,ask}},
    ...(evidence?{
      review:'For observed changes use ask:{need:"review"}. Selects difference or impact by coverage, calls and bytes. Same base, outputs and box options as impact. Add quote:true for costs only.',
      impact:'Use ask:{need:"impact"} for one edit. Add base:EARLIER_WORK for up to eight. Check changed, inherit, sameThisRun and review.'+
      (observe?' Select watched outputs with ask.outputs.':source.result.recipe.rehearse?' Optional ask.box is [x,y,width,height] in pixels.':'')}:{}),
    priceReview:{work:{from,ask:{...ask,rounds:3,quote:true}}},
    use:'The example reads a single answer. priceReview estimates three sibling reviews. Set rounds to your count including now. Omit quote to read the first answer.'};
}
