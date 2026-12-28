#!/bin/bash
set -eu
ffmpeg -v error -y -i stills/reed-a-portrait.png -i stills/reed-portrait.png -i stills/flint-a-portrait.png -i stills/flint-portrait.png -filter_complex "
[0]crop=644:468:94:0[a];[1]crop=644:468:94:0[b];[2]crop=644:468:94:0[c];[3]crop=644:468:94:0[d];
[a][b][c][d]xstack=inputs=4:layout=0_0|656_0|0_514|656_514:fill=0x0b1119,pad=1332:1096:16:98:0x0b1119,
drawtext=text='Kurotani    /    The Weight of Cloth and Steel':x=16:y=14:font=DejaVuSerif:fontsize=30:fontcolor=0xffdeaf,
drawtext=text='PIXEL TO PLAY     /     04B':x=1090:y=22:fontsize=16:fontcolor=0xbccee3,
drawtext=text='REED     /     04A':x=16:y=66:fontsize=17:fontcolor=0xbad8f6,
drawtext=text='REED     /     04B':x=672:y=66:fontsize=17:fontcolor=0xffdfaa,
drawtext=text='FLINT     /     04A':x=16:y=581:fontsize=17:fontcolor=0xbad8f6,
drawtext=text='FLINT     /     04B':x=672:y=581:fontsize=17:fontcolor=0xffdfaa[out]" -map "[out]" -frames:v 1 Kurotani-04B.png
