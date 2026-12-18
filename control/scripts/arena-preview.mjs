// From control/ run node scripts/arena-preview.mjs [path/to/astral.png].
import {readFileSync,writeFileSync} from 'node:fs';
import {holoArenaData} from '../lib/graph/tabletop/holo-arena.js';
import {holoChannelScript} from '../lib/graph/scene/channels/holo.js';
import {STADIUM_PRESETS} from '../lib/graph/stadium/stadium-words.js';
const art = process.argv[2] ? 'data:image/png;base64,'+readFileSync(process.argv[2]).toString('base64') : null;
const game = id => holoArenaData({game:id,level:'easy',seed:7,venue:'patron-dome',title:'Astral Circuit',players:1},{artwork:art});
const cfg=game('checkers');
const {artwork, ...bare}=cfg;
const channel=holoChannelScript(bare).replace('const HOLO_ARENA = '+JSON.stringify(bare).replace(/</g,'\\u003c')+';', 'const HOLO_ARENA = setup;').replace('const hosted = window.parent !== window;', 'const hosted = false;');
if (!channel.includes('HOLO_ARENA = setup')) throw Error('Arena template changed');
const vendor=name=>readFileSync(new URL('../public/vendor/three/'+name+'.min.js',import.meta.url),'utf8');
const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const mod=uri(vendor('three.module').replaceAll('"./three.core.min.js"', '"'+uri(vendor('three.core'))+'"'));
const file=readFileSync(new URL('../lib/graph/tabletop/arena-preview.html',import.meta.url),'utf8');
const setup={chess:{...game('chess'),artwork:undefined},checkers:bare};
const html=file.replace('/*VENDOR*/',()=>JSON.stringify(mod)).replace('/*GAMES*/',()=>JSON.stringify(setup).replace(/</g,'\\u003c')).replace('/*VENUE*/',()=>JSON.stringify(STADIUM_PRESETS['patron-dome'].bowl)).replace('/*ART*/',()=>JSON.stringify(artwork || null)).replace('/*CHANNEL*/',()=>channel);
writeFileSync('Astral-Arena.html',html);
