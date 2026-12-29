// Build a single offline study shelf. No generated pages are required in the checkout.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {readFileSync,writeFileSync,cpSync,mkdtempSync,rmSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {vaultPair} from '../science/illumination.mjs'
import {tool} from '../door/instrument.mjs'
import {archive} from '../relay/instrument.mjs'
const src=fileURLToPath(new URL('../',import.meta.url))
const work=mkdtempSync(join(tmpdir(),'d1-'))
const run=(cmd,args,cwd)=>execFileSync(cmd,args,{cwd,stdio:'inherit'})
const pct=n=>(100*n).toFixed(1)+'%'
const light=[4.5,6.5].map(t=>{
  const {reference:a,trial:b}=vaultPair(t)
  return t+' s · '+pct(a.result.transmission)+' → '+pct(b.result.transmission)
}).join('     /     ')
const tiles=m=>[0,1,2,3].reduce((n,space)=>n+tool.observe({space,method:m}).tiles,0)
const cap=archive.trials.reduce((n,t)=>n+t.cap.intervention[0],0)
const scenes=[]
function add(group,title,file,text,path){
  const bytes=readFileSync(path)
  if(!bytes.length)throw Error('Missing '+file)
  scenes.push({group,title,file,text,content:gzipSync(bytes,{level:6}).toString('base64')})
}
function build(group,title,dir,file,text){
  const path=join(work,file)
  run(process.execPath,[join(src,dir,'build.mjs'),path],work)
  add(group,title,file,text,path)
}
try{
  for(const dir of ['door','relay/station','groundfall','iris'])
    cpSync(join(src,dir),join(work,dir),{recursive:true})
  run('bash',['build.sh'],join(work,'door'))
  run('python3',['pack.py'],join(work,'relay/station'))
  run('python3',['build.py'],join(work,'iris'))
  run(process.execPath,['build.mjs'],join(work,'groundfall'))
  const lights='Lighting & motion',science='Science & math',bodies='Bodies & products'
  build(lights,'The Breathing Vault','glassworks','Breathing-Vault.html','Brief flash on replay. Compare sealed and east at the plinth. Transmission at '+light+'.')
  add(lights,'The Door Between Two Lights','Between-Two-Lights.html','Close the door. Compare Linked, Selective and Full. After startup the four traces used '+tiles(2).toLocaleString('en-US')+' selective tiles versus '+tiles(3).toLocaleString('en-US')+' for Full.',join(work,'door/Between-Two-Lights.html'))
  add(lights,'Aphelion Station','Aphelion.html','Compare Original and Relit at the same camera. The separate linked-lamp experiment changed '+cap.toLocaleString('en-US')+' relay cap samples.',join(work,'relay/station/Aphelion.html'))
  build(lights,'The Inheritance of Motion','phenomena','Inheritance-of-Motion.html','Select Sundial. Change how much motion each fragment inherits and follow its first contact.')
  build(lights,'The Hanging Aqueduct','aqueduct','Hanging-Aqueduct.html','Compare Lock and Shore. Both cost two work units. Only one lets the carriage reach the east end.')
  add(lights,'Threshold','Threshold.html','Change the setting and follow the same six-room route.',join(src,'threshold/Threshold.html'))
  build(science,'The Water That Went Around','science/water','Water-Lab.html','Compare the six views against the same water balance. Change the diversion and inspect what reaches the turbines.')
  add(science,'Water balance','Hydro.html','Pin Flood, then try Divert 20 and Draw down. Use Show replay data to keep the comparison.',join(src,'science/hydro.html'))
  build(science,'A Ruler That Travels','science/rulers','Science-Rulers.html','Compare a reading from the model with a separate reading from the plotted marks.')
  build(science,'The Price of Precision','science/precision','Price-of-Precision.html','Change the budget and tolerance. Look for a case where the evidence is insufficient.')
  build(science,'Lantern Channel','science/unasked','Lantern-Channel.html','Follow the fleck relative to the tank marker while the camera moves.')
  build(science,'Math Viewer','science/math','Science-Math.html','Inspect the working, units and graph behind each reading.')
  build(bodies,'The Same Object','product/01','The-Same-Object.html','Set the replacement D4 camera to 46 mm. Check service access, then check the electrical reserve.')
  build(bodies,'The Body That Wasn’t Asked For','robotics/01','Robotics.html','Compare the original grove with the covered route and inspect the successor designs.')
  add(bodies,'Groundfall','Character-14.html','At Pass, compare Centre held with Weight transfer. Follow the hip while the same feet move.',join(work,'groundfall/Character-14.html'))
  add(bodies,'Iris Vesper','Iris-Vesper-18B.html','Inspect the jaw and lips during withdrawal, then look for changes in the eyes and shoulder.',join(work,'iris/Iris-Vesper-18B.html'))
  const html=readFileSync(join(src,'landing/shelf.html'),'utf8').replace('/*PACK*/',()=>JSON.stringify(scenes).replaceAll('<','\\u003c'))
  writeFileSync(process.argv[2]||'Mojulo-1228d1.html',html)
  console.log('Built',scenes.length,'offline studies.')
}finally{rmSync(work,{recursive:true,force:true})}
