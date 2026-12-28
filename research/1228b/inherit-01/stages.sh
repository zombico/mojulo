set -eo pipefail
./scene 5 ../earth-10/new.bin passes 2>passes.log |ffmpeg -loglevel error -threads 2 -y -f rawvideo -s 1920x540 -pix_fmt rgb24 -framerate 30 -i - -threads 3 -c:v libx264 -crf 12 -preset veryfast -pix_fmt yuv420p passes.mp4
