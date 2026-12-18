import {build} from 'esbuild'
import {readFileSync as read,writeFileSync} from 'node:fs'
const bundle=await build({entryPoints:['transfer.js'],bundle:true,write:false,minify:true,loader:{'.stl':'binary'}})
writeFileSync('../../out/transfer/M2-Transfer.html',read('transfer.html','utf8')+'<!--'+read('node_modules/three/LICENSE','utf8')+'--><script>'+bundle.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
