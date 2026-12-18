import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=dirname(fileURLToPath(import.meta.url))
const data=JSON.parse(read(process.argv[2]||'R3.json'))
const bundle=await build({entryPoints:[join(root,'r3.js')],bundle:true,write:false,minify:true})
const license=read(join(root,'node_modules/three/LICENSE'),'utf8')
write(process.argv[3]||'R3-Studio.html',read(join(root,'r3.html'),'utf8').replace('Form study','Thermal study')+'<!--'+license+'--><script>const study='+JSON.stringify(data).replaceAll('<','\\u003c')+';'+bundle.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script></html>')
