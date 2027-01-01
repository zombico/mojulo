import {lib} from '../fighter-02/setup.mjs'
import {yard,source,roster,title,foes} from '../brawl-01/street.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {market} from '../brawl-01/market.mjs'
const out=process.argv[2]||'/tmp/b02'
const {emitThreeWorld}=await lib('scene/scene-three')
const read=(d,id)=>JSON.parse(readFileSync(d+'/'+id+'.json'))
const bodies=Object.fromEntries(roster.map(r=>[r.character,read(source,r.character)]))
for(const name of foes)bodies[name]=read(process.env.B01||'/tmp/b01',name)
const contacts=read(out,'contacts')
contacts.skins=foes.map(character=>({character}))
contacts.title=title
const brawl={...yard,bodies,contacts}
const html=emitThreeWorld({...market(),title,brawl,inline:true,hud:false,chrome:false,pack:true})
writeFileSync(out+'/Market-Street-Crowds.html',html)
console.log(html.length)
