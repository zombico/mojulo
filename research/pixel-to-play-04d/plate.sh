#!/bin/bash
set -eu
ffmpeg -v error -y -i stills/reed-c-eyes.png -i stills/reed-eyes.png -i stills/flint-c-eyes.png -i stills/flint-eyes.png -filter_complex "
[0]crop=644:312:94:156[a];[1]crop=644:312:94:156[b];[2]crop=644:312:94:156[c];[3]crop=644:312:94:156[d];
[a][b][c][d]xstack=inputs=4:layout=0_0|656_0|0_358|656_358:fill=0x0b1119,pad=1332:784:16:98:0x0b1119,
drawtext=text='Kurotani    /    The Drape':x=16:y=14:font=DejaVuSerif:fontsize=30:fontcolor=0xffdeaf,
drawtext=text='PIXEL TO PLAY     /     04D':x=1090:y=22:fontsize=16:fontcolor=0xbccee3,
drawtext=text='REED     /     04C':x=16:y=66:fontsize=17:fontcolor=0xbad8f6,
drawtext=text='REED     /     04D':x=672:y=66:fontsize=17:fontcolor=0xffdfaa,
drawtext=text='FLINT     /     04C':x=16:y=425:fontsize=17:fontcolor=0xbad8f6,
drawtext=text='FLINT     /     04D':x=672:y=425:fontsize=17:fontcolor=0xffdfaa[out]" -map "[out]" -frames:v 1 Kurotani-04D.png
