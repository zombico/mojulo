import {readFileSync,writeFileSync} from 'node:fs';
const {pilot,sweep}=JSON.parse(readFileSync('results.json'));
let s='<svg xmlns="http://www.w3.org/2000/svg" width="3000" height="1980" viewBox="0 0 1500 990" font-family="Arial,sans-serif"><rect width="1500" height="990" fill="#081521"/>';
const ice='#8ee4ff',sand='#ffae74',mint='#79debf',muted='#b4cad5',white='#fff4df';
function txt(x,y,a,n=23,c=white,anchor='start'){s+='<text x="'+x+'" y="'+y+'" font-size="'+n+'" fill="'+c+'" text-anchor="'+anchor+'">'+a+'</text>'}
function rect(x,y,w,h,c){s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'}
txt(65,55,'MOJULO    /    CONTEXT MMU 03',19,ice)
txt(1430,55,'MANDALA     +     20 TICKS PER SECOND',19,ice,'end')
txt(62,126,'How far can one decision reach?',58)
txt(65,176,'Each operator and its controller share 120 bytes of weather data. Each square shows one tick of direct rain protection.',22,muted)
txt(65,240,'SIX-SECOND TRIAL',19,ice)
rect(805,223,20,18,mint);txt(837,240,'Protected',20)
rect(970,223,20,18,sand);txt(1002,240,'Exposed',20)
txt(1430,240,'Target ≥ 90%',21,white,'end')
Object.values(pilot).forEach(({trace,protected:n},i)=>{
 const y=270+62*i;
 txt(65,y+26,['A   Close range','B   Long range','C   Automatic','D   Detached'][i],25)
 for(let j=0;j<120;j++)rect(315+8*j,y,j%20===19?5:7.6,34,trace[j]==='1'?mint:sand)
 txt(1430,y+27,(100*n/120).toFixed(1)+'%',29,n>=108?mint:white,'end')
})
for(let i=0;i<=6;i++)txt(315+i*160,540,i+' s',18,muted,'middle')
rect(65,570,1365,1,'#385565')
txt(65,618,'MEAN PROTECTION   /   200 ADDITIONAL WEATHER SEQUENCES',19,ice)
const X=h=>155+Math.log(h)/Math.log(120)*1240,Y=v=>877-(v-.5)*500
for(let i=5;i<=9;i++){let y=Y(i/10);rect(155,y,1240,1,i===9?sand:'#385565');txt(134,y+6,i*10+'%',19,muted,'end')}
s+='<polyline stroke="'+ice+'" stroke-width="3" fill="none" points="'+sweep.map(r=>X(r.h)+','+Y(r.mean)).join(' ')+'"/>';
for(const {h,mean} of sweep){
 s+='<circle cx="'+X(h)+'" cy="'+Y(mean)+'" r="6" fill="'+ice+'"/>';
 if([1,2,3,5,10,20,40,60,120].includes(h))txt(X(h),915,h,19,muted,'middle')
}
txt(765,962,'Ticks between local decisions (log scale)   ·   Hold the last observed position between decisions',21,white,'middle')
writeFileSync('Range.svg',s+'</svg>');
