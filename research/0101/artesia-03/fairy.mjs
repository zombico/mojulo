import {lib} from './setup.mjs'
import {writeFileSync} from 'node:fs'
const {RAMBA}=await lib('gameworld/artesia')
const {castOrders}=await lib('gameworld/hero-looks')
const G={id:'ceres',name:'Ceres',genre:'action-rpg',characters:{direction:{tradition:'anime',from:'own',light:'baked'},cast:{ramba:RAMBA}}}
const {spec}=castOrders(G,'ramba').mint.args
writeFileSync('ramba-look.json',JSON.stringify(spec))
