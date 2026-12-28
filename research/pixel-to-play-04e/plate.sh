#!/bin/bash
set -eu
ffmpeg -v error -y -i stills/original-gaze.png -i stills/lantern-gaze.png -i stills/moon-gaze.png -filter_complex "
[0]crop=510:438:193:48[a];[1]crop=510:438:193:48[b];[2]crop=510:438:193:48[c];
[a][b][c]xstack=inputs=3:layout=0_0|522_0|1044_0:fill=0x0b1119,pad=1586:554:16:100:0x0b1119,
drawtext=text='Kurotani    /    Under the Brim':x=16:y=14:font=DejaVuSerif:fontsize=31:fontcolor=0xffdeaf,
drawtext=text='PIXEL TO PLAY     /     04E       ·       LIVE 3D':x=1175:y=22:fontsize=16:fontcolor=0xbccee3,
drawtext=text='04D     /     REED':x=16:y=68:fontsize=17:fontcolor=0xbad8f6,
drawtext=text='04E     /     LANTERN':x=538:y=68:fontsize=17:fontcolor=0xffdfaa,
drawtext=text='04E     /     MOON':x=1060:y=68:fontsize=17:fontcolor=0xbad8f6[out]" -map "[out]" -frames:v 1 Kurotani-04E.png
