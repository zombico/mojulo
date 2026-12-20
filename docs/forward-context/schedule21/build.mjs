import fs from 'node:fs';
const load=p=>fs.readFileSync(p,'utf8');
const rows=JSON.parse(load('sweep.json')),matrix=Array.from({length:5},()=>[0,0,0]);
for(let i=0;i<rows.length;i+=2)matrix[rows[i].faults][Math.sign(rows[i].time-rows[i+1].time)+1]++;
fs.writeFileSync('Mojulo-Scheduler-21.html',load('viewer.html').replace('/*DATA*/',JSON.stringify(JSON.parse(load('results.json')))).replace('/*MATRIX*/',JSON.stringify(matrix)));
