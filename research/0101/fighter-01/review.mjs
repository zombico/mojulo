import {readFileSync,writeFileSync} from 'node:fs'
import {load} from '../board-strategy/load.mjs'
const {VERSUS_PAGE_MODULES,versusSource}=await load('../versus/versus-page')
const {solveSeat,playExchange,readPads,sparringPartner}=await load('../versus/exchange')
const out=process.argv[2]||'/tmp/road-report'
const json=file=>JSON.parse(readFileSync(file,'utf8'))
const ids=['a','b','c']
const editions=['first','revised'].map(e=>ids.map(id=>json(new URL(id+'/'+e+'.json',import.meta.url))))
const rounds=['first','revised'].map(e=>json(out+'/'+e+'.json').rounds)
const wins=i=>rounds.map(rows=>rows.reduce((n,r)=>n+(r.wins[r.pair.indexOf(i)]||0),0))
const june=json(out+'/roster-revised.json').roster[3]
const recipes=editions.map((docs,k)=>[...docs.map(d=>d.intent),sparringPartner,k?june:{...june,tune:{}}].map(d=>solveSeat(d).recipe))
const juneTest={gap:800,a:'M',b:'5*7 4 5*27 L'}
const cases=[
 [1,0,'At the wall','Wall','Open floor','Darya retreats for 36 frames, then attacks. The wall holds her close enough to intercept the strike. Her revised rush travels straight ahead. Block it and you get 24 frames to act.'],
 [0,2,'Hold the line','Heavy','Medium','Serein pushes the guard away with a side kick. The long kick catches a reaching limb. Against Darya the same commitment is too slow.'],
 [0,1,'Stop the lunge','Light','Heavy','The revised light starts two frames sooner. It intercepts Darya at the cost of lower damage and longer recovery. Switch to Vesper to see why Serein still needs the heavy.'],
 [2,0,'Invite the cross','Wait','Step in','Vesper taps their guard and commits to a heavy. Change only the rival’s next three frames. The revised kick catches Serein standing still. Darya can reach through either line.'],
 [4,3,'June’s lesson','Jab','Step + jab','The original house fighter taught the spacing test. June’s tuned side kick pushes a blocked rival beyond jab range. One step closes that gap.']
].map(([i,r,title,test,control,note],n)=>{
 const d=i===4?{test:juneTest,control:{...juneTest,b:'5*7 4 5*26 6 L'}}:editions[+(n===2)][i]
 const trials=[d.test,d.control],rivals=i===4?[3]:[0,1,2,3].filter(j=>j!==i)
 const hashes=editions.map((docs,k)=>Object.fromEntries(rivals.map(j=>[j,trials.map(t=>playExchange(
   [solveSeat(i===4?(k?june:{...june,tune:{}}):docs[i].intent).fighter,solveSeat(j===3?sparringPartner:docs[j].intent).fighter],t).hash)])))
 return {i,r,title,options:[test,control],note,trials,rivals,hashes,wins:wins(i)}
})
const lib=[...VERSUS_PAGE_MODULES,'versus-runtime.client.js'].map(versusSource).join('\n')
const client=versusSource('versus-play.client.js')
const drawing=client.slice(client.indexOf('const BONES ='),client.indexOf('function drawStage('))
if(!drawing.includes('function drawFighter'))throw Error('Update viewer for the current native renderer.')
const html=readFileSync(new URL('review.html',import.meta.url),'utf8')
const data=JSON.stringify({recipes,cases}).replaceAll('<','\\u003c')
writeFileSync(out+'/Exchange-Lab.html',html.replace('/*ENGINE*/',()=>[lib,drawing,readPads,playExchange,'const study='+data+';'].join('\n')))
