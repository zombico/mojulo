import {page,read,poses} from './page.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const html=page()
const imports=html.slice(html.indexOf('<script type=importmap>'),html.indexOf('<script type=module>'))
const license=readFileSync(process.env.THREE_BUILD?process.env.THREE_BUILD+'/../LICENSE':new URL('../../control/public/vendor/three/LICENSE',import.meta.url),'utf8')
const script=html.split('<script type=module>')[1].split('</script>')[0]
const images={}
for(const m of 'ABCDE')for(const i in poses)images[m+i]='data:image/jpeg;base64,'+readFileSync(m+i+'.jpg','base64')
const data={script,images,poses,...JSON.parse(readFileSync('results.json'))}
writeFileSync('Cutting.html',read('viewer.html').replace('<!--IMPORTS-->',()=>imports+'<!--'+license+'-->')
 .replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c')))
