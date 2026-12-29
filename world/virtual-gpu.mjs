import {pixels} from './pixels.mjs'
import { deflateSync,crc32 } from 'node:zlib'

// CPU backend. Orthographic projection, two-sided diffuse lighting and depth test.
function chunk(type,bytes) {
  const data=Buffer.concat([Buffer.from(type),bytes])
  const out=Buffer.alloc(data.length+8)
  out.writeUInt32BE(bytes.length)
  data.copy(out,4)
  out.writeUInt32BE(crc32(data),data.length+4)
  return out
}
export function png(w,h,rgb) {
  const header=Buffer.alloc(13)
  header.writeUInt32BE(w)
  header.writeUInt32BE(h,4)
  header[8]=8
  header[9]=2
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
    chunk('IDAT',deflateSync(rgb)),chunk('IEND',Buffer.alloc(0))])
}

export function raster(mesh,angle) {
  const {w,h,rgb}=pixels(mesh,angle)
  return png(w,h,rgb)
}
