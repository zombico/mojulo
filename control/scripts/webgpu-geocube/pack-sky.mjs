// node scripts/webgpu-geocube/pack-sky.mjs world.webgpu.html sky.png out.html
// A post-export asset step. Keep large binaries outside the sketch manifest.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const [input,file,out]=process.argv.slice(2);
if(!out)throw Error('Supply a sky comparison HTML, a 2:1 sRGB PNG and a new HTML output path');
const html=readFileSync(input,'utf8');
const slot='<script type="application/json" id="panorama">null</script>';
if(!html.includes(slot))throw Error('Expected an unpacked WebGPU sky comparison');
const png=readFileSync(file);
if(png.length<33||png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('Expected PNG');
const width=png.readUInt32BE(16),height=png.readUInt32BE(20);
if(!height||width!==2*height||width>8192)throw Error('Expected a 2:1 panorama up to 8192 pixels wide');
const asset={width,height,projection:'equirectangular',colorSpace:'sRGB',role:'illustrative',
  sha256:createHash('sha256').update(png).digest('hex'),url:'data:image/png;base64,'+png.toString('base64')};
writeFileSync(out,html.replace(slot,slot.replace('null',JSON.stringify(asset))),{flag:'wx'});
console.log(asset.sha256);
