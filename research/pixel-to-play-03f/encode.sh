#!/bin/sh
set -eu
test -f frames/cedar071.jpg
test -f frames/slate071.jpg
ffmpeg -v error -y -framerate 24 -i frames/cedar%03d.jpg -framerate 24 -i frames/slate%03d.jpg \
 -filter_complex "[0:v][1:v]concat=n=2:v=1:a=0,format=yuv420p[out]" -map "[out]" \
 -c:v libx264 -crf 16 -preset medium -movflags +faststart Kurotani-03F.mp4
ffprobe -v error -select_streams v -show_entries stream=width,height,duration,nb_frames Kurotani-03F.mp4
