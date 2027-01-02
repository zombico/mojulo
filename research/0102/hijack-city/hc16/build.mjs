import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs'
const file=p=>read(p,'utf8')
export function inline(files) {
  return files.map(f=>{
    let src=file(f), names=[]
    src=src.replace(/^export function (\w+)/gm,(_,k)=>{names.push(k);return 'function '+k})
       .replace(/^export \{([^}]+)\}/gm,(_,s)=>{names.push(...s.split(',').map(k=>k.trim()));return ''})
       .replace(/^import .* from .*$/gm,'')
    if(!names.length || /^export /m.test(src))throw Error('Unsupported module '+f)
    const list=names.join(',')
    return '// '+f+'\nconst {'+list+'}=(()=>{\n'+src+'\nreturn {'+list+'}\n})()\n'
  }).join('\n')
}
const sources=['streets','occupations','evidence','shifts'].map(n=>'city/src/'+n+'.mjs')
const code=inline(sources)
write('HC16.html',file('adapter/harbour.html').replace('/* @city */',()=>code))
if(existsSync('night/game.html')){
 const host=file('night/game.html').replace('/* @city */',()=>code+inline(['night/play.mjs']))
 write('Lantern-Post.html',host.replace('<!-- @notice -->',()=>'<details><summary>Code licence</summary><pre>'+file('LICENSE.txt').replaceAll('&','&amp;').replaceAll('<','&lt;')+'</pre></details>'))
}
