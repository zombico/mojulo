import {readFileSync,writeFileSync} from 'node:fs';
const m=JSON.parse(readFileSync('evidence.json'));
let s='<svg xmlns="http://www.w3.org/2000/svg" width="3000" height="1980" viewBox="0 0 1500 990" font-family="Arial,sans-serif"><rect width="1500" height="990" fill="#081521"/>';
function text(x,y,t,n=23,c='#fff4df',a='start'){s+='<text x="'+x+'" y="'+y+'" font-size="'+n+'" fill="'+c+'" text-anchor="'+a+'">'+t+'</text>'}
const mint='#90e3cf',pale='#b8cfdf';
text(65,58,'MOJULO    /    PHYSICAL CAPABILITIES     +     STUDY 19',20,mint)
text(65,133,'Same depth at release, different histories',55)
text(65,186,'Measured surface depression in millimetres   ·   Each view shows the same 40 × 48 cm bed from above.',24,pale)
for(const [j,label] of ['Contact area','After release','After 10 minutes'].entries())text(517+j*355,251,label,25,mint,'middle')
for(const [i,id] of ['sole','recovering','wide','ring'].entries()){
 const r=m[id],y=272+i*157;
 text(65,y+56,['Retaining','Recovering','Wider contact','Ring contact'][i],27)
 text(65,y+94,['800 N  /  40 kPa','800 N  /  40 kPa','800 N  /  10.7 kPa','592 N  /  40 kPa'][i],21,pale)
 const patch=new Set(r.patch.map(([x,z])=>x+40*z));
 for(const [j,field] of ['start','free','late'].entries()){
 const x=401+j*355;
 s+='<rect x="'+x+'" y="'+y+'" width="120" height="144" fill="#193549"/>';
 let d=0;
 for(let k=0;k<1920;k++){
 const v=-r[field][k]*1000;d=Math.max(v,d);
 if(j?v>.00001:patch.has(k))s+='<rect x="'+(x+k%40*3)+'" y="'+(y+Math.floor(k/40)*3)+'" width="3" height="3" fill="'+(!j?mint:v>6?'#ffb66e':'#d78c57')+'"/>';
 }
 text(x+135,y+78,j?d.toFixed(2)+' mm':patch.size+' cm²',22)
 }
}
text(65,954,'Simulated loam   /   1 second under load   /   600 seconds unloaded   /   Depth measured from the original surface',21,pale)
writeFileSync('Study-19.svg',s+'</svg>')
