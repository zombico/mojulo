#!/bin/bash
set -eu
ffmpeg -v error -y -framerate 15 -i frames/cedar%03d.jpg -framerate 15 -i frames/slate%03d.jpg -filter_complex "
[0:v]pad=458:252:0:0:0x0b121b[a];
[a][1:v]hstack,pad=930:348:12:48:0x0b121b,
drawtext=text='KUROTANI    /    03G      +      SOMEONE LIVES HERE':x=16:y=15:fontsize=15:fontcolor=0xf8d6aa,
drawtext=text='CEDAR':x=387:y=16:fontsize=13:fontcolor=0xc6d9e7,drawtext=text='SLATE':x=851:y=16:fontsize=13:fontcolor=0xc6d9e7,
drawtext=text='01     /     Night patrol':x=16:y=314:fontsize=17:fontcolor=0xe8eff8:enable='lt(t,0.867)',
drawtext=text='02     /     The inn lantern goes dark':x=16:y=314:fontsize=17:fontcolor=0xf6c889:enable='gte(t,0.867)*lt(t,1.4)',
drawtext=text='03     /     Keeper approaches the dark lantern':x=16:y=314:fontsize=17:fontcolor=0xf6c889:enable='gte(t,1.4)*lt(t,2.85)',
drawtext=text='04     /     Bringing the flame within reach':x=16:y=314:fontsize=17:fontcolor=0xf6c889:enable='gte(t,2.85)*lt(t,3.7)',
drawtext=text='05     /     Lantern relit':x=16:y=314:fontsize=17:fontcolor=0xffdc99:enable='gte(t,3.7)*lt(t,4.3)',
drawtext=text='06     /     Returning to the patrol route':x=16:y=314:fontsize=17:fontcolor=0xf6c889:enable='gte(t,4.3)*lt(t,6.63)',
drawtext=text='07     /     Patrol resumed':x=16:y=314:fontsize=17:fontcolor=0x88e6bf:enable='gte(t,6.63)',format=yuv420p[out]" -map "[out]" -c:v libx264 -crf 15 -movflags +faststart Kurotani-03G.mp4
