// Authoring is separate from playing. Preflight every allowed body against
// each law, using only this project's own decision space. No bots at runtime.
import {compose} from './resonance.mjs'
import {streetTrial,candidates,crossingBrief} from './study.mjs'
import {lift,loads,liftBrief,liftSeed} from './tandem.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
const [out,village='Slate']=process.argv.slice(2)
if(!out||!['Slate','Cedar'].includes(village))throw Error('Use node author.mjs OUT [Slate|Cedar]')
mkdirSync(out,{recursive:true})
function write(name,obj){writeFileSync(join(out,name+'.json'),JSON.stringify(obj,null,2)+'\n')}
const project=streetTrial(village)
const brief2={...crossingBrief,ask:'Let me cross at either of these two moments.',want:['safe','safe']}
const data={village,source:'318e041',conditions:[]}
for(const delay of [.6,1.2]){
 const rows=candidates(delay), receipts=rows.map(project.measure)
 // Changing the author's ask can reuse an observation when the world inputs are identical.
 const recall=seed=>receipts[rows.findIndex(r=>JSON.stringify(r)===JSON.stringify(seed))]
 const original=compose(crossingBrief,rows,recall)
 const alternate=compose(brief2,rows,recall)
 if(!original.seed||!alternate.seed)throw Error('Review the measured possibilities before building')
 data.conditions.push({delay,original,alternate:{brief:alternate.brief,seed:alternate.seed}})
}
const cargo=compose(liftBrief,loads,lift)
if(!cargo.seed)throw Error('Review the lift brief before generating a native world')
write('tandem',liftSeed(cargo.seed))
write('decisions',{...data,cargo})
// What the game needs to start. No permission to set outcomes or action times.
write('seed',{village,ask:crossingBrief.ask,
 law:'The cord extinguishes the inn lamp. Only a courier who actually clears the lane before it lights again succeeds. The keeper keeps their commitments.',
 options:data.conditions[0].original.seed})
writeFileSync(join(out,'catapult.txt'),'From the street, what tells a newcomer when the keeper has finished checking the wick? What would they try on a second visit?\n')
console.log(village, data.conditions.map(x=>[x.delay,x.original.seed.body,x.alternate.seed.body]),cargo.seed.kg+' kg')
