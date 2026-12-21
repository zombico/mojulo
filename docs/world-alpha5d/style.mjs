function requireValue(ok, message){
 if(!ok)throw Error('Invalid '+message)
}
function fields(obj,keys){
 requireValue(obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).every(k=>keys.includes(k)),'style fields')
}
function range(x,a,b){
 requireValue(Number.isFinite(x)&&x>=a&&x<=b,'multiplier '+x)
}
function hex(x){requireValue(typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x),'colour')}
export function validate(style){
 fields(style,['shared','game','camera'])
 for(const layer of Object.values(style)){
  fields(layer,['fog','sky','ambient','sun','rules'])
  if('sky'in layer)hex(layer.sky)
  if('fog'in layer)range(layer.fog,.6,1.6)
  for(const k of ['sun','ambient'])if(k in layer)range(layer[k],.5,1.5)
  if('rules'in layer)requireValue(Array.isArray(layer.rules),'rules')
  for(const r of layer.rules??[]){
   fields(r,['sites','actions','beats','color','gain','radius'])
   if('color'in r)hex(r.color)
   if('gain'in r)range(r.gain,.2,1.6)
   if('radius'in r)range(r.radius,.35,2)
   if('beats'in r)requireValue(Array.isArray(r.beats)&&r.beats.every(t=>Number.isInteger(t)&&t>=1&&t<=5),'beats')
   for(const [key,set] of [['sites','KQDJXWHLCRBNVSP'],['actions','FGVT']])
    if(key in r)requireValue(typeof r[key]==='string'&&r[key].length&&[...r[key]].every(c=>set.includes(c)),key)
  }
 }
 return style
}
export function resolveStyle(style,view,beat){
 validate(style)
 requireValue(['game','camera','shared'].includes(view)&&Number.isInteger(beat)&&beat>=1&&beat<=5,'view or beat')
 const base=style.shared??{},branch=view==='shared'?{}:style[view]??{}
 const {rules,...light}={...base,...branch}
 const lamps={}
 for(const r of [...base.rules??[],...branch.rules??[]]){
  if(r.beats&&!r.beats.includes(beat))continue
  const {sites,actions,beats,...paint}=r
  for(const s of sites??'KQDJXWHLCRBNVSP')for(const a of actions??'FGVT')
    lamps[s+a]={...lamps[s+a],...paint}
 }
 return {...light,lamps}
}
