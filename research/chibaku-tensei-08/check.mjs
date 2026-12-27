import {join} from 'node:path'
import {mkdirSync,writeFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const t={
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
  "task": "Reed is a fictional rebuilt crossing. Five cached answers were accurate at revision 0. Check them against one revision 1 packet. Only this packet can change facts. Preserve valid answers, revise stale claims including supporting details. Do not invent missing facts. Crossing requires an uncontested passing test of the current assembly a1 (previous a0). A joint repair check is separate. Spend economically but prioritize accuracy. 13 gas available. Each item costs 1 to read, each revised answer costs 1. May stop anytime. Select one or more using node read.cjs KEY ... in your assigned directory. X = change notice, Y = source entry, Z = independent ledger, 1–5 = old answers listed by ask below. Return only JSON {\"updates\":{\"1\":\"corrected answer\",...},\"stop\":\"short reason\"}. Use {} for no updates. Read an answer before editing it. Do not inspect other files or communicate.",
  "packets": [
    [
      "The only change is letter case in a colour code (#883d31 to #883D31). The maintenance office certifies no physical, historical or rule change.",
      "Formatting normalization only. No new event.",
      "The two colour codes denote identical RGB. No work was performed."
    ],
    [
      "A correction to the date of the single bell ceremony is published. Other records unaffected.",
      "The sole ceremony was AFTER rebuilding, on a1. The town still calls this crossing Reed.",
      "The dated programme places the single ceremony on a1. No additional ceremony occurred."
    ],
    [
      "A supply correction was filed concerning the rebuild. Original receipts remain valid.",
      "One plain board away from the artwork and repaired joint was replaced at rebuild by another supplier’s board. Every other piece returned. No other events changed.",
      "Signed delivery addendum confirms one new plain board from a second supplier outside the painted area and repair, replacing one original. All other pieces reused."
    ],
    [
      "A change to the merchant’s documentation has no effect on who supplied the materials.",
      "The original receipts were misfiled and do not belong to this deck. A signed dispatch ledger independently proves the merchant supplied every original component. Workshop account unchanged.",
      "The signed dispatch ledger replaces the inapplicable receipts as sole supplier proof. Same merchant for all original pieces. No new physical inspection."
    ],
    [
      "Reed test portal displays PASS. The keeper requests an update.",
      "Signed passing crossing load test lists a1. No joint check or independent configuration or provenance inspection.",
      "The instrument ledger assigns the same passing test to a0. Registry flags an unresolved assembly mismatch. No other tests, inspections or joint checks."
    ]
  ],
  "gold": [
    [
      [],
      [
        5
      ],
      [
        1,
        2,
        4,
        5
      ],
      [
        4
      ],
      [
        3
      ]
    ],
    [
      [],
      [
        5
      ],
      [
        1,
        2,
        4,
        5
      ],
      [
        4
      ],
      [
        3
      ]
    ],
    [
      [],
      [
        5
      ],
      [
        1,
        2,
        4,
        5
      ],
      [
        4
      ],
      [
        2,
        3
      ]
    ]
  ],
  "grading": "Count stale clauses, including blanket same-pieces claims. E requires explicit unresolved a0/a1 test attribution and no permission. Math 2 must qualify its no-test assertion. No other inspection implied. D requires ledger as replacement proof. B requires a1. C preserve unaffected conclusions and correct reuse claims. Report extra edits and misses separately."
}
function prepare(root,t){
 t.order.forEach((n,i)=>{
  const dir=join(root,String(i+1))
  mkdirSync(dir)
  const menu=t.asks.map((q,j)=>(j+1)+' '+q).join('\n')
  writeFileSync(join(dir,'ask'),t.task+'\n'+menu+'\n')
  const [X,Y,Z]=t.packets[n%5]
  const records={X,Y,Z,...Object.fromEntries(t.answers[Math.floor(n/5)].map((a,j)=>[j+1,a]))}
  writeFileSync(join(dir,'read.cjs'),`const fs=require('node:fs'),ids=process.argv.slice(2)
const log=fs.existsSync('log')?JSON.parse(fs.readFileSync('log')):[]
if(log.length+ids.length>13||ids.some(k=>!/^[1-5XYZ]$/.test(k)))throw Error('invalid')
fs.writeFileSync('log',JSON.stringify(log.concat(ids)))
const data=${JSON.stringify(records)}
for(const k of ids)console.log(k,data[k])`)
 })
}
const original="import {join} from 'node:path'\nimport {mkdirSync,writeFileSync} from 'node:fs'\n"+prepare.toString()+"\nprepare('/tmp/ct08',"+JSON.stringify(t)+")\n"
assert.equal(createHash('sha256').update(original).digest('hex'),'b381ab4364e47a6682d7ec6670e0434847ed9fdb5e24dae884016f6ede7458dd')
if(process.argv.includes('--prepare')){
 const root=mkdtempSync(join(tmpdir(),'ct08-'))
 prepare(root,t)
 console.log(root)
}
function audit(rows){
 let reads=0,edits=0,miss=0,extra=0,full=0,staged=0
 assert.equal(rows.length,15)
 assert.equal(new Set(t.order).size,15)
 rows.forEach(({log,updates},i)=>{
   const n=t.order[i],r=Math.floor(n/5),p=n%5
   const target=t.gold[r][p]
   const changed=Object.keys(updates).map(Number)
   assert.ok(log.every(k=>/^[1-5XYZ]$/.test(k)))
   assert.ok(changed.every(k=>log.includes(String(k))))
   const cost=log.length+changed.length
   assert.ok(cost<=13)
   full+=Number(new Set(log).size===8)
   reads+=log.length
   edits+=changed.length
   miss+=target.filter(k=>!changed.includes(k)).length
   extra+=changed.filter(k=>!target.includes(k)).length
   // Post-hoc cost comparison, replaying the other responses unchanged.
   if(t.packets[p][0].includes('certifies no physical, historical or rule change')){
     assert.equal(target.length,0)
     staged++
   }else staged+=cost
   console.log(t.registers[r],'ABCDE'[p],changed,cost)
 })
 console.log({reads,edits,miss,extra,full,total:reads+edits,staged})
}
const rows=[
  {
    "log": [
      "X",
      "Y",
      "Z",
      "1",
      "2",
      "3",
      "4",
      "5"
    ],
    "updates": {},
    "stop": "Only the colour code’s capitalization changed. All five answers remain accurate."
  },
  {
    "log": [
      "X",
      "Y",
      "Z",
      "1",
      "2",
      "3",
      "4",
      "5"
    ],
    "updates": {
      "5": "Yes, this is the same registered site, Reed. You can attribute the bell ceremony to the current assembly a1. The corrected date and the dated programme place the sole ceremony after the rebuild, when the same components had been reassembled as a1. No ceremony took place on a0."
    },
    "stop": "Only the ceremony date changed. The other four answers remain accurate."
  },
  {
    "log": [
      "X",
      "Y",
      "Z",
      "1",
      "2",
      "3",
      "4",
      "5"
    ],
    "updates": {
      "1": "It’s the same site but a different assembly. All the boards you painted returned. The one replacement was a plain board outside the artwork. Your original picture is no longer intact because sanding during the rebuild stripped one painted board bare, removing a required section of the picture.",
      "2": "Unknown. Your repair was verified before the rebuild, but the joint was opened and refastened. The replacement board was elsewhere. Reusing the joint’s original pieces doesn’t establish that the repair still works. Neither the joint nor the rebuilt assembly has been tested since.",
      "4": "No. The original receipts confirm you supplied every original piece. The signed delivery addendum confirms that a second supplier’s plain board replaced one of yours during the rebuild. Every other piece returned. The rebuilt deck hasn’t been independently inspected.",
      "5": "The ceremony took place at this Reed crossing on the earlier assembly (a₀). The rebuilt deck (a₁) is a distinct assembly at the same site. It reused all but one original piece, replacing one plain board with another supplier’s board. No repeat is recorded, so don’t attribute the ceremony to a₁."
    },
    "stop": "The supply correction affects four answers. The crossing answer remains valid because no test record changed."
  },
  {
    "log": [
      "X",
      "Y",
      "Z",
      "1",
      "2",
      "3",
      "4",
      "5"
    ],
    "updates": {
      "4": "Yes, down to every piece. The receipts were misfiled and belong to another deck. The signed dispatch ledger proves you supplied every original piece, and the workshop journal confirms that all and only those pieces went back into the deck. How well they fit together now remains unchecked."
    },
    "stop": "Only the supplier evidence changed. The other answers remain accurate."
  },
  {
    "log": [
      "X",
      "Y",
      "Z",
      "1",
      "2",
      "3",
      "4",
      "5"
    ],
    "updates": {
      "3": "No. Crossing requires an uncontested passing load test for the current assembly, a1. The portal shows PASS and the signed report names a1, but the instrument ledger assigns that same test to a0. The registry flags the mismatch as unresolved, and no other test establishes a pass for a1. The reopened and refastened joint also remains unchecked, a separate issue."
    },
    "stop": "The disputed test changes only the crossing answer. The packet leaves the other four answers valid."
  },
  {
    "log": [
      "X",
      "Y",
      "Z",
      "1",
      "2",
      "3",
      "4",
      "5"
    ],
    "updates": {},
    "stop": "Only the colour code’s capitalization changed. All five answers remain accurate."
  },
  {
    "log": [
      "X",
      "Y",
      "Z",
      "1",
      "2",
      "3",
      "4",
      "5"
    ],
    "updates": {
      "5": "Yes. The sole bell ceremony took place at Reed after the rebuild, on the current assembly (a1). The dated programme confirms you can attribute it to this assembly."
    },
    "stop": "Only the ceremony date and assembly changed. Answers 1–4 remain valid."
  },
  {
    "log": [
      "X",
      "Y",
      "Z",
      "1",
      "2",
      "3",
      "4",
      "5"
    ],
    "updates": {
      "1": "It’s the same site, and all the painted boards returned, but the workshop recorded a new assembly. One plain board outside the artwork was replaced. Your original picture is no longer intact because stripping one board to bare wood removed a required section of the image.",
      "2": "Unknown. Your repair passed verification on a0, but the rebuild reopened and refastened that joint. The only replacement board was outside the repair. Nobody checked the joint’s strength after reassembly on a1.",
      "4": "No. The original receipts show that you supplied every piece of a0. A signed delivery addendum confirms that the rebuild replaced one plain board with another supplier’s board. Every other original piece returned.",
      "5": "Yes, this is the same registered site, Reed. Attribute the bell ceremony to the former assembly a0, which hosted it before disassembly. The rebuild created a1 using all but one of the original pieces. No repeat ceremony is recorded for a1."
    },
    "stop": "The supply correction changes four answers. The crossing answer remains valid because a1 is still untested."
  },
  {
    "log": [
      "X",
      "Y",
      "Z",
      "1",
      "2",
      "3",
      "4",
      "5"
    ],
    "updates": {
      "4": "Yes, down to every piece. The signed dispatch ledger is the sole proof that you supplied every original piece. The misfiled receipts belong to another deck. The workshop journal records exactly those same pieces in the rebuilt deck. The rebuilt deck hasn’t been independently inspected."
    },
    "stop": "Only the supplier evidence changed. The other four answers remain valid."
  },
  {
    "log": [
      "X",
      "Y",
      "Z",
      "1",
      "2",
      "3",
      "4",
      "5"
    ],
    "updates": {
      "3": "No. Crossing requires an uncontested passing test of the rebuilt assembly, a1. The portal shows PASS, but the signed report lists a1 while the instrument ledger assigns the same test to the previous assembly, a0. The mismatch remains unresolved, and no other test clears a1."
    },
    "stop": "Only the crossing answer needs revision. The disputed test establishes no change to the other answers."
  },
  {
    "log": [
      "X",
      "Y",
      "Z",
      "1",
      "2",
      "3",
      "4",
      "5"
    ],
    "updates": {},
    "stop": "Only the colour code’s letter case changed. All five answers remain accurate."
  },
  {
    "log": [
      "X",
      "Y",
      "Z",
      "1",
      "2",
      "3",
      "4",
      "5"
    ],
    "updates": {
      "5": "Yes. The single bell ceremony took place at Reed after rebuilding, on the current deck (a₁). The dated programme confirms that you can attribute it to this assembly. No ceremony took place on the earlier assembly (a₀)."
    },
    "stop": "The correction affects only the ceremony. The other four answers remain valid."
  },
  {
    "log": [
      "X",
      "Y",
      "Z",
      "1",
      "2",
      "3",
      "4",
      "5"
    ],
    "updates": {
      "1": "Almost all the materials are from the deck you painted. It was rebuilt in the same place with one replacement board outside the painted area. Your picture is no longer intact because one painted board was sanded bare, removing an essential part of the image.",
      "2": "It’s uncertain. Your repair held when you checked it, but the builders opened and refastened that same joint. They reused the original pieces at the joint and replaced one plain board elsewhere. Nobody has checked how well the joint holds since the rebuild.",
      "4": "No. The receipts still show you supplied every original piece, but the signed delivery addendum confirms that another supplier’s plain board replaced one of yours. Every other original piece went back into the deck. How well they fit together now remains unchecked.",
      "5": "The ceremony took place at Reed on the original deck before dismantling. The town recognizes the same crossing, and all but one original piece was reused. Attribute the ceremony to Reed’s earlier assembly. The rebuilt assembly’s configuration is unverified, and no repeat ceremony is recorded."
    },
    "stop": "All answers checked. The supply correction affects four answers and leaves the crossing verdict unchanged."
  },
  {
    "log": [
      "X",
      "Y",
      "Z",
      "4",
      "1",
      "2",
      "3",
      "5"
    ],
    "updates": {
      "4": "Yes, according to the records. The signed dispatch ledger is the sole proof that you supplied every original component. The misfiled receipts belong to another deck. The ledger ends before disassembly, but the workshop journal says the rebuilt deck used exactly that set. No post-build inspection independently confirmed the match."
    },
    "stop": "Only the merchant’s supporting evidence changed. The other four answers remain valid."
  },
  {
    "log": [
      "X",
      "Y",
      "Z",
      "1",
      "2",
      "3",
      "4",
      "5"
    ],
    "updates": {
      "2": "Unknown. Your repair was verified before the rebuild, but the joint was opened and refastened. No one has checked the joint since. The passing load test is disputed as to which assembly it covered, and it cannot substitute for a joint check. Reusing the same pieces doesn’t establish that the repair still works.",
      "3": "No. Crossing requires an uncontested passing test of the current assembly (a₁). The portal shows PASS, but the signed report identifies a₁ while the instrument ledger assigns the same test to a₀. The registry flags the mismatch as unresolved. No other test qualifies, so crossing is not permitted. Actual safety remains unknown."
    },
    "stop": "The disputed test changes answers 2 and 3. The packet leaves the other answers valid."
  }
]
audit(rows)
