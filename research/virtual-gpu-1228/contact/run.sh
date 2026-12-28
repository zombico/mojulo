#!/usr/bin/env bash
set -eo pipefail
root="$(cd "$(dirname "$0")/../../.." && pwd)"
dir="$root/research/virtual-gpu-1228/contact"
dest="${1:-contact-04-run}"
mkdir "$dest"
cd "$dest"
mkdir still reference
node "$dir/run.mjs"
g++ -std=c++17 -O3 -ffast-math -fopenmp "$dir/contact.cpp" -l:libwebp.so.7 -l:libcairo.so.2 -o contact
export OMP_NUM_THREADS=3
./contact <plan.txt
./contact verify <plan.txt
node "$dir/audit.mjs" --html
if [ "${2:-}" = movie ]; then
 ./contact movie <plan.txt | ffmpeg -v error -y -f rawvideo -pixel_format bgra -video_size 1280x872 -framerate 60 -i - -c:v libx264 -threads 3 -crf 17 -preset veryfast -pix_fmt yuv420p -movflags +faststart Digital-Sand-04.mp4
fi
