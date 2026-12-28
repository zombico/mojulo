#!/bin/bash
set -eu
ffmpeg -v error -y -i concept.png -i stills/reed-front.png -i stills/flint-front.png -filter_complex "
[0:v]crop=1138:940:174:0,scale=544:450[a];
[1:v]crop=652:540:127:0,scale=544:450[b];
[2:v]crop=652:540:127:0,scale=544:450[c];
[a][b][c]xstack=inputs=3:layout=0_0|556_0|1112_0:fill=0x0b1119,pad=1688:570:16:98:0x0b1119,
drawtext=text='Kurotani    /    The Swordsman':x=17:y=15:font=DejaVuSerif:fontsize=30:fontcolor=0xffdeaf,
drawtext=text='PIXEL TO PLAY   04A     /     HUMANJI':x=1328:y=22:fontsize=16:fontcolor=0xbccee3,
drawtext=text='IMAGEGEN     /     TARGET':x=17:y=66:fontsize=17:fontcolor=0xffdfaa,
drawtext=text='REED     /     LIVE 3D':x=572:y=66:fontsize=17:fontcolor=0xbad8f6,
drawtext=text='FLINT     /     LIVE 3D':x=1128:y=66:fontsize=17:fontcolor=0xbad8f6[out]" -map "[out]" -frames:v 1 Kurotani-04A.png
