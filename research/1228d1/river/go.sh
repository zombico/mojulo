#!/bin/bash
set -euo pipefail
export OMP_STACKSIZE=40M
ulimit -s 65536
mkdir -p out plates
python3 build.py
g++ -std=c++17 -O3 -march=native -fopenmp -fno-math-errno run.cpp -o run -l:libwebp.so.7
mkdir -p out
for b in 0 1;do for s in 2 1 0;do
 echo "$b $s $(date)"
 ./run $b $s 88 | ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgb24 -s 960x540 -r 24 -i pipe:0 -vf "scale=out_color_matrix=bt709,format=yuv420p" -color_primaries bt709 -color_trc bt709 -colorspace bt709 -vcodec libx264 -threads 3 -crf 14 -preset veryfast -an out/$b$s.mp4
done;done
printf "file '%s.mp4'\n" 00 01 02 10 11 12 >out/playlist.txt
ffmpeg -y -v error -f concat -safe 0 -i out/playlist.txt -c copy -movflags +faststart Riverlight.mp4
