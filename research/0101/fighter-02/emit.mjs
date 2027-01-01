import {lib} from './setup.mjs'
import fs from 'node:fs'
const root=process.argv[2]||'/tmp/road2'
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'))
const {fightLevel}=await lib('versus/versus-levels')
const {versusArenaData}=await lib('versus/versus-page')
const {assembleSideStrip}=await lib('era/geocube-side')
const {emitThreeWorld}=await lib('scene/scene-three')
const {withExchanges}=await lib('versus/exchange')
const doc=['a','b','c'].map(id=>read(new URL('../fighter-01/'+id+'/revised.json',import.meta.url)))
const original=read(new URL('../fighter-01/a/first.json',import.meta.url))
const roster=read(root+'/roster.json')
const bodies=Object.fromEntries(roster.filter(r=>r.character).map(r=>[r.character,read(root+'/'+r.character+'.json')]))
const title='Warrior’s Road II'
const m=fightLevel({kind:'place',place:'casablanca'},{roster,register:'western',title,rules:{rounds:1,timer:60}})
const arena=versusArenaData({...m.versus,bodies})
const at=(d,gap)=>({test:{...d.test,gap},control:{...d.control,gap}})
const drills=[
 [[1,0],'Darya · Corner rush',['Wall','Open floor'],at(doc[1],1300)],
 [[0,1],'Serein · Stop the lunge',['Light','Heavy'],doc[0]],
 [[0,2],'Serein · Hold the line',['Heavy','Medium'],at(original,1100)],
 [[2,0],'Vesper · Invite the cross',['Wait','Step in'],at(doc[2],1030)],
 [[1,2],'Darya · Catch Vesper',['Wall','Open floor'],at(doc[1],1300)],
 [[2,1],'Vesper · Bait Darya',['Wait','Step in'],doc[2]],
 [[1,0],'Original · Corner rush',['Wall','Open floor'],doc[1]],
 [[0,2],'Original · Hold the line',['Heavy','Medium'],original],
 [[2,0],'Original · Invite the cross',['Wait','Step in'],doc[2]],
 [[1,2],'Original · Catch Vesper',['Wall','Open floor'],doc[1]],
 [[0,1],'Original · Heavy vs Darya',['Heavy','Medium'],original]
].map(([seats,title,labels,{test,control}])=>({seats,title,labels,test,control}))
const versus=withExchanges(arena,drills)
console.log(versus.exchanges.map(d=>d.lines.map(l=>l.damage.join('/'))))
fs.writeFileSync(root+'/evidence.json',JSON.stringify(versus.exchanges,null,2))
const stage=assembleSideStrip(m,{title})
const html=emitThreeWorld({...stage,title,inline:true,hud:false,chrome:false,pack:true,versus})
console.log(html.length)
fs.writeFileSync(root+'/road.html',html)
