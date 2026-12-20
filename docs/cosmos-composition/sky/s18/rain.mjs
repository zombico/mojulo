import fs from 'node:fs'
let m=JSON.parse(fs.readFileSync('Sky-S18-Physical.json'))
function bounds(p){
 const xs=p.corners.map(c=>c[0]),ys=p.corners.map(c=>c[1]),zs=p.corners.map(c=>c[2])
 return [Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs),Math.min(...ys),Math.max(...ys)]
}
const receivers=m.patches.filter(p=>p.role==='receiver').map(bounds)
m.patches=m.patches.filter(p=>{
 if(p.role==='receiver')return true
 const [l,r,t,b,y,h]=bounds(p)
 if(Math.abs(p.u[0]*p.v[2]-p.u[2]*p.v[0])<1e-10)return false
 return receivers.some(([L,R,T,B,Y])=>h>=Y-1e-6&&l<=R+1e-6&&r>=L-1e-6&&t<=B+1e-6&&b>=T-1e-6)
})
m.physicalRevision+='-vertical'
m.scope='Vertical exposure only. Conservative pruning against the full set of receiver bounds.'
console.log(m.patches.length)
fs.writeFileSync('Sky-S18-Rain.json',JSON.stringify(m))
