import {build} from 'esbuild'
import {readFileSync as read,writeFileSync} from 'node:fs'
const bundle=await build({entryPoints:['perception.js'],bundle:true,write:false,minify:true,loader:{'.stl':'binary'}})
writeFileSync('../../out/perception/M2-Perception.html',read('perception.html','utf8')+'<!--'+read('node_modules/three/LICENSE','utf8')+'--><script>'+bundle.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
