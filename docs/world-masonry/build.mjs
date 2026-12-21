import {page,text} from './page.mjs'
import {readFileSync as read,writeFileSync} from 'node:fs'
const html=page()
const imports=html.slice(html.indexOf('<script type=importmap>'),html.indexOf('<script type=module>'))
const license=read(process.env.THREE_BUILD?process.env.THREE_BUILD+'/../LICENSE':new URL('../../control/public/vendor/three/LICENSE',import.meta.url),'utf8')
const script=html.split('<script type=module>')[1].split('</script>')[0].replace('renderer.setSize(1536,1024)','renderer.setSize(1152,768)')+`
window.wallRuntime={renderer,scene,T,close(){renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()}}
`
const photo='data:image/jpeg;base64,'+read('preview.jpg','base64')
writeFileSync('Stonework.html',text('viewer.html').replace('<!--IMPORTS-->',()=>imports+'<!--'+license+'-->')
 .replace('/*LAYOUT*/',()=>text('layout.mjs').replaceAll('export ',''))
 .replace('/*CODE*/',()=>JSON.stringify(script).replaceAll('<','\\u003c'))
 .replace('PREVIEW',()=>photo))
