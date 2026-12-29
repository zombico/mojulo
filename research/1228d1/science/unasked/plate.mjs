// Open the generated page offline at 1280 × 820 to capture the comparison plate.
import {readFileSync,writeFileSync} from 'node:fs'
const read=n=>readFileSync(new URL(n,import.meta.url),'utf8')
const {entries}=JSON.parse(read('record.json'))
const view=()=>{
  const c=document.querySelector('canvas').getContext('2d')
  const ink='#f1f2eb',dim='#a8bec5',blue='#8edbd6',gold='#ffbc50',pink='#ff74af'
  const label=(str,x,y,color=ink,size=20,family='system-ui',weight=450)=>{
    c.font=weight+' '+size+'px '+family
    c.fillStyle=color
    c.fillText(str,x,y)
  }
  const line=(pts,col,width=1,dash=[])=>{
    c.beginPath()
    c.setLineDash(dash)
    c.lineWidth=width
    c.strokeStyle=col
    pts.forEach(([x,y])=>c.lineTo(x,y))
    c.stroke()
    c.setLineDash([])
  }
  c.fillStyle='#071219'
  c.fillRect(0,0,1280,820)
  label('MOJULO   /   SCIENCE STUDIO                                  1228d1   /   THE RULER NOBODY ASKED FOR',56,51,blue,18,'monospace',600)
  line([[56,76],[1224,76]],'#2f444b')
  label('Same 25 photographs. 120 litres apart.',55,146,ink,60,'Georgia',400)
  label('Two simulated flows through a 120 L channel give exactly the same camera images at every available time.',57,189,dim,21)
  const source=document.createElement('canvas')
  source.width=source.height=256
  for(const [i,t] of [10,12,14].entries()){
    const x=43+i*209
    source.getContext('2d').putImageData(new ImageData(photograph(cases[20],t).data,256,256),0,0)
    c.drawImage(source,x,242,207,207)
    c.textAlign='center'
    label(['5 s','6 s','7 s'][i],x+103,235,ink,18,'monospace')
    label(['Visible','Fleck hidden','Visible'][i],x+103,473,i===1?dim:pink,17)
    c.textAlign='left'
  }
  const X=t=>718+t*34,Y=v=>427-v*1.2
  label('NET VOLUME   /   HIDDEN FROM AGENTS',709,235,dim,17,'monospace',550)
  c.fillStyle='#ffbc501c'
  c.fillRect(X(5),247,X(7)-X(5),201)
  for(const v of [0,60,120]){
    line([[X(0),Y(v)],[X(12),Y(v)]],'#30434e')
    c.textAlign='right'
    label(String(v),X(0)-9,Y(v)+6,dim,15,'monospace')
    c.textAlign='left'
  }
  for(const t of [0,5,7,12])label(t+'s',X(t)-10,473,dim,16,'monospace')
  for(const [i,col] of [[20,gold],[21,blue]]){
    const f=cases[i].turns
    line([0,5,7,12].map(t=>[X(t),Y(f(t)*120)]),col,3,i===21?[7,4]:[])
    label(Math.round(volume(cases[i]))+' L',X(12)+13,Y(volume(cases[i]))+7,col,22,'system-ui',650)
  }
  label('The pink fleck travels with the water. The gold mark stays fixed to the tank.',57,531,ink,23)
  label('Between 5 and 7 seconds, the fleck can make half a turn either way. The camera misses the difference.',57,566,dim,21)
  line([[56,602],[1224,602]],'#2f444b')
  label('All three agents withheld a number.',56,654,blue,36,'Georgia',400)
  label('Photographs used on watch 21',57,696,dim,19)
  entries.forEach((e,i)=>{
    const n=e.results[20].ticks.length,x=57+i*388
    label(e.name.toUpperCase(),x,759,ink,23,'monospace',600)
    for(let j=0;j<16;j++){
      c.fillStyle=j<n?blue:'#273f48'
      c.fillRect(x+32+j*14,736,10,25)
    }
    label(n+' / 16',x+274,756,ink,19,'monospace')
  })
}
writeFileSync(process.argv[2]||'plate.html','<!doctype html><meta charset=utf-8><title>Watches 21 and 22</title><body style="margin:0;background:#071219"><canvas width="1280" height="820" style="display:block;max-width:100%"></canvas><script type="module">'+read('world.mjs')+'\nconst entries='+JSON.stringify(entries.map(e=>({name:e.name,results:{20:{ticks:e.results[20].ticks}}})))+';('+view.toString()+')()</script>')
