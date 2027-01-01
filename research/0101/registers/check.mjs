import assert from 'node:assert/strict'
import {coreTruth,depths,explanation,requestedStyle} from '../../../control/lib/mcp/explanation.js'
import {machineGuide} from '../../../control/lib/mcp/machine-guide.js'

let count=0
for(const register of ['plain','mixed','mojulo','math','creative']){
  for(const disclosure of ['terse','reflective','pedagogical']){
    for(const depth of depths){
      const line=explanation({depth,path:'simulation',context:'For a player'},{register,disclosure})
      assert.equal(line.includes(coreTruth),depth==='core')
      assert.equal(line.includes('Math ·'),register==='math')
      assert.equal(line.includes('Creative ·'),register==='creative')
      assert(line.includes('what the player can do'))
      if(register==='creative')assert(line.includes('imagined scenes as proposals'))
      assert(!/undefined|NaN/.test(line))
      count++
    }
  }
}
for (const [context,expected] of [
  ['Show the math','math'],['Use mathematical notation','math'],['Derive the equation','math'],
  ['Use the creative register','creative'],['Focus on the composition','creative'],
  ['Do not use the creative register',undefined],['I am an artist',undefined],
  ['I teach math',undefined],['For researchers',undefined],['No equations',undefined],
  ['Show the math. Focus on the composition.',undefined]
])assert.equal(requestedStyle({context}).register,expected,context)
const guide = machineGuide('simulation',()=>({pack:'pack_plan',schema:{}}))
assert(!/Mathematical register|Creative register|Q\(t\)/.test(guide))
console.log(count,'register, narration and depth combinations passed')
