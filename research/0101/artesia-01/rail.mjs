import {lib} from '../fighter-02/setup.mjs'
import {writeFileSync} from 'node:fs'
const {pitchStart}=await lib('gameworld/pitch-start')
const {runSteps}=await lib('gameworld/runner')
const w=pitchStart({id:'g',name:'Ceres',rail:{from:'fable-of-artesia',locked:true}}).world
const steps=runSteps(w,{ref:'g'})
const built=steps.filter(k=>k.key.startsWith('level-')).map(k=>k.order.manifest)
console.log(built.map(l=>[l.title,l.game.levelRef,l.entities.find(e=>e.pilotable)?.rule.guardHeld,l.play.held]))
writeFileSync(process.argv[2]+'/built.json',JSON.stringify(built))
