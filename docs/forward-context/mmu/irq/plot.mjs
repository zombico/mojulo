import {readFileSync,writeFileSync} from 'node:fs';
const {changes,results}=JSON.parse(readFileSync('pilot.json'));
const sweep=JSON.parse(readFileSync('sweep.json')).filter(r=>!r.stable&&r.mode==='irq');
let s='<svg xmlns="http://www.w3.org/2000/svg" width="3000" height="1980" viewBox="0 0 1500 990" font-family="Arial,sans-serif"><rect width="1500" height="990" fill="#081521"/>';
const ice='#8ee4ff',sand='#ffae74',mint='#79debf',muted='#b4cad5',white='#fff4df';
function txt(x,y,a,n=23,c=white,anchor='start'){s+='<text x="'+x+'" y="'+y+'" font-size="'+n+'" fill="'+c+'" text-anchor="'+anchor+'">'+a+'</text>'}
function rect(x,y,w,h,c){s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'}
txt(65,52,'MOJULO    /    CONTEXT MMU 04',19,ice)
txt(1435,52,'MANDALA    /    720 TICKS    /    36 SECONDS',19,ice,'end')
txt(62,123,'When should the controller call for help?',55)
txt(65,174,'Three alarms beat six scheduled check-ins. A local rule made the same corrections without calling an agent.',23,muted)
txt(65,239,'LIVE TRIAL',19,ice)
;[[mint,'Protected'],[sand,'Exposed'],[white,'Agent call'],[ice,'Local switch']].forEach(([c,label],i)=>{rect(630+204*i,221,16,16,c);txt(655+204*i,237,label,20)})
const X=t=>310+t*1.35;
for(const t of changes)rect(X(t),270,1,285,'#a0bed3')
;[0,...changes].forEach((t,i)=>txt((X(t)+X(changes[i]??720))/2,283,i%2?'Usually flips':'Usually stays',18,muted,'middle'))
Object.values(results).forEach(({trace,hits,calls},i)=>{
 const y=314+i*67;
 txt(65,y+25,['Fixed rule','Scheduled calls','Alarm + agent','Alarm + local rule'][i],24)
 rect(310,y,972,32,mint)
 for(let j=0;j<720;j++)if(trace[j]==='0')rect(X(j),y,1.35,32,sand)
 for(let {t} of calls)rect(X(t)-3,y-12,6,11,i===3?ice:white)
 txt(1430,y+25,(100*hits/720).toFixed(1)+'%',27,hits>=648?mint:white,'end')
})
for(let i=0;i<=36;i+=6)txt(X(i*20),588,i+' s',18,muted,'middle')
rect(65,615,1365,1,'#385565')
txt(65,661,'DELAYED REPLIES    /    200 SCRIPTED TRIALS',19,ice)
txt(65,720,'How often did the run',32)
txt(65,761,'reach 90% protection?',32)
txt(65,825,'At 150 ms of simulated delay,',23,muted)
txt(65,859,'106 of 200 runs passed.',23,muted)
txt(65,920,'One tick lasts 50 ms.',21,muted)
sweep.slice(0,7).forEach(({latency,passes},i)=>{
 let x=592+i*125,h=passes*1.05;
 rect(x,890-h,80,h,i===0?mint:ice);txt(x+40,876-h,passes,22,white,'middle');txt(x+40,925,latency*50+' ms',20,muted,'middle')
})
rect(569,890,864,1,muted)
writeFileSync('Interrupt.svg',s+'</svg>');
