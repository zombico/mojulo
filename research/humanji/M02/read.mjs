import {manifest,people} from './now.mjs'
import {focus} from './core/aggregate.mjs'
const [who='all',changes='{}']=process.argv.slice(2)
const m=manifest(JSON.parse(changes))
if(who==='all')console.log(JSON.stringify(m.views,null,2))
else if(who==='world')console.log(JSON.stringify({conditions:m.s,consequences:m.facts},null,2))
else if(Object.hasOwn(people,who))console.log(JSON.stringify(m.views[who],null,2))
else if(who.startsWith('@'))console.log(JSON.stringify(focus(m.world,m.group,who.slice(1)),null,2))
else throw Error('Use world, all, @entity, or '+Object.keys(people).join(', '))
