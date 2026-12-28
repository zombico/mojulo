#!/usr/bin/env bash
set -eu
node --input-type=module <<'JS'
import {readFileSync,writeFileSync} from 'node:fs'
const [a,b,r]=['before','after','ref'].map(k=>readFileSync(k+'.rgb'))
if([a,b,r].some(x=>x.length!==512*288*3*180))throw Error('Incomplete replay')
const out=Buffer.alloc(r.length)
for(let i=0;i<r.length;i+=3){
  let gain=0
  for(let c=i;c<i+3;c++)gain+=(a[c]-r[c])**2-(b[c]-r[c])**2
  const tone=gain>0?[36,238,208]:[255,102,77]
  const alpha=Math.min(1,Math.sqrt(Math.abs(gain)/3)/30)
  const bg=12+.23*r[i+1]
  for(let c=0;c<3;c++)out[i+c]=Math.round(bg+alpha*(tone[c]-bg))
}
writeFileSync('difference.rgb',out)
JS
args=()
for s in before after ref difference; do args+=(-f rawvideo -pixel_format rgb24 -s 512x288 -framerate 18 -i "$s.rgb"); done
bold=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
reg=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
ffmpeg -loglevel error -y "${args[@]}" -filter_complex "
[0:v]split[left][l];[1:v]split[mid][m];
[left][mid][2:v]hstack=inputs=3,pad=1536:812:0:112:color=0x10191e[main];
[l]crop=256:144:128:72,scale=512:288:flags=neighbor[lc];
[m]crop=256:144:128:72,scale=512:288:flags=neighbor[mc];
[lc][mc][3:v]hstack=inputs=3[zoom];
[main][zoom]overlay=0:464:format=rgb,
drawtext=fontfile=$bold:text='MOJULO   /   VIRTUAL GPU 08':fontcolor=0x76decc:fontsize=20:x=20:y=20,
drawtext=fontfile=$bold:text='01     Stationary':fontcolor=white:fontsize=22:x=542:y=18:enable='between(n,0,35)',
drawtext=fontfile=$bold:text='02     Moving shadow':fontcolor=white:fontsize=22:x=542:y=18:enable='between(n,36,71)',
drawtext=fontfile=$bold:text='03     Rapid camera turn':fontcolor=white:fontsize=22:x=542:y=18:enable='between(n,72,107)',
drawtext=fontfile=$bold:text='04     Sparring':fontcolor=white:fontsize=22:x=542:y=18:enable='between(n,108,143)',
drawtext=fontfile=$bold:text='05     Combined motion':fontcolor=white:fontsize=22:x=542:y=18:enable='between(n,144,179)',
drawtext=fontfile=$bold:text='Fixed split':fontcolor=white:fontsize=26:x=20:y=66,
drawtext=fontfile=$bold:text='Adaptive split':fontcolor=white:fontsize=26:x=532:y=66,
drawtext=fontfile=$bold:text='Full reference':fontcolor=white:fontsize=26:x=1044:y=66,
drawtext=fontfile=$reg:text='2× centre detail':fontcolor=white:fontsize=21:x=20:y=421,
drawtext=fontfile=$reg:text='2× centre detail':fontcolor=white:fontsize=21:x=532:y=421,
drawtext=fontfile=$bold:text='Adaptive closer':fontcolor=0x24eed0:fontsize=20:x=1044:y=421,
drawtext=fontfile=$bold:text='Fixed closer':fontcolor=0xff664d:fontsize=20:x=1308:y=421,
drawbox=x=510:y=112:w=4:h=640:color=0x10191e:t=fill,drawbox=x=1022:y=112:w=4:h=640:color=0x10191e:t=fill,
drawtext=fontfile=$reg:text='119,808 samples per frame':fontcolor=0xc9d6da:fontsize=20:x=20:y=774,
drawtext=fontfile=$reg:text='119,808 samples per frame':fontcolor=0xc9d6da:fontsize=20:x=532:y=774,
drawtext=fontfile=$reg:text='Grey indicates equal error':fontcolor=0xc9d6da:fontsize=20:x=1044:y=774,
format=yuv420p[out]" -map '[out]' -an -c:v libx264 -threads 4 -preset veryfast -crf 13 -movflags +faststart Shrine-08.mp4
