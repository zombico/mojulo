import {readFileSync,writeFileSync} from 'node:fs'
import {fracture} from './cuts.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const graph='../../../control/lib/graph/'
const files=['../phenomena/base.js','../phenomena/kit.js',graph+'rupa/bearing.js','section.mjs','world.js','moving.js','shader.js','render.js','ui.js']
const scripts=files.map(f=>read(f).replace(/^import .*$/gm,'').replace(/^export /gm,''))
writeFileSync(process.argv[2]||'Hanging-Aqueduct.html',[read('head.html'),'const cuts='+JSON.stringify(fracture())+';',...scripts,'</script><!--',read('../../../NOTICE'),read('../../../LICENSE'),'--></body></html>'].join('\n'))
