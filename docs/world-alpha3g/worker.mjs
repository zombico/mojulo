import {pack,cpu,reduce} from './packed.mjs'

export function prepare({resources}) {
  return job=>{
    const batch=pack(resources.scene.rain,[job])
    const {evidence,follow}=reduce(batch,cpu(batch))[0]
    return {evidence,follow}
  }
}
