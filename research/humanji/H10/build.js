import fs from 'node:fs'
import {fiction} from './fiction.mjs'
const read=f=>fs.readFileSync(f,'utf8')
const code='const {rig,limit,upperRatio}='+read('rig.json')+',stats='+read('stats.json')+';\n'+['solve','draw','ui'].map(f=>read(f+'.js')).join('\n')
fs.writeFileSync('Humanji-10.html',read('index').replace('NOTICE',fiction.notice).replace('CODE',()=>code))
