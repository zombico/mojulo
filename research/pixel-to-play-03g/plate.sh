#!/bin/bash
set -eu
ffmpeg -v error -y -i frames/cedar001.png -i frames/cedar003.png -i frames/cedar005.png -i frames/slate001.png -i frames/slate003.png -i frames/slate005.png -filter_complex "
[0:v]scale=512:288[a];[1:v]scale=512:288[b];[2:v]scale=512:288[c];
[3:v]scale=512:288[d];[4:v]scale=512:288[e];[5:v]scale=512:288[f];
[a][b][c][d][e][f]xstack=inputs=6:layout=0_0|524_0|1048_0|0_329|524_329|1048_329:fill=0x0b121b,
pad=1592:741:16:106:0x0b121b,
drawtext=text='Kurotani    /    Someone Lives Here':x=16:y=16:fontsize=28:fontcolor=0xffdfb5,
drawtext=text='03G     /     HUMANJI':x=1372:y=22:fontsize=16:fontcolor=0xbad1de,
drawtext=text='01    /    Outage spotted':x=16:y=71:fontsize=19:fontcolor=0xceedff,
drawtext=text='02    /    Lantern relit':x=540:y=71:fontsize=19:fontcolor=0xffda9c,
drawtext=text='03    /    Patrol resumed':x=1064:y=71:fontsize=19:fontcolor=0xa1e9c8,
drawtext=text='CEDAR':x=29:y=120:fontsize=14:fontcolor=white:box=1:boxcolor=0x0b121b@0.8:boxborderw=7,
drawtext=text='SLATE':x=29:y=449:fontsize=14:fontcolor=white:box=1:boxcolor=0x0b121b@0.8:boxborderw=7[out]" -map "[out]" -frames:v 1 Kurotani-03G.png
