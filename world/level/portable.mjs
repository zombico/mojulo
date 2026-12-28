// Small opt-in packer for trusted Three.js + Visit pages. No game imports.
// Browser functions must be self-contained (or reference explicitly supplied peers).
import {readFileSync} from 'node:fs'

const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8')
const inline=value=>JSON.stringify(value).replaceAll('<','\\u003c')

export function portableLevel({layout,recipe,assets={},scripts}) {
  if(layout.split('<!--LEVEL-->').length!==2||!layout.includes('<html lang=en>'))throw Error('Expected one LEVEL slot and an English HTML root')
  if('module' in assets||'core' in assets)throw Error('Reserved module key')
  const vendor='control/public/vendor/three/'
  const data={module:read(vendor+'three.module.min.js'),core:read(vendor+'three.core.min.js'),...assets}
  const license=[vendor+'LICENSE','NOTICE','LICENSE'].map(read).join('\n').replaceAll('--','- -')
  const code=['const recipe='+inline(recipe),...scripts.map(src=>src.toString())].join('\n')
  if(/<\/script\b/i.test(code))throw Error('A script contains an HTML closing tag')
  const visit=read('packages/visit/kit/visit.js')
  const launch=`<script type="application/json" id="mojulo-visit-data"></script>
<script id="mojulo-visit-code">
${visit}
</script>
<script type=module>
try{
const DATA=${inline(data)}
const uri=txt=>URL.createObjectURL(new Blob([txt],{type:'text/javascript'}))
const T=await import(uri(DATA.module.replaceAll('./three.core.min.js',uri(DATA.core))))
delete DATA.core;delete DATA.module
${code}
}catch(e){document.querySelector('#loading').style.display='grid';document.querySelector('#loading').textContent='Unable to launch this scene. Please open in a recent browser with WebGL 2 enabled. '+e.message;console.error(e.stack)}
</script>`
  return layout.replace('<!--LEVEL-->',()=>launch)
    .replace('<html lang=en>',()=>'<html lang=en>\n<!--\n'+license+'\n-->')
}
