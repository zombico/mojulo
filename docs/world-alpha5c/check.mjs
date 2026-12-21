import {writeFileSync,readFileSync} from 'node:fs'
import {openBellwater} from '../world-alpha5b/capture.mjs'
import {pose} from './pose.mjs'
const holdout=JSON.parse(readFileSync(new URL('holdout.json',import.meta.url)))
const {bot,ledger}=await openBellwater()
const rows=[]
try{
 for(let beat=1;beat<=5;beat++){
  const pair={}
  for(const [label,mode] of [['A','draft'],['B','show']]){
   const result=await bot.teleport({...pose({...holdout,beat}),mode,probe:true})
   const yellow=result.visible.filter(s=>ledger[mode][beat-1][s][2]==='F')
   const bridge=yellow.filter(s=>'WHLCR'.includes(s))
   pair[label]={bridge:bridge.join('')||'-',others:yellow.filter(s=>!'WHLCR'.includes(s))}
   writeFileSync('check'+beat+label+'.jpg',Buffer.from(result.jpg.split(',')[1],'base64'))
  }
  rows.push({...pair,more:pair.A.others.length===pair.B.others.length?'=':pair.A.others.length>pair.B.others.length?'A':'B'})
 }
 writeFileSync('truth.json',JSON.stringify(rows,null,1)+'\n')
}finally{await bot.close()}
