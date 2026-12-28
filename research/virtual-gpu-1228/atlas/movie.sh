set -eo pipefail
for n in {1..8};do python film.py && break; done
test "$(ls part*.mjpg|wc -l)" -eq 32
cat part*.mjpg | ffmpeg -loglevel error -y -f image2pipe -framerate 30 -vcodec mjpeg -i - -c:v libx264 -threads 3 -preset veryfast -crf 17 -pix_fmt yuv420p -movflags +faststart ../Atlas-Descent-01.mp4
