import fs from 'node:fs'
import {fiction} from './fiction.mjs'
const read=f=>fs.readFileSync(f,'utf8')
const code=read('vajra.mjs').split('export {decide')[0]+'\n'+read('effort.mjs').replace(/^import .*$/gm,'').replace(/^export /gm,'')+'\nconst work='+read('work.json')+';\n'+read('draw.js')+'\n'+read('ui.js')
new Function(code)
fs.writeFileSync('Humanji-14.html',read('index').replace('NOTICE',fiction.notice).replace('CODE',()=>code))
