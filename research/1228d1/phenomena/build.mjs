import {writeFileSync,readFileSync} from 'node:fs'
import {VOLUME_NOISE_GLSL,VOLUME_PHASE_GLSL} from '../../../control/lib/graph/effects/volume-lib.js'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const files=['base.js','kit.js','world.js','motion.mjs','library.mjs','depict.js','shaders.js','render.js','ui.js']
const contents=[read('head.html'),'const noiseLib='+JSON.stringify(VOLUME_NOISE_GLSL+VOLUME_PHASE_GLSL)+';',
 'const guest='+read('Undertow.json')+';',...files.map(f=>read(f).replace(/^export /gm,'')),'</script><!--',read('../../../LICENSE'),read('../../../NOTICE'),'--></body></html>']
writeFileSync(process.argv[2]||'Inheritance-of-Motion.html',contents.join('\n'))
