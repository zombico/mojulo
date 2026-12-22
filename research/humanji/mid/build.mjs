import fs from 'node:fs'
const read=n=>fs.readFileSync(n,'utf8')
let code=['core/roots.mjs','core/aggregate.mjs','encounter.mjs'].map(read).join('\n').replace(/^import .*$/gm,'').replaceAll('export ','')
let html=read('index.tpl').replace('/*ENGINE*/',()=>code).replace('/*ART*/',()=>read('scene.js')).replace('PLATE',fs.readFileSync('lane.png').toString('base64'))
new Function(html.split('<script>')[1].split('</script>')[0])
fs.writeFileSync('Midgard-01.html',html)
