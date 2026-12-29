#!/bin/sh
set -eu
font=${FONT:-/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf}
ffmpeg -loglevel error -y -framerate 12 -i frames/source%03d.jpg -framerate 12 -i frames/live%03d.jpg -filter_complex "
[0:v]crop=512:576:256:0[left];
[1:v]split=2[a][b];
[a]trim=end_frame=72,crop=512:576:256:0[right];
[left][right]hstack=inputs=2,drawbox=x=511:y=0:w=2:h=576:color=0xfff3e3:t=fill,
drawtext=fontfile=$font:text='VESPER   /   01':fontsize=14:x=21:y=21:fontcolor=white:box=1:boxcolor=0x29172d@.84:boxborderw=9,
drawtext=fontfile=$font:text='VESPER   /   02':fontsize=14:x=533:y=21:fontcolor=white:box=1:boxcolor=0x29172d@.84:boxborderw=9[split];
[b]trim=start_frame=72,setpts=PTS-STARTPTS[full];
[split][full]concat=n=2:v=1:a=0[out]" -map '[out]' -r 12 -pix_fmt yuv420p -c:v libx264 -crf 15 -threads 3 -movflags +faststart "${1:-Iris-Vesper-02.mp4}"
