import {build} from 'esbuild';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
const root=dirname(fileURLToPath(import.meta.url)),src=process.argv[2]||'../d4-study';
const data=JSON.parse(read(join(src,'assembly.json')));
data.tools={};
for(const id of ['upper','lower'])for(const k of ['core','cavity']){
  const name=id+'-'+k;
  data.tools[name]=read(join(src,'study-'+name+'.stl')).toString('base64');
}
const bundle=await build({entryPoints:[join(root,'main.js')],bundle:true,write:false,minify:true});
const license=read(join(root,'node_modules/three/LICENSE'),'utf8');
write(process.argv[3]||'D4-Enclosure.html',read(join(root,'shell.html'),'utf8')+'<!--'+license+'--><script>const D4='+JSON.stringify(data).replaceAll('<','\\u003c')+';'+bundle.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script></html>');
