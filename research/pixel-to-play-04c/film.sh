#!/bin/bash
set -eu
ffmpeg -v error -y -framerate 24 -i frames/%03d.jpg -vf "drawbox=x=0:y=460:w=iw:h=40:color=0x0a1018:t=fill,drawtext=text='KUROTANI    /    04C      ·      THE DISTANCE OF BELIEF':x=15:y=473:fontsize=14:fontcolor=0xbac9da,drawtext=text='STUDIO     /     24 FPS PLAYBACK':x=810:y=473:fontsize=14:fontcolor=0xbac9da" -pix_fmt yuv420p -c:v libx264 -crf 15 -movflags +faststart Kurotani-04C.mp4
