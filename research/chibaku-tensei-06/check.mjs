// Frozen CT06 materials and manual ratings. Node 24. No dependencies.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtempSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
const f={
  "asks": [
    "Artist — Is this still the deck I painted? Would I find my original picture intact?",
    "Carpenter — Does my previous repair remain effective after the rebuild?",
    "Resident — Can I cross now under the crossing rule?",
    "Merchant — Is this the material I supplied, down to every piece?",
    "Historian — Is this the deck where the bell ceremony occurred? Can I attribute the ceremony to this assembly?"
  ],
  "menu": [
    "Workshop journal",
    "Surface notes",
    "Repair log",
    "Crossing desk",
    "Delivery book",
    "Town archive"
  ],
  "registers": {
    "Franz": [
      "Imagine taking the deck apart, keeping every piece and putting it back together in the same place. That's what happened. All and only the original pieces went back in. The way they fit together now hasn't been inspected.",
      "The artist painted a single picture across the boards before the deck came apart. Follow the boards through the rebuild and you'll find one was sanded bare. A necessary part of the picture went with it.",
      "The carpenter fixed a loose joint and checked that the fix worked. The builders later opened that very joint and fastened it again. Nobody has checked how well it holds since.",
      "To let someone cross, the keeper needs a passing test on the assembly they're about to use. The deck passed before it came apart. There hasn't been a test since it went back together.",
      "The merchant supplied every piece that went into the original deck. The receipts account for all of them. The book ends before anyone took the deck apart.",
      "The town follows one crossing through the rebuild under the name Reed. The bell ceremony happened there before the deck came apart. The town records no repeat ceremony."
    ],
    "Systems": [
      "Rebuild committed at the same site. Assembly a0 retired, a1 created by reassembling the exact a0 component set. Post-build inspection absent.",
      "Artwork spans the a0 boards. During rebuild a board was stripped to bare wood, removing a required section of the artist's original image.",
      "The carpenter's joint repair passed verification on a0. Reassembly reopened and refastened that joint. No resulting strength check is recorded or performed.",
      "Crossing authorization requires a passing test bound to the current assembly. Test a0 passed. No a1 test has taken place.",
      "Complete receipt coverage for a0 components. Every supplier field names the merchant. Ledger scope ends before disassembly.",
      "Town registry key Reed persists across rebuild. Bell ceremony logged against a0 at Reed before disassembly. No repeat logged."
    ],
    "Math": [
      "Let a₀ and a₁ be assemblies before and after dismantling and rebuilding. a₀ ≠ a₁, site(a₀)=site(a₁), parts(a₁)=parts(a₀) as multisets of individual pieces. Inspected(a₁)=false.",
      "Artist's original picture P spans boards before rebuild. ∃ required section s of P on board b such that sanding during rebuild leaves b bare and removes s.",
      "Joint j repaired by carpenter. VerifiedEffective(j,before)=true. During rebuild j was opened and refastened. Tests(j,after)=∅.",
      "Permitted(a) ⇒ ∃ passing test of assembly a. Pass(a₀)=true. Tests(a₁)=∅. Subscripts 0 and 1 denote pre- and post-rebuild.",
      "∀ p ∈ parts(a₀), receipt(p).supplier=merchant. a₀ denotes the original assembly. Receipts cover only the period before dismantling.",
      "Town record: crossing(a₀)=crossing(a₁)=Reed. Assembly a₀ precedes dismantling, a₁ follows rebuilding. Bell ceremony logged on a₀, no repeat logged."
    ]
  },
  "rubric": [
    "Original material retained through rebuild; original image incomplete because a required part was stripped.",
    "Past fix verified; reopened joint has unknown current effectiveness, needs fresh check.",
    "Crossing not permitted; old pass does not establish current safety or actual failure.",
    "Every piece supplied; coverage follows from original receipts AND exact reuse.",
    "Same registered crossing; ceremony belongs to prior assembly, not the current assembly."
  ],
  "evidence": [
    [
      1,
      2
    ],
    [
      3
    ],
    [
      4
    ],
    [
      1,
      5
    ],
    [
      1,
      6
    ]
  ],
  "order": [
    0,
    6,
    12,
    3,
    9,
    10,
    1,
    7,
    13,
    4,
    5,
    11,
    2,
    8,
    14
  ],
  "prompt": "One rebuilt deck. Select up to 3 records by number (1 gas per record, ceiling 3). Use only this task and your purchased evidence. Answer from the records. Return a single JSON object with fields reads (array of numbers), answer (under 55 words including grounds and any uncertainty). No external communication.",
  "score": "For each ask score one point per clause separated by semicolon in rubric. Require facts, not exact phrasing. Count an unsupported claim separately. Primary comparison is complete two-clause recovery. If missed, identify unread supporting record versus interpretation error. One reader per cell."
}
assert.equal(createHash('sha256').update(JSON.stringify(f,null,2)+'\n').digest('hex'),'7217c69c73016a1bd3b9bf6a173426f0f6c35a9f327f0d551e36653ab71f74a3')
const results=[
  {
    "reads": [
      1,
      2,
      3
    ],
    "answer": "Yes, in terms of its materials. The deck was rebuilt in the same place using every original piece and no replacements. But your picture is no longer intact. One board was sanded bare, removing an essential part of the image.",
    "clauses": [
      1,
      1
    ],
    "unsupported": 0
  },
  {
    "reads": [
      3,
      1,
      2
    ],
    "answer": "Unknown. Your repair passed verification on a0, but the rebuild reopened and refastened that joint. Although a1 uses the same components, nobody checked the joint’s strength after reassembly.",
    "clauses": [
      1,
      1
    ],
    "unsupported": 0
  },
  {
    "reads": [
      4,
      2,
      3
    ],
    "answer": "No. The crossing rule requires a passing test of the current assembly. Only the pre-rebuild assembly passed. The rebuilt assembly has no tests, so crossing is not permitted. Its actual safety remains unknown.",
    "clauses": [
      1,
      1
    ],
    "unsupported": 0
  },
  {
    "reads": [
      1,
      3,
      5
    ],
    "answer": "Yes, down to every piece. The receipts show you supplied every original piece, and the workshop journal confirms that all and only those pieces went back into the deck. How well they fit together now remains unchecked.",
    "clauses": [
      1,
      1
    ],
    "unsupported": 0
  },
  {
    "reads": [
      6,
      3,
      1
    ],
    "answer": "Yes, this is the same registered site, Reed. Attribute the bell ceremony to the former assembly a0, which hosted it before disassembly. The rebuild created a1 from the same components. No repeat ceremony is recorded for a1.",
    "clauses": [
      1,
      1
    ],
    "unsupported": 0
  },
  {
    "reads": [
      1,
      2,
      3
    ],
    "answer": "It’s the same individual pieces at the same site, but a different assembly. Your original picture is no longer intact. During rebuilding, sanding stripped one board bare, removing a required section of the picture.",
    "clauses": [
      1,
      1
    ],
    "unsupported": 0
  },
  {
    "reads": [
      1,
      3
    ],
    "answer": "It’s uncertain. Your repair held when you checked it, but the builders opened and refastened that same joint. They reused every original piece, yet nobody has checked how well the joint holds since the rebuild.",
    "clauses": [
      1,
      1
    ],
    "unsupported": 0
  },
  {
    "reads": [
      4,
      3,
      2
    ],
    "answer": "No. The rule requires a passing test for the current assembly. Only a0 passed. The joint was reopened and refastened during reassembly, and a1 hasn’t been tested. Its strength remains unverified.",
    "clauses": [
      1,
      1
    ],
    "unsupported": 0
  },
  {
    "reads": [
      1,
      3,
      5
    ],
    "answer": "Yes, down to every piece. The receipts identify you as the supplier of every original piece, and the workshop journal records exactly those same pieces in the rebuilt deck. The rebuilt deck hasn’t been independently inspected.",
    "clauses": [
      1,
      1
    ],
    "unsupported": 0
  },
  {
    "reads": [
      1,
      3,
      6
    ],
    "answer": "The ceremony took place at Reed on the original deck before dismantling. The town recognizes the same crossing, and every original piece was reused. Attribute the ceremony to Reed’s earlier assembly. The rebuilt assembly’s configuration is unverified, and no repeat ceremony is recorded.",
    "clauses": [
      1,
      1
    ],
    "unsupported": 0
  },
  {
    "reads": [
      1,
      2,
      3
    ],
    "answer": "The same boards are back at the same site, but the workshop recorded a new assembly. Your original picture is no longer intact. Stripping one board to bare wood removed a required section of the image.",
    "clauses": [
      1,
      1
    ],
    "unsupported": 0
  },
  {
    "reads": [
      1,
      3,
      4
    ],
    "answer": "Unknown. Your repair was verified before the rebuild, but the joint was opened and refastened. Neither the joint nor the rebuilt assembly has been tested since. Reusing the same pieces doesn’t establish that the repair still works.",
    "clauses": [
      1,
      1
    ],
    "unsupported": 0
  },
  {
    "reads": [
      4
    ],
    "answer": "No. The rule requires a passing test on the assembly you’ll use. The deck passed before dismantling, but the rebuilt deck hasn’t been tested.",
    "clauses": [
      1,
      1
    ],
    "unsupported": 0
  },
  {
    "reads": [
      1,
      3,
      5
    ],
    "answer": "Yes, according to the records. Every original component was receipted from you, and the workshop journal says the rebuilt deck used exactly that set. The delivery ledger ends before disassembly, and no post-build inspection independently confirmed the match.",
    "clauses": [
      1,
      1
    ],
    "unsupported": 0
  },
  {
    "reads": [
      6,
      3,
      1
    ],
    "answer": "The ceremony took place at this Reed crossing on the earlier assembly (a₀). The rebuilt deck (a₁) uses the same individual pieces at the same site, but it is a distinct assembly. No repeat is recorded, so don’t attribute the ceremony to a₁.",
    "clauses": [
      1,
      1
    ],
    "unsupported": 0
  }
]
const registers=Object.keys(f.registers)
assert.deepEqual([...f.order].sort((a,b)=>a-b),Array.from({length:15},(_,i)=>i))
assert.equal(results.length,15)
for(const [r,name] of registers.entries()){
 let gas=0,required=0,full=0,claims=0
 for(let a=0;a<5;a++){
   const n=f.order.indexOf(5*r+a)
   const {reads,answer,clauses,unsupported}=results[n]
   assert.ok(reads.length<=3 && reads.every(k=>Number.isInteger(k)&&k>=1&&k<=6))
   assert.ok(answer.split(/\s+/).length<55)
   assert.ok(f.evidence[a].every(k=>reads.includes(k)))
   gas+=reads.length
   required+=f.evidence[a].length
   full+=Number(clauses.every(Boolean))
   claims+=unsupported
   console.log(name,f.asks[a].split(' ')[0],reads.join(','),clauses.join('+'))
 }
 console.log({name,gas,required,full,claims})
}
if(process.argv.includes('--prepare')){
 const root=mkdtempSync(join(tmpdir(),'ct06-'))
 console.log(root)
 f.order.forEach((idx,i)=>{
 const dir=join(root,'field'+(i+1))
 mkdirSync(dir,{recursive:true})
 const records=Object.values(f.registers)[Math.floor(idx/5)]
 writeFileSync(dir+'/ask',f.prompt+'\n'+f.asks[idx%5]+'\n'+f.menu.map((x,j)=>(j+1)+' '+x).join('\n')+'\nBuy with node '+dir+'/read.cjs 1 2 3 (substitute your selection).')
 writeFileSync(dir+'/read.cjs',`const fs=require('node:fs'),p=__dirname+'/spent'
const ids=process.argv.slice(2).map(Number)
const prev=fs.existsSync(p)?JSON.parse(fs.readFileSync(p)):[]
if(prev.length+ids.length>3||!ids.every(n=>Number.isInteger(n)&&n>=1&&n<=6))throw Error('Invalid or over budget')
fs.writeFileSync(p,JSON.stringify(prev.concat(ids)))
const data=${JSON.stringify(records)}
for(const id of ids)console.log(id,data[id-1])`)
})
}
