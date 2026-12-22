import fs from 'node:fs'
import {fiction} from './fiction.mjs'
const read=f=>fs.readFileSync(f,'utf8')
const wrap=(file,output)=>'const {'+output+'}=(()=>{\n'+read(file).replace('export {decide};','').replace(/^import .*$/gm,'').replace(/^export /gm,'').replace(/^\{decide\};$/gm,'')+'\nreturn {'+output+'}})();\n'
const code=wrap('vajra.mjs','decide')+wrap('legacy.mjs','actClip,trackAt')+wrap('tension.mjs','states,actHold')+read('art.js')+read('ui.js')
fs.writeFileSync('Humanji-12.html',read('index').replace('NOTICE',fiction.notice).replace('CODE',()=>code))
new Function(code)
