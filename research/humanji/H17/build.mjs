import fs from 'node:fs'
import {sculpt} from './clay.js'
import {encode} from './glb.js'
const read=f=>fs.readFileSync(f,'utf8'),input=JSON.parse(read('iva.json'))
const clean=f=>read(f).replace(/^import .*$/gm,'').replace(/^export /gm,'')
const data=JSON.stringify
const code=`try{
const moduleURL=code=>URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
const core=moduleURL(${data(read('lib/three.core.min.js'))})
const T=await import(moduleURL(${data(read('lib/three.module.min.js'))}.replaceAll('./three.core.min.js',core)))
const input=${data(input)}
const groundfall=(()=>{${clean('lib/groundfall.js')}
return groundfall})()
${clean('lib/ensoul.js').split('function bakeEnsoul')[0]}
${clean('clay.js')}
${clean('glb.js')}
${read('ui.js')}
}catch(e){document.getElementById('msg').textContent='This 3D viewer needs WebGL 2. '+e.message;console.error(e)}`
fs.writeFileSync('Humanji-17.html',read('index').replace('NOTICE',input.fiction.notice).replace('CODE',()=>code))
fs.writeFileSync('Iva.glb',encode(sculpt(input)))
