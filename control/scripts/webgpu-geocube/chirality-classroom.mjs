// Build an offline companion to the four classroom recipes. The engine owns the orbit math.
import {readFileSync, writeFileSync} from 'node:fs';
import {taijiRate, taijiOrbit} from '../../lib/graph/effects/taiji-field.js';
const page=readFileSync(new URL('./chirality-classroom.html',import.meta.url),'utf8');
writeFileSync(process.argv[2] || 'Chirality.html',page.replace('/*FIELD*/',()=>[taijiRate,taijiOrbit].join('\n')));
