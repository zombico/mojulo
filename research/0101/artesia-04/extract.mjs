import {readFileSync,writeFileSync} from 'node:fs'
const html=readFileSync('Artesia-04-Atlas.html','utf8')
const paintings=Array.from(html.matchAll(/src="data:image\/png;base64,([A-Za-z0-9+/=]+)"/g))
if(paintings.length!==2)throw Error('Expected two paintings')
for(const [i,id] of ['kingdom','heroine'].entries())writeFileSync(id+'.png',Buffer.from(paintings[i][1],'base64'),{flag:'wx'})
