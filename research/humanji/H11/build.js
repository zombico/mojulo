import fs from 'node:fs'
import {fiction} from './fiction.mjs'
import {kernel,read} from './kernel.js'
const code=kernel+'\nconst stats='+read('stats.json')+',old='+read('old.json')+';\n'+read('draw.js')+'\n'+read('ui.js')
fs.writeFileSync('Humanji-11.html',read('index').replace('NOTICE',fiction.notice).replace('CODE',()=>code))
fs.writeFileSync('vajra.mjs',code.slice(0,code.indexOf('function paint('))+'\ninitStats(stats,old);export {decide};\n')
