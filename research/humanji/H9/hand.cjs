const fs=require('fs')
eval(fs.readFileSync('h8.js','utf8')+`
const wrist=arm(-1,0).wrist,hand=build(0).filter(p=>p.p[0]<0&&['carpals','metacarpal','digit'].includes(p.name)).map(({p,r})=>{
const [x,y,z]=sub(p,wrist);return [(-x*.972-y*.235)/1000,(-x*.235+y*.972)/1000,z/1000,r[0]/1000]})
fs.writeFileSync('hand.json',JSON.stringify(hand))
`)
