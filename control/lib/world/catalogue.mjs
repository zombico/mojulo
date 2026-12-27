// Plain data shared by the control package, native runtime and offline build.
// The operator boundary stays in control. Only public resident actions go here.
const titles = {
  harbour:'Harbour', reciprocal:'Harbour · Mutual aid', shrine:'Harbour · Benevolent Shrine', pass:'Ember Pass · Mountain sanctuary', tandem:'Willowmere · Two carriers', detour:'Willowmere · The detour', portage:'Willowmere · The supply run', mender:'Willowmere · The apprentice', keeper:'Willowmere · The groundskeeper', rain:'Willowmere · Rain garden', willow:'Willowmere · The tea garden', prime:'Prime · Bellwater', living:'Living settlement',
  school:'River school', wharf:'Wharf · Within reach', ferry:'Ferry watch',
  commons:'Mill commons', market:'Open market', workshop:'Workshop',
  inheritance:'Material inheritance'
}
export const templateNames = Object.freeze(Object.keys(titles))
export const templateOptions = templateNames.map(name =>
  '<option value="'+name+'">'+titles[name]+'</option>').join('')

export const actionFields = Object.freeze({
  walk:['to'], move:['x','y'], reach:['block'], recruit:['block','who'], slide:['block','direction'], review:[], step:['to'], pilot:[], river:['cmd'], learn:['from','skill'],
  collect:['lot'], drop:['lot'], maintain:['at','block'], wait:[], start:['clock'], spin:['limit'], split:['lot'], attend:['who'],
  observe:['who','question'], teach:['from','to','question'], fit:['who','body'],
  ring:['who'], train:['who','from','skill']
})
for(const fields of Object.values(actionFields))Object.freeze(fields)
export const actionNames = Object.freeze(Object.keys(actionFields))
