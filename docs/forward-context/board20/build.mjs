import fs from 'node:fs';
import {boards} from './data.mjs';
import {board} from './board.mjs';
const src=p=>fs.readFileSync(p,'utf8');
const scripts=['../resolve19/resolve.mjs','board.mjs','ui.js'].map(p=>src(p).replace(/^import .*$/gm,'').replaceAll('export function','function'));
const html=src('board.html').replace('/*APP*/',()=>['const boards='+JSON.stringify(boards)+';',...scripts].join('\n'));
fs.writeFileSync('Mojulo-PCB-20.html',html);
const {cat,description,goals}=boards[0];
fs.writeFileSync('Board-20.json',JSON.stringify(board(cat,description,{core:cat.core,revision:cat.revision,...Object.values(goals)[0]}),null,2)+'\n');
