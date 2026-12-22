import fs from 'node:fs'
import {hand} from '../H7/hand.mjs'
import {face} from '../H7/face.mjs'
const read=f=>JSON.parse(fs.readFileSync(f))
const rows=read('../H16/results.json').rows.filter(x=>x.mode==='shell'&&x.exception&&x.policy==='practice')
const traits={fiction:read('../H8/body-sheet.json').fiction,identity:{name:'Iva',face,hand},body:{physique:'athletic',height:1.65,armScale:1,breadth:1},rest:read('../H11/rig.json').rig[0],experiences:[9,13,18].map(i=>{let {id,prediction:{history,spread},prior,pulls}=rows[i-1];return {id,history,spread,prior,pulls}}),craft:{gripPolish:.75,hemFade:.32},motion:{},materials:{}}
fs.writeFileSync('iva.json',JSON.stringify(traits,null,2))
