import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {load} from '../board-strategy/load.mjs'
const {exchangeWords,solveSeat,playExchange,sparringPartner}=await load('../versus/exchange')
const dir=process.cwd(), path=dir+'/log.json'
const read=p=>JSON.parse(readFileSync(p,'utf8'))
const log=existsSync(path)?read(path):[]
const editing=existsSync(dir+'/opponents.json')
if(log.length>=(editing?9:6))throw Error('Call limit')
const output={call:log.length+1}
const request=JSON.parse(process.argv[2])
try{
 const {intent,trials=[],save,opponent}=request
 if(request.vocab)output.words=exchangeWords()
 if(intent){
   const other=opponent&&editing?read(dir+'/opponents.json')[opponent]:sparringPartner
   if(!other||trials.length>12)throw Error('Unknown opponent or more than 12 trials')
   const a=solveSeat(intent), b=solveSeat(other)
   output.card=a.card
   output.trials=trials.map(t=>{try{return playExchange([a.fighter,b.fighter],t)}catch(e){return {error:e.message}}})
   if(save){
    if(!save.identity||!save.weakness||!save.test||!save.control)throw Error('Save requires identity, weakness, test and control')
    for(const t of [save.test,save.control])playExchange([a.fighter,b.fighter],t)
    writeFileSync(editing?'revised.json':'first.json',JSON.stringify({intent,...save},null,2)+'\n')
    output.saved=true
   }
 }
}catch(e){output.error=e.message}
log.push({request,output});writeFileSync(path,JSON.stringify(log)+'\n');console.log(JSON.stringify(output))
