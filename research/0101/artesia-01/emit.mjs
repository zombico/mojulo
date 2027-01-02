import {readFileSync as read,writeFileSync as write} from 'node:fs'
const dir=process.argv[2]||'.',out=process.argv[2]?dir+'/AR01':dir
const plate=process.argv[2]?dir+'/plate.png':dir+'/art/plate.png'
const source=name=>read(new URL(name,import.meta.url),'utf8')
const load=name=>read(out+'/'+name,'utf8')
const data=name=>load(name).replaceAll('<','\\u003c')
const html=source('panel.html').replace('ART_IMAGE',read(plate).toString('base64'))+
 '<script type="module">\n'+load('kernel.mjs')+'\n'+source('study.mjs')+'\nconst f='+data('facts.json')+',contacts='+data('contact.json')+';\n'+source('ui.js')+'\n</script></body></html>'
write(dir+'/Artesia-01.html',html)
