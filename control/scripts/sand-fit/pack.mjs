import fs from 'node:fs'
import {inflateSync,deflateSync} from 'node:zlib'
const {cos,sin,hypot,PI,round,min,max}=Math
const zip=a=>deflateSync(Buffer.from(a.buffer)).toString('base64')
export function pack(d) {
 const {columns:w,rows:h,marks:m}=d, v=d.verts.map(p=>[...p]), f=d.faces.slice()
 const r=v.map(([x,y,z])=>hypot(x,y,z-10))
 const roots=new Uint8Array(192*97)
 for(let j=0;j<=96;j++)for(let i=0;i<192;i++){
   const a=i/192*w,e=j/96*h,u=Math.floor(a),b=min(h-1,Math.floor(e))
   const radial=y=>r[y*w+u]*(1-a+u)+r[y*w+(u+1)%w]*(a-u)
   roots[j*192+i]=min(255,round(2*(radial(b)*(1-e+b)+radial(b+1)*(e-b))))
 }
 // The stand is deliberately independent of the torso rig.
 for(const [kind,rings] of [[2,[[40,41,-37],[41,40,-79],[44,41,-114],[55,47,-139]]],[3,[[49,48,-98],[50,49,-103],[51,50,-118],[62,54,-127],[116,62,-141],[155,76,-163],[182,80,-200]]]]){
   for(let j=0;j<rings.length;j++)for(let i=0;i<96;i++){
     const [x,y,z]=rings[j],a=2*PI*i/96,n=v.length,t=i===95?n-95:n+1
     v.push([x*sin(a),y*cos(a)-5,z-3*cos(a),kind])
     if(j)f.push([n-96,t-96,n],[n,t-96,t])
   }
 }
 const N=v.map(()=>[0,0,0])
 for(const t of f){
   const [a,b,c]=t.map(i=>v[i])
   for(let j=0;j<3;j++){
     const k=(j+1)%3,l=(j+2)%3,nn=(b[k]-a[k])*(c[l]-a[l])-(b[l]-a[l])*(c[k]-a[k])
     for(const i of t)N[i][j]+=nn
   }
 }
 const raw=new Int16Array(v.length*10)
 v.forEach(([x,y,z,type=0],i)=>{
   const L=hypot(...N[i])||1
   raw.set([x*64,y*64,z*64,...N[i].map(k=>k*250/L),0,0,0,type].map(round),10*i)
 })
 // A radial hull bridges the helix. Reuse only the cartilage island,
 // registered to the new tragion and shaded with the new skin.
 const donor=d.spec.sex==='male'?'jonah':d.spec.age>50?'mira':'lin'
 const src=JSON.parse(fs.readFileSync(new URL('../../lib/graph/face-acting/sand/'+donor+'.json',import.meta.url)))
 const read=(n,T)=>{const z=inflateSync(Buffer.from(src[n],'base64'));return new T(z.buffer,z.byteOffset,z.length/2)}
 const old=read(0,Int16Array),tri=read(1,Uint16Array),map=new Map(),ear=[]
 const [ox,oy,oz]={jonah:[69,5,-12],mira:[65,5,-12],lin:[64,5,-10]}[donor]
 const [ax,ay,az]=m.tragionR
 for(let j=0;j<old.length;j+=10){
   if(old[j+9]!==1)continue
   const [x,y,z]=old.slice(j,j+3)
   map.set(j/10,v.length+ear.length/10)
   ear.push(round(x+Math.sign(x)*(ax-ox-1.8)*64),round(y+(ay-oy)*64),round(z+(az-oz)*64),...old.slice(j+3,j+10))
 }
 for(let j=0;j<tri.length;j+=3)if(map.has(tri[j])&&map.has(tri[j+1])&&map.has(tri[j+2]))f.push([map.get(tri[j]),map.get(tri[j+1]),map.get(tri[j+2])])
 const skin=new Int16Array(raw.length+ear.length)
 skin.set(raw);skin.set(ear,raw.length)
 const east=['east-asian','southeast-asian'].includes(d.spec.bucket)
 const female=d.spec.sex==='female'
 return {mesh:[zip(skin),zip(new Uint16Array(f.flat())),Buffer.from(roots).toString('base64')],
 profile:{cx:m.eyeR[0],cz:m.eyeR[2],y:m.eyeR[1]+2,upper:(female?5.9:5.25)*(d.eyes.open||1),lower:3.85,tilt:east?1.45:.84,fold:east?2:4.2,lashes:female?1.15:.83},
 marks:m,spec:d.spec,orbitalFit:d.orbitalFit}
}
