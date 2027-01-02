import {readFileSync,writeFileSync} from 'node:fs'
const read=f=>readFileSync(f,'utf8')
const files=['city/src/streets.mjs','city/src/occupations.mjs','src/district.mjs','src/bellwater.mjs','src/render.mjs','src/scene.mjs','src/app.js']
const code=files.map(f=>'// '+f+'\n'+read(f).replace(/^import .*$/gm,'').replace(/^export function /gm,'function ')).join('\n')
if(/(^import |^export |lowerShift|createShiftBus|assessPhoto|deskAction|HC15\.html)/m.test(code))throw Error('Unexpected dependency')
const notice=read('city/LICENSE.txt').replaceAll('&','&amp;').replaceAll('<','&lt;')
writeFileSync('HC17-Bellwater.html',read('src/page.html').replace('/*MODULES*/',()=>code).replace('<!--LICENSE-->',()=>notice))
