set -eo pipefail
g++ -O3 -march=native -ffast-math -fopenmp patch.cpp -o patch
for n in 1 0;do
 ./patch "$n" | ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgb24 -s 960x540 -framerate 30 -i - -c:v libx264 -threads 2 -tune zerolatency -filter_threads 2 -crf 14 -preset veryfast -pix_fmt yuv420p -movflags +faststart take$n.mp4
done
