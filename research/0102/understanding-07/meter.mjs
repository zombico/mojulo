// Measure actual successful work-store file opens and sizes, independently of the replies.
import fs from 'node:fs/promises';
import {appendFileSync} from 'node:fs';
import {basename} from 'node:path';
import {syncBuiltinESMExports} from 'node:module';
const original=fs.open;
fs.open=async function(path,...args){
  const fd=await original(path,...args);
  const name=basename(String(path)),kind=/^(work|close|reason)_[a-f0-9]{64}$/.exec(name)?.[1];
  if(kind||String(path).startsWith(process.env.MOJULO_OUTCOMES_DIR+'/')){
    appendFileSync(process.env.BOOK_METER,JSON.stringify({kind:kind??'asset',name,bytes:(await fd.stat()).size})+'\n');
  }
  return fd;
};
syncBuiltinESMExports();
