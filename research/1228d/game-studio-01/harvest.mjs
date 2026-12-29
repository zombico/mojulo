// Rebuild the small evidence file from a separate 3.3.0 source checkout.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

if(!process.argv[2])throw Error('Pass the path to a trusted 3.3.0 checkout')
const control=pathToFileURL(resolve(process.argv[2],'control')+'/')
assert.equal(JSON.parse(readFileSync(new URL('package.json',control))).version,'3.3.0')
registerHooks({resolve(id,ctx,next){
 if(ctx.parentURL?.startsWith(control.href+'lib/')){
   if(id.startsWith('@/'))id=new URL(id.slice(2),control).href
   if(id.startsWith('.')||id.startsWith('file:')){
     const u=new URL(id,ctx.parentURL)
     if(!existsSync(u)&&existsSync(new URL(u.href+'.js')))id=u.href+'.js'
     if(existsSync(new URL(u.href+'/index.js')))id=u.href+'/index.js'
   }
 }
 return next(id,ctx)
}})
const source=id=>import(new URL('lib/graph/'+id+'.js',control))
const {readQow}=await source('qow/qow')
const {designGeocity}=await source('geocity/design')
const {readWcd}=await source('wcd/wcd')
const {layCastle,castleLaws}=await source('gameworld/metroidvania/castle')
const {vampireSonataCastle}=await source('gameworld/metroidvania/vampire-sonata')
const {solveBox}=await source('gameworld/metroidvania/solve')
const {reachOf}=await source('gameworld/feel/reach')
const {POLE_IDS,poleCard}=await source('gameworld/feel/cards')
const {coursePlan,courseLaws}=await source('gameworld/course')
const {CAMPAIGN_LEVELS}=await source('gameworld/warlords-campaign')
const {sneakRoutes}=await source('gameworld/stealth-routes')
const {checkpoint,heights}=await import('./checkpoint.mjs')
const lost=rows=>rows.filter(r=>!r.holds).map(r=>r.law??r.id)

// Start with qow.test.js's Lakeshore fixture. Give it actual objective sites.
const map={geocity:{metro:{from:'lakeshore',rings:{core:350,frame:700}},extent:[1800,1500],water:{sides:['s'],depth:200},core:[.5,.2]},seed:2}
const quests=[{id:'landing',kind:'main',at:'B4'},{id:'market',at:'C2'}]
const city=readQow({map,quests})
assert.deepEqual(lost(city.laws),[])
const lock=region=>lost(readQow({map,quests,locks:[{region,gate:{power:'ferry'}}]}).laws)
const blocks=designGeocity(map.geocity,{seed:map.seed}).regions.flatMap(r=>r.blocks.map(b=>b.rect.map(Math.round)))
const fortress={core:'vault',spaces:{pier:{kind:'outer',depth:0},yard:{kind:'inner',depth:1},vault:{kind:'inner',depth:2}},
 doors:[{from:'pier',to:'yard',via:'door',gate:{clearance:1}},{from:'yard',to:'vault',via:'door',gate:{clearance:2}}]}
const inspect=w=>{const r=readWcd(w);return {path:r.path,lost:lost(r.laws),look:r.laws.find(x=>x.law==='distinct').says}}
const bypass=structuredClone(fortress)
bypass.doors.push({from:'pier',to:'vault',via:'door'})
const reversed=structuredClone(fortress)
reversed.doors.push({from:'vault',to:'pier',via:'door'})
const exitOnly=structuredClone(reversed)
exitOnly.doors.at(-1).oneWay=true
const castle=late=>{
 const spec=vampireSonataCastle()
 if(late){delete spec.boxes[0].rings[0].finds;spec.boxes[2].rings[1].finds='second-leap'}
 const C=layCastle(spec),s=solveBox(C)
 return {rooms:C.rooms.length,reached:s.reached.length,done:s.done,wayIn:s.wayIn,wayBack:s.wayBack,lost:lost(castleLaws(C))}
}
const plans=POLE_IDS.filter(id=>poleCard(id).air?.jumps>0)
 .map(pole=>{const R=reachOf({pole,takes:true});return {pole,R}}).sort((a,b)=>a.R.moves.run.long-b.R.moves.run.long)
const courses=[plans[0],plans.at(-1)].map(({pole,R},i)=>{
 const p=coursePlan(R,{teach:'basic',verticality:'flat',length:120})
 return {pole,run:R.moves.run.long,gaps:p.gaps.length,widest:Math.max(...p.gaps.map(g=>g.w)),lost:lost(courseLaws(p,R)),otherLost:lost(courseLaws(p,i?plans[0].R:plans.at(-1).R))}
})
const survey={city,blocks,lockMain:lock('B4'),lockSide:lock('C2'),fortress:[fortress,bypass,reversed,exitOnly].map(inspect),
 castle:[castle(false),castle(true)],courses,campaign:CAMPAIGN_LEVELS.map(([id])=>id),lanes:heights.map(h=>checkpoint(sneakRoutes,h))}
const data=JSON.stringify(survey)
if(process.argv[3])writeFileSync(process.argv[3],data+'\n',{flag:'wx'})
else assert.deepEqual(JSON.parse(data),JSON.parse(readFileSync(new URL('study.json',import.meta.url))))
console.log(JSON.stringify({...survey,city:city.regions.length,blocks:blocks.length,lanes:survey.lanes.map(x=>x.seconds)},null,1))
