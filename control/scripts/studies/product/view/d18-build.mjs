import { build } from 'esbuild';
import { readFileSync,writeFileSync } from 'node:fs';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const bundle=await build({entryPoints:[new URL('d18.js',import.meta.url).pathname],bundle:true,minify:true,write:false});
writeFileSync(process.argv[2]||'D18.html',read('d18.html')+'<!--'+read('node_modules/three/LICENSE')+'--><script>'+
  bundle.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script></body></html>');
