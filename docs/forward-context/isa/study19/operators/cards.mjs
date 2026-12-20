import {readFileSync,writeFileSync} from 'node:fs';
const cat=JSON.parse(readFileSync('../Study-19-Catalogue.json'));
const cards={
'bed/1':'Required address domain for every access.',
'edit/1':'Required for patch and load commands.',
'clock/1':'Read the tick and advance time.',
'height/1':'Read solid elevation at a cell.',
'contact/1':'Select a surface patch.',
'load/1':'Supply normal force. Needs contact/1.',
'yield/1':'Pressure can deform this bed. Needs load/1.',
'retention/1':'Certifies residual deformation at the specified deadline. Needs yield/1.'};
for(const id of 'ABCD'){
 let t=Object.entries(cards).map(([k,v])=>k+' '+v).join('\n');
 if('BD'.includes(id))t+='\nPCB '+Object.keys(cards).flatMap(k=>cat.profiles[k].requires.map(d=>d+' -> '+k)).join(', ');
 if('CD'.includes(id))t+='\n'+Object.keys(cards).map(k=>k+' provides '+cat.profiles[k].provides.join(', ')).join('\n');
 writeFileSync(id+'.txt',t+'\n');
}
