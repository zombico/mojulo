import {readFileSync,writeFileSync} from 'node:fs';
import {fireKernel,resolveFire,firePropParts} from '../../lib/graph/fire/fire.js';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const config=resolveFire({sources:[{kind:'campfire',at:[0,0,0]}]});
const limbs=JSON.parse(read('taiji-cascade.html').match(/^const limbs=(.*);$/m)[1]);
const html=read('campfire.template.html')
  .replace('/*kernel*/',()=>fireKernel.toString())
  .replace('/*recipe*/',()=>JSON.stringify({config,parts:firePropParts(config.sources[0]),limbs}));
writeFileSync(new URL('campfire.html',import.meta.url),html);
