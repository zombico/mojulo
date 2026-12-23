import {run,dev} from './engine.mjs'
let file=process.argv[2]
const {audit}=await import('./'+file+'.mjs')
for(let w of dev){
 let {answer,log}=run(w,audit);console.log(log.length,answer)
}
