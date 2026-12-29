set -eu
f=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
b=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
run(){ ffmpeg -hide_banner -loglevel error -nostdin -y -filter_complex_threads 1 -threads 1 "$@"; }
layout="hstack,pad=1920:ih+80:0:80:color=0x101722,drawbox=x=958:y=0:w=4:h=ih:color=0x101722:t=fill,drawtext=fontfile=$b:fontsize=32:fontcolor=0xffcf94:text='Before':x=34:y=26,drawtext=fontfile=$b:fontsize=32:fontcolor=0xa5f1e5:text='After':x=994:y=26,drawtext=fontfile=$f:fontsize=23:fontcolor=0xbdcbdb:text='HARMONY 01    /    The Survey':x=923-tw:y=31,drawtext=fontfile=$f:fontsize=23:fontcolor=0xbdcbdb:text='HARMONY 02    /    The Highest Rung':x=1883-tw:y=31"
if [ "$1" = still ];then
 run -i finish/old/000.jpg -i finish/old/001.jpg -i finish/old/008.jpg -i finish/final/000.jpg -i finish/final/001.jpg -i finish/final/008.jpg -filter_complex "[0:v][1:v][2:v]vstack=inputs=3[l];[3:v][4:v][5:v]vstack=inputs=3[r];[l][r]$layout,drawbox=x=0:w=iw:h=4:y=618:color=0x101722:t=fill,drawbox=x=0:w=iw:h=4:y=1158:color=0x101722:t=fill" -frames:v 1 -q:v 1 Warlords-The-Highest-Rung.jpg
 convert Warlords-The-Highest-Rung.jpg -resize 940x sample.jpg
else
 run -framerate 12 -i motion/old/%03d.jpg -threads 1 -framerate 12 -i motion/final/%03d.jpg -filter_complex "[0:v][1:v]$layout,tpad=stop_mode=clone:stop_duration=0.75,format=yuv420p" -an -c:v libx264 -crf 15 -threads 3 -preset fast -movflags +faststart Warlords-The-Highest-Rung.mp4
fi
