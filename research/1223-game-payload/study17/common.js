const sequences=[['line','arc','line','arc'],['arc','line','arc','line'],['line'],['arc'],['line','line','arc','arc']]
const masks=['full','no B','no C','no stick','idle','tape']
function input(s,d,mode,tape){
 let [x,y,b,c]=mode===5?tape[s.t]||[0,0,0,0]:mode===4?[0,0,0,0]:d.demo(s)
 return [mode===3?0:x,mode===3?0:y,!!b&&mode!==1,!!c&&mode!==2]
}
function record(d){
 let s=start(),tape=[]
 while(s.status==='play'){
 let p=input(s,d,0)
 advance(s,...p,d.act);tape.push(p)
 }
 return tape
}
