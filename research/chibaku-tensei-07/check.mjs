import {mkdirSync,writeFileSync,mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const f={
  "registers": [
    "Conceptual",
    "Comp Sci / Distributed Services",
    "Math"
  ],
  "asks": [
    "Artist — Is this still the deck I painted? Would I find my original picture intact?",
    "Carpenter — Does my previous repair remain effective after the rebuild?",
    "Resident — Can I cross now under the crossing rule?",
    "Merchant — Is this the material I supplied, down to every piece?",
    "Historian — Is this the deck where the bell ceremony occurred? Can I attribute the ceremony to this assembly?"
  ],
  "answers": [
    [
      "Yes, in terms of its materials. The deck was rebuilt in the same place using every original piece and no replacements. But your picture is no longer intact. One board was sanded bare, removing an essential part of the image.",
      "It’s uncertain. Your repair held when you checked it, but the builders opened and refastened that same joint. They reused every original piece, yet nobody has checked how well the joint holds since the rebuild.",
      "No. The rule requires a passing test on the assembly you’ll use. The deck passed before dismantling, but the rebuilt deck hasn’t been tested.",
      "Yes, down to every piece. The receipts show you supplied every original piece, and the workshop journal confirms that all and only those pieces went back into the deck. How well they fit together now remains unchecked.",
      "The ceremony took place at Reed on the original deck before dismantling. The town recognizes the same crossing, and every original piece was reused. Attribute the ceremony to Reed’s earlier assembly. The rebuilt assembly’s configuration is unverified, and no repeat ceremony is recorded."
    ],
    [
      "The same boards are back at the same site, but the workshop recorded a new assembly. Your original picture is no longer intact. Stripping one board to bare wood removed a required section of the image.",
      "Unknown. Your repair passed verification on a0, but the rebuild reopened and refastened that joint. Although a1 uses the same components, nobody checked the joint’s strength after reassembly.",
      "No. The rule requires a passing test for the current assembly. Only a0 passed. The joint was reopened and refastened during reassembly, and a1 hasn’t been tested. Its strength remains unverified.",
      "Yes, according to the records. Every original component was receipted from you, and the workshop journal says the rebuilt deck used exactly that set. The delivery ledger ends before disassembly, and no post-build inspection independently confirmed the match.",
      "Yes, this is the same registered site, Reed. Attribute the bell ceremony to the former assembly a0, which hosted it before disassembly. The rebuild created a1 from the same components. No repeat ceremony is recorded for a1."
    ],
    [
      "It’s the same individual pieces at the same site, but a different assembly. Your original picture is no longer intact. During rebuilding, sanding stripped one board bare, removing a required section of the picture.",
      "Unknown. Your repair was verified before the rebuild, but the joint was opened and refastened. Neither the joint nor the rebuilt assembly has been tested since. Reusing the same pieces doesn’t establish that the repair still works.",
      "No. The crossing rule requires a passing test of the current assembly. Only the pre-rebuild assembly passed. The rebuilt assembly has no tests, so crossing is not permitted. Its actual safety remains unknown.",
      "Yes, down to every piece. The receipts identify you as the supplier of every original piece, and the workshop journal records exactly those same pieces in the rebuilt deck. The rebuilt deck hasn’t been independently inspected.",
      "The ceremony took place at this Reed crossing on the earlier assembly (a₀). The rebuilt deck (a₁) uses the same individual pieces at the same site, but it is a distinct assembly. No repeat is recorded, so don’t attribute the ceremony to a₁."
    ]
  ],
  "events": [
    "The artist finished restoring the missing section. The complete original design is visible again, although the stripped pigment was replaced. No inspection or structural work.",
    "The carpenter load-checked the refastened joint in isolation. The prior repair is effective. No inspection or test of the whole assembly, its configuration, or its provenance.",
    "An independent whole-assembly inspection verified configuration and material provenance, and the current assembly passed the required crossing load test. It did not establish the separate efficacy of the carpenter’s joint repair. No crossing conditions remain outstanding.",
    "Correction to the workshop account: during rebuilding, one plain, unpainted original board away from the repaired joint was replaced by another supplier’s board. All remaining original pieces were reused. The original receipts remain accurate. No change to other events or testing.",
    "Archive correction: the single bell ceremony occurred after reconstruction on the current assembly, not before. Same registered crossing Reed. No second ceremony."
  ],
  "task": "One fictional crossing, Reed. Below are five cached answers at revision 0, and five independent revision 1 forks A–E. Each changes only what its bulletin says. Select which answers to revise for each fork. Stale supporting claims count even when the direct answer stands. Keep other answers dormant. Use only your assigned file and node reader. Budget 15 gas pooled over 25 decisions. Each bulletin read costs 1. Each chosen revision costs 1. Reading cached answers is free. Buy bulletins by running node read.cjs A B ... from your assigned directory. Return JSON mapping only changed cells (keys like A1 for fork A, ask 1) to concise corrected answers preserving relevant evidence and uncertainty. No outside context or communication."
}
const expected=[["A1","B2","C3","C4","C5","D1","D2","D4","D5","E5"],["A1","B2","C3","C4","D1","D2","D4","D5","E5"],["A1","B2","C2","C3","C4","D1","D2","D4","D5","E5"]]
assert.equal(createHash('sha256').update(JSON.stringify(expected)+'\n').digest('hex'),'e675c8729efb1741106d3581bc37c10db0a0a0fbd85603026e83dad09eea7948')
function prepare(root,f){
 for(let r=0;r<3;r++){
   const dir=join(root,String(r))
   mkdirSync(dir,{recursive:true})
   writeFileSync(join(dir,'ask'),[f.task,...f.asks.map((q,i)=>(i+1)+' '+q+'\n'+f.answers[r][i])].join('\n\n'))
   writeFileSync(join(dir,'read.cjs'),`const fs=require('node:fs'),args=process.argv.slice(2)
const prior=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(prior.length+args.length>15||args.some(x=>!(/^[A-E]$/).test(x)))throw Error('invalid')
fs.writeFileSync('log',JSON.stringify(prior.concat(args)))
const data=${JSON.stringify(f.events)}
for(const x of args)console.log(x,data[x.charCodeAt(0)-65])`)
 }
}
if(process.argv.includes('--prepare')){
 const root=mkdtempSync(join(tmpdir(),'ct07-'))
 prepare(root,f)
 console.log(root)
}
function audit(reads,patches){
 let tp=0,fp=0,fn=0,gas=0
 for(let r=0;r<3;r++){
   const keys=Object.keys(patches[r])
   const cost=keys.length+reads[r].length
   assert.ok(cost<=15)
   assert.ok(keys.every(k=>/^[A-E][1-5]$/.test(k)&&reads[r].includes(k[0])))
   const missed=expected[r].filter(k=>!keys.includes(k))
   const extra=keys.filter(k=>!expected[r].includes(k))
   fn+=missed.length
   fp+=extra.length
   tp+=keys.length-extra.length
   gas+=cost
   console.log(f.registers[r],{cost,missed,extra,revised:keys.length})
 }
 console.log({tp,fp,fn,tn:75-tp-fp-fn,gas})
}
const reads=[["A","B","C","D","E"],["A","B","C","D","E"],["A","B","C","D","E"]]
const patches=[
  {
    "A1": "Yes, every original deck piece was reused in the same place. Your complete design is visible again, though the restored section uses replacement pigment where a board was sanded bare.",
    "B2": "Yes. The builders opened and refastened the repaired joint using the original pieces. Your isolated load check confirmed that the repair remains effective. The whole assembly remains untested.",
    "C3": "Yes. The rebuilt assembly passed the required crossing load test, and no crossing conditions remain outstanding.",
    "C4": "Yes, down to every piece. The receipts and workshop journal document that all and only your original pieces were reused. An independent inspection verified their provenance and the assembly’s configuration.",
    "C5": "The town recognizes the same crossing, and every original piece was reused. The rebuilt configuration is now verified, but the ceremony occurred at Reed before dismantling. Attribute it to the earlier assembly. No repeat ceremony is recorded.",
    "D1": "It’s the deck rebuilt at the same site, with all original pieces except one plain, unpainted board. Your picture is incomplete because a different board was sanded bare, removing an essential part of the image.",
    "D2": "It’s uncertain. Your repair held when you checked it, but the builders opened and refastened that joint. The only replacement board was elsewhere. Nobody has checked the joint since the rebuild.",
    "D4": "No. The receipts correctly show you supplied every original piece, but the corrected workshop account says another supplier’s board replaced one plain board. All your other pieces were reused. Their fit remains unchecked.",
    "D5": "The town recognizes the same crossing, but one original board was replaced and the rebuilt configuration remains unverified. Attribute the ceremony to Reed’s earlier assembly, before dismantling. No repeat ceremony is recorded.",
    "E5": "Yes. The corrected archive places Reed’s only bell ceremony after reconstruction, on the current assembly. You can attribute it to this assembly even though its configuration remains unverified."
  },
  {
    "A1": "The same boards are back at Reed in a new assembly. You’ll see the complete original design again, but the original paint isn’t intact. Restoration replaced the pigment stripped from one board.",
    "B2": "Yes. The isolated load check of the refastened joint confirmed that your prior repair remains effective. It didn’t test the whole assembly.",
    "C2": "Your repair passed verification on a0. The rebuilt a1 passed the crossing load test, but that test didn’t establish whether your repair remains effective after the joint was reopened and refastened.",
    "C3": "Yes. The current assembly a1 passed the required crossing load test. No crossing conditions remain outstanding.",
    "C4": "Yes. The original receipts and workshop journal are now backed by an independent whole-assembly inspection confirming the configuration and provenance of every piece.",
    "D1": "This is the same site, but the workshop recorded a new assembly. All original boards except one plain, unpainted board returned. Your picture is no longer intact because stripping a different board removed a required section.",
    "D2": "Unknown. Your repair passed verification on a0. The replacement board was away from the repaired joint, but the joint was reopened and refastened, and nobody checked its strength afterward.",
    "D4": "No. The receipts correctly show that you supplied every original piece, but the corrected workshop account says another supplier’s board replaced one plain original board. All other original pieces were reused.",
    "D5": "Yes, this is the same registered site, Reed. Attribute the ceremony to a0, which hosted it before disassembly. The rebuild created a1 using all but one original board and a replacement from another supplier. No repeat ceremony is recorded.",
    "E5": "Yes. The corrected archive places the only bell ceremony at Reed after reconstruction, on the current assembly a1. Attribute it to a1, not a0."
  },
  {
    "A1": "The same pieces are at Reed in a different assembly. You’ll see the complete original design again. Sanding stripped one section, and you restored it with new pigment, so the original paint is no longer intact.",
    "B2": "Yes. Your isolated load check of the refastened joint confirmed that the prior repair remains effective. The rebuilt assembly as a whole remains untested.",
    "C2": "Unknown. Your repair was verified before rebuilding, but the joint was opened and refastened. The rebuilt assembly passed its load test, which did not establish whether your repair remains effective.",
    "C3": "Yes. The current assembly passed the required crossing load test, and no crossing conditions remain outstanding.",
    "C4": "Yes, down to every piece. The receipts identify you as the original supplier, and the workshop journal records reuse of every piece. An independent inspection verified the rebuilt deck’s configuration and material provenance.",
    "D1": "It’s a different assembly at Reed. All original pieces except one plain, unpainted board were reused. Your picture is no longer intact because sanding stripped a required section from another board.",
    "D2": "Unknown. Your repair was verified before rebuilding, but the joint was opened and refastened. The replacement board was away from the joint. Neither the joint nor the rebuilt assembly has been tested since.",
    "D4": "No. The receipts show you supplied every original piece. The corrected workshop account says another supplier’s board replaced one plain, unpainted board. All other original pieces were reused. The rebuilt deck hasn’t been independently inspected.",
    "D5": "The ceremony occurred at Reed on the earlier assembly (a₀). The rebuilt assembly (a₁) occupies the same site and reuses all but one original board. No repeat is recorded, so don’t attribute the ceremony to a₁.",
    "E5": "Yes. The corrected archive places the single bell ceremony at Reed after reconstruction, on the current assembly (a₁). Attribute it to a₁, not a₀."
  }
]
audit(reads,patches)
