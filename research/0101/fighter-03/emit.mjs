import {lib} from '../fighter-02/setup.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const source=process.argv[2]||'/tmp/road2'
const out=process.argv[3]||'/tmp/road3'
mkdirSync(out,{recursive:true})
const read=f=>JSON.parse(readFileSync(source+'/'+f+'.json'))
const {fightLevel}=await lib('versus/versus-levels')
const {versusArenaData}=await lib('versus/versus-page')
const {assembleSideStrip}=await lib('era/geocube-side')
const {emitThreeWorld}=await lib('scene/scene-three')
const {withFightFormats}=await lib('versus/versus-format')
const roster=read('roster')
const bodies=Object.fromEntries(roster.map(r=>[r.character,read(r.character)]))
const title='Warrior’s Road II'
const level=fightLevel({kind:'place',place:'rome'},{roster,register:'western',title})
const arena=versusArenaData({...level.versus,bodies})
const versus=withFightFormats(arena)
const stage=assembleSideStrip(level,{title})
const html=emitThreeWorld({...stage,title,inline:true,hud:false,chrome:false,pack:true,versus})
writeFileSync(out+'/Warriors-Road-II-Formats.html',html)
console.log(versus.formats.builds.length,html.length)
