// Humanji 05. Material terms are a vocabulary. Readers below are Mojulo design choices.
import {inspect} from './space.mjs'
export const groups={
 elements:['earth','water','fire','air'],
 sensitivity:['eye','ear','nose','tongue','body'],
 objects:['visible','sound','odour','taste'],
 sex:['femaleFaculty','maleFaculty'],base:['heartBase'],life:['lifeFaculty'],nutrition:['nutritiveEssence'],
 limit:['space'],intimation:['bodily','vocal'],change:['lightness','malleability','wieldiness'],
 course:['production','continuity','decay','impermanence']
}
// Each entry holds material dependencies, an additional Mojulo relation, and a question.
// Traditional sex faculties and heart-base have no automatic inference rules.
export const traits={
 constitution:[['earth','water','space'],'body plan','Which proportions persist under a change of pose?'],
 structure:[['earth','air','space'],'attachments and available paths','What can move relative to what?'],
 tissue:[['earth','water','fire','air'],'regional material response','What yields and what stays joined?'],
 pigmentation:[['visible','continuity','decay'],'surface history and illumination','What is grown, applied or lit?'],
 metabolism:[['fire','nutritiveEssence','lifeFaculty'],'maintenance requirements','Which ongoing activity needs replenishment?'],
 faculties:[['eye','ear','nose','tongue','body','visible','sound','odour','taste','earth','fire','air'],'access and orientation','What evidence can reach this individual?'],
 capacity:[['lightness','malleability','wieldiness','space'],'task and load','Which action is available under these conditions?'],
 cultivation:[['continuity','wieldiness'],'practice history','Which available action has become familiar?'],
 accumulation:[['production','continuity','decay','impermanence'],'event history','What trace remains after its cause leaves?'],
 expression:[['air','earth','bodily','vocal','sound','visible'],'intention and witness','Was this action meant to convey anything?'],
 present:[['fire','air','body','lightness','malleability','wieldiness'],'current local conditions','What can change without rewriting the person?']
}
// Fictional dimensions in mm. Bounds cover one candidate gesture in a lectern-local frame.
// Visibility, orientation and motor availability are separate authored evidence.
export function readCue({region,boxes,coverage,revision,ready,performed,intent,access,noticed,reading}){
 const clearance=inspect(region,boxes,{revision,complete:coverage})
 const feasible=clearance.status==='occupied'||ready===false?'no':
   clearance.status==='clear'&&ready===true?'yes':'unknown'
 if(performed&&feasible!=='yes')throw Error('Reconcile path evidence before asserting this gesture')
 if(noticed&&(!performed||access!==true))throw Error('No supported observation on this channel')
 if(reading&&!noticed)throw Error('No witnessed gesture to interpret')
 return {clearance,feasible,motion:performed?'hand rises':'none',
   bodilyIntimation:performed?intent:null,
   witness:noticed?{motion:'hand rises',reading:reading??'unsettled'}:null}
}
