import {readFileSync,writeFileSync} from 'node:fs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const s19=name=>read('../cosmos-composition/sky/s19/'+name)
const three=new URL('../../control/public/vendor/three/three.core.min.js',import.meta.url)
const src=['import * as T from '+JSON.stringify(three.href)+';const audit=true,tags=[],plan='+s19('Bellwater.json')+';',
  s19('shape.js').replace('tones.push(t)','tones.push(t);tags.push(group)'),s19('sculpt.js'),s19('world.js'),
  'export {triangles,tones,tags,unit,cross,sub}'].join('\n')
const {triangles,tones,tags,unit,cross,sub}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
const palette={market:'a09985',trail:'857c70',plaza:'aaa69b',bridge:'b5ac9b',ascent:'c8b392',terrace:'a79880',
  'water stair':'8e939a',undercroft:'7c644b',river:'4192a1',arcade:'905643',roof:'405778',stock:'b97538',
  maple:'d75a30',belfry:'d8bc82',karst:'637489',cascade:'b2e8fc',bank:'798b8b',lip:'4f6974',buttress:'567c62',apron:'728888'}
const bytes=Buffer.alloc(tags.length*3*12)
for(let i=0;i<tags.length;i++) {
  const p=[0,3,6].map(k=>triangles.slice(i*9+k,i*9+k+3))
  const n=unit(cross(sub(p[1],p[0]),sub(p[2],p[0])))
  const [x,y,z]=p[0]
  let color=palette[tags[i]]
  if(tags[i]==='maple' && y<3.1) color='603825'
  if(tags[i]==='bank' && Math.abs(y)<.06) color='b1a194'
  if(tags[i]==='belfry' && y>10.45) color='385471'
  for(let j=0;j<3;j++){
    const o=(3*i+j)*12
    for(let k=0;k<3;k++) {
      bytes.writeInt16LE(Math.round(p[j][k]*400),o+k*2)
      bytes[o+6+k]=Math.min(255,parseInt(color.slice(k*2,k*2+2),16)*tones[i])
      bytes[o+9+k]=Math.round(127+127*n[k])
    }
  }
}
const data=JSON.parse(readFileSync('walks.json','utf8'))
writeFileSync('Bellwater-Night.html',read('viewer.html').replace('WALK_DATA',()=>JSON.stringify(data)).replace('MESH_DATA',()=>bytes.toString('base64')))
