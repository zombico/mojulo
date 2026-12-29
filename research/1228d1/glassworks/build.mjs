import {readFileSync,writeFileSync} from 'node:fs'
import {contactMatter,contactResponse} from '../../../control/lib/graph/rupa/contact.js'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const looks=['inkLook','celLook','consoleLook','modernLook','filmLook']
const styles=looks.map(k=>read('looks/'+k+'.glsl')).join('\n')
const files=['../phenomena/base.js','../phenomena/kit.js','scatter.mjs','medium.mjs','hood.js','hall.js','act.js','shader.js','sparks.js','render.js','ui.js']
const scripts=files.map(f=>read(f).replace(/^import .*$/gm,'').replace(/^export /gm,''))
writeFileSync(process.argv[2]||'Breathing-Vault.html',[read('head.html'),'const styles='+JSON.stringify(styles)+';','const contactMatter='+JSON.stringify(contactMatter)+';',contactResponse.toString(),...scripts,'</script><!--',read('../../../NOTICE'),read('../../../LICENSE'),'--></body></html>'].join('\n'))
