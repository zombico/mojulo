import { formBrush } from '../../../lib/graph/effects/rbrush-form.js';
import { readFileSync } from 'node:fs';
const brush=formBrush({seed:27,load:'wood',turns:.44,pressure:1,variation:.7});
const bytes=readFileSync(0), out=Buffer.alloc(bytes.length/3);
for(let i=0;i<bytes.length;i+=3){
  const z=bytes[i],y=bytes[i+1],x=bytes[i+2];
  out[i/3]=brush(x-47.5,y-47.5,(z+.5)/96)<-.18?1:0;
}
process.stdout.write(out);
