set -eo pipefail
g++ -O3 -ffast-math -fopenmp -march=native -std=c++17 scene.cpp -o scene
./scene 150 | ffmpeg -y -loglevel error -f rawvideo -s 1920x540 -pix_fmt rgb24 -framerate 30 -i - -threads 4 -crf 14 -preset veryfast -pix_fmt yuv420p raw.mp4
