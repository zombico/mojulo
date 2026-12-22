import fs from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const html=fs.readFileSync('Humanji-18.html','utf8')
const src=html.split('<script type=module>')[1].split('</script>')[0]
const head=src.indexOf('const core='),tail=src.indexOf('const input=')
const els={}
globalThis.document={getElementById:id=>els[id]??={remove(){},setAttribute(){},clientWidth:860,clientHeight:680,value:({physique:'athletic',arms:100,width:100,goal:660,episode:13})[id]}}
globalThis.window=globalThis;globalThis.devicePixelRatio=1;globalThis.requestAnimationFrame=()=>{}
const adapter='const T={...await import('+JSON.stringify(pathToFileURL(process.cwd()+'/lib/three.module.min.js').href)+'),WebGLRenderer:class{shadowMap={};setSize(){} setPixelRatio(){} render(){}}};\n'
const test=src.slice(0,head)+adapter+src.slice(tail).replace("}catch(e){document.getElementById",`
const first=avatar
if(!avatar||avatar.bones.length!==37)throw Error('Rig')
$('reserve').value=0;$('reserve').oninput();render()
if(avatar.record.soul.sources.reserve!=='direct')throw Error('override')
$('reset').onclick();render()
if(!marker.visible)throw Error('Expected reach limit')
$('episode').value=9;$('episode').onchange();render()
if(marker.visible)throw Error('Expected full reach')
if(first!==avatar)throw Error('No reuse'); $('physique').value='heavyset';$('physique').onchange();render();if(first===avatar)throw Error('No refit')
$('portrait').onclick();$('rig').onclick();$('clay').onclick();render()
$('arms').value=85;$('arms').onchange();render()
if(!marker.visible)throw Error('Expected shortfall')
}catch(e){throw e;document.getElementById`)
await import('data:text/javascript;base64,'+Buffer.from(test).toString('base64'))
console.log('Viewer controller checks passed, WebGL renderer stubbed')
