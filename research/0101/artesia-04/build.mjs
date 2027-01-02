import {readFileSync as read,writeFileSync as write} from 'node:fs'
const art=name=>read(name+'.png').toString('base64')
write('Artesia-04-Atlas.html',read('atlas.html','utf8').replace('__MODEL__',()=>read('ceres.mjs','utf8')).replace('__KINGDOM__',()=>art('kingdom')).replace('__HEROINE__',()=>art('heroine')))
