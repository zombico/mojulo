import {readFileSync as read,writeFileSync} from 'node:fs'
import {fiction} from './fiction.mjs'
let src='const data='+read('poses.json')+',hand='+read('hand.json')+';\n'+['physics','paint','ui'].map(k=>read(k+'.js','utf8')).join('\n')
writeFileSync('Humanji-09.html',read('index','utf8').replace('NOTICE',fiction.notice).replace('CODE',()=>src))
