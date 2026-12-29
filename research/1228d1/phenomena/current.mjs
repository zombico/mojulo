// Additional authoring example. Only the resulting data goes into the application.
import {compose,presets} from './library.mjs'
import {writeFileSync} from 'node:fs'
const r=compose(presets[2],117)
r.title='Undertow'
r.motion={rise:2.31,hold:.97,wave:.115,spin:-.65}
r.material={inner:[.014,.28,.66],outer:[.13,1,.54],size:.107,aspect:2.66,glow:1.16,retention:2.3,splinters:3}
r.release={lift:.65,push:.3,carry:1,gust:.32,delay:1.24,order:1,gravity:6.57}
r.paths=[]
for(let j=0;j<3;j++)for(let k=-3;k<=3;k++){
 const p=t=>{
  const angle=2*Math.PI*(j/3+t*.85)+k*.098
  const d=.29+3.87*t**1.42
  return [d*Math.cos(angle),d*Math.sin(angle),2.24+2.87*Math.sin(t*1.93)+k*.117+.26*Math.cos(2*angle)]
 }
 for(let i=0;i<4;i++){
  const a=i/4,b=(i+1)/4
  const control=(s,h)=>p(s).map((v,l)=>v+(p(s+h)[l]-v)/.012)
  r.paths.push({points:[p(a),control(a,.001),control(b,-.001),p(b)],lag:(i+.05*Math.abs(k))/4,weight:.94-.13*Math.abs(k)})
 }
}
writeFileSync(new URL('Undertow.json',import.meta.url),JSON.stringify(r)+'\n')
