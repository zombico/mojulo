import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join,dirname} from 'node:path'
import {execFileSync} from 'node:child_process'
const root=dirname(fileURLToPath(import.meta.url)),src=process.argv[2]
const data=JSON.parse(read(join(src,'B2.json')))
data.pinmap=Object.fromEntries(read(join(root,'../B2-connections.csv'),'utf8').trim().split('\n').slice(1).map(line=>{
 const [id,...details]=line.split(',')
 return [id,details]
}))
const brd=join(src,'D4-B2.kicad_pcb')
execFileSync('kicad-cli',['pcb','drc','--exit-code-violations','-o',join(src,'drc.txt'),brd],{stdio:'inherit'})
for(const [key,layer] of Object.entries({silk:'F.Silkscreen',top:'F.Cu',bottom:'B.Cu',mask:'F.Mask'})){
 const path=join(src,key+'.svg')
 execFileSync('kicad-cli',['pcb','export','svg','--mode-single','--black-and-white','--exclude-drawing-sheet','--drill-shape-opt','0','--page-size-mode','2','-l',layer,'-o',path,brd])
 data[key]='data:image/svg+xml;base64,'+read(path).toString('base64')
}
const bundle=await build({entryPoints:[join(root,'b2.js')],bundle:true,write:false,minify:true})
const license=read(join(root,'node_modules/three/LICENSE'),'utf8')
write(process.argv[3]||'D4-B2.html',read(join(root,'b2.html'),'utf8')+'<!--'+license+'--><script>const D4='+JSON.stringify(data).replaceAll('<','\\u003c')+';'+bundle.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script></html>')
