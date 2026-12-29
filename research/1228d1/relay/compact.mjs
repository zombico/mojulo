// Retain the mask and absolute RGB changes from live in scan order.
import {readFileSync,writeFileSync} from 'node:fs'
import {inflateSync,deflateSync} from 'node:zlib'
import assert from 'node:assert/strict'
const archive=JSON.parse(readFileSync('observations.json'))
const data={}
for(const {relay,phase} of archive.trials){
  let mask,live
  for(const condition of ['live','ready','linked']){
    const id=[relay,phase,condition].join('-')
    const src=inflateSync(readFileSync('frames/'+id+'.rgba.z'))
    assert.equal(src.length,616*546*4)
    const tags=src.filter((v,i)=>i%4===3)
    if(mask) assert.deepEqual(tags,mask)
    mask=tags
    if(condition==='live')live=src
    const dst=Buffer.alloc(src.length)
    let k=0
    for(let i=0;i<src.length;i+=4){
      if(!src[i+3]) continue
      for(let c=0;c<3;c++)dst[k+c]=Math.abs(live[i+c]-src[i+c])
      dst[k+3]=src[i+3]
      k+=4
    }
    data[id]=deflateSync(dst.subarray(0,k),{level:9}).toString('base64')
  }
}
writeFileSync('receivers.json',JSON.stringify(data,null,1)+'\n')
