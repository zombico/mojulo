import {seal,verifyFiction} from './fiction.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const {names,stats,pick}=JSON.parse(readFileSync('audit.json'))
const links=[
 ['frame','carpals','humerus','radius','ulna','joint coordinate','bend changes distal frame','length checked'],
 ['attachment','biceps','coracoid proxy','distal tendon','radius','elbow flexion','endpoints follow designated coordinates','landmark only'],
 ['passage','arm supply','humerus','radius','ulna','pose and guide','recheck route','proxy clearance checked'],
 ['branch','arm supply','radial branch','ulnar branch','palm arc','shape edit','preserve common fork','fork checked'],
 ['reception','digital routes','arm nerve','cord and roots','digit','touch','possible evidence','schematic only'],
 ['containment','heart','lung','rib 5','sternum','expansion','requires free volume','unverified'],
 ['movement','orbital ring','orbit','frontalis','brow','wet touch or cue','one possible lid action','no face rig']
]
const relations=links.map(([kind,...a])=>{
 const parts=a.slice(0,4);if(!parts.every(x=>names.includes(x)))throw Error('unknown part '+parts)
 return {kind,parts,when:a[4],reconsider:a[5],support:a[6]}
})
const traits=[
 ['constitution','Authored adult body frame. One plan mirrored with distinct elbow poses.','Landmarks in model mm.'],
 ['structure','A changed elbow carries the wrist, digits, insertion and distal paths together.','Rigid span checked. Joint limits open.'],
 ['tissue','Bone, tendon and muscle have separate radii, colours and envelopes.','No compliance or tension solver.'],
 ['pigmentation','No skin layer. Tissue colours distinguish groups.','No inherited complexion inferred.'],
 ['metabolism','Visceral volumes and route placeholders.','No modeled flow, thermal exchange or nutrition.'],
 ['faculties','Digital and orbital regions can be addressed separately.','Reception needs contact and access evidence.'],
 ['capacity','A clear route can coexist with an obstructed hand path.','Check the proposed action separately from arterial clearance.'],
 ['cultivation','The prior writing preference favours an index lead if available.','A recalled authoring choice from Humanji 06. No geometry forces it.'],
 ['accumulation','The smooth middle-finger patch belongs to one contact region.','Persistent story detail. No surface rendered.'],
 ['expression','A raised hand can signal waiting.','Needs intent and a witness. Neither follows from elbow angle.'],
 ['present','Right elbow bend and route setting are live. A damp finger would require its own state.','No forced carryover of wetness between scenes.']
].map(([family,condition,scope])=>({family,condition,scope}))
const record=seal({study:'Humanji 08',names,relations,traits,stats,pick},[{id:'Iva body study',origin:'procedural-fiction',realPersonBasis:false,identifiableOutput:false}])
verifyFiction(record)
writeFileSync('body-sheet.json',JSON.stringify(record,null,2))
const source=['model','draw','audit','ui'].map(k=>readFileSync(k+'.js','utf8')).join('\n')
const html=readFileSync('index','utf8').replace('NOTICE',record.fiction.notice).replace('CODE',()=>source).replace('<details><summary>Drawing','<details><summary>Eleven inherited trait families</summary>'+traits.map(t=>'<p><b>'+t.family+'</b><br>'+t.condition+' '+t.scope+'</p>').join('')+'</details><details><summary>Drawing')
writeFileSync('Humanji-08.html',html)
