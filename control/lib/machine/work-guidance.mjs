// A guide is a read on verified local work. The owner's validators decide
// which edits are available. A comparison needs an actual parent.
import { savedSelection } from './watch.mjs';
import { availableChanges } from './difference.mjs';

export function workGuide(source,operations,instructions){
  const {from,evidence,result:{observe}}=source;
  const need=evidence?'why':'final';
  const ask={need,bytes:1600};
  const selection=observe?'keep:[OUTPUT]':source.result.recipe.journey?'keep:["state.hp"]':'box:[x,y,w,h]';
  return {ok:true,from,changes:availableChanges(operations),
    ...instructions,
    watchHelp:source.watch?.book?
      'Keep all protections. Omit watch. Each eight edits close automatically. Only with explicit approval add once:{name,before,after,reason}. For recorded rationale use metacontext:{name:FACT} with from.':
      source.watch?.spent?
      'Keep all protections. After eight edits renew the same selection with restart:true inside watch on a safe edit. Use ask:{need:"check"} for the recorded changes.':
      'Add watch:{'+selection+'} to an edit. Use ask:{need:"check"} for up to 8 edits. Repeat or omit the same watch to carry it. Change the selection or add restart:true inside watch to reset. Stop with watch:false. Checks are read-only. On unwatched work opt into automatic period closes with watch:{keep:[NAME],book:true} for measurable facts.',
    ...(source.watch?{watch:source.watch.book?savedSelection(source).savedWatch:source.watch,
      consent:source.watch.book?'An exception applies to one measured transition only. Record the reason in at most 512 UTF-8 bytes. Ask again before a repeat or undo.':'For one explicitly approved transition add once:{name,before,after} to that edit. Use final measured values. All other watched facts must hold. Only measurable outcomes are supported. Spent entries describe past edits and confer no permission.'}:{}),
    ...(observe?{outputs:observe}:{}),
    example:{work:{from,ask}},
    ...(evidence?{
      check:'Use ask:{need:"check",keep:[NAME]} for up to eight facts. Optional base as for impact. '+
        (observe?'Choose watched outputs.':source.result.recipe.journey?
          'Choose a seek measurement, world, rules, recording, season, appearance or state.FIELD at checkpoints.':
          'Choose visible.LAYER for a count, image or canvasSize. For pixels use ask:{need:"check",box:[x,y,w,h]}. Include "box" in keep when combining.'),
      review:'For observed changes use ask:{need:"review"}. Selects difference or impact by coverage, calls and bytes. Same base, outputs and box options as impact. Add quote:true for costs only.',
      impact:'Use ask:{need:"impact"} for one edit. Add base:EARLIER_WORK for up to eight. Check changed, inherit, sameThisRun and review.'+
      (observe?' Select watched outputs with ask.outputs.':source.result.recipe.rehearse?' Optional ask.box is [x,y,width,height] in pixels.':'')}:{}),
    priceReview:{work:{from,ask:{...ask,rounds:3,quote:true}}},
    use:'The example reads a single answer. priceReview estimates three sibling reviews. Set rounds to your count including now. Omit quote to read the first answer.'};
}
