set -eo pipefail
export OMP_NUM_THREADS=3
for i in 0 1 2 3 4 5;do
 ./surface "$i" film <surface.txt | ffmpeg -v error -y -f rawvideo -pixel_format bgra -video_size 1280x616 -framerate 60 -i - -c:v libx264 -threads 3 -crf 17 -preset veryfast -pix_fmt yuv420p "part$i.mp4"
done
for i in 0 1 2 3 4 5;do echo file part$i.mp4;done > parts.txt
ffmpeg -v error -y -f concat -safe 0 -i parts.txt -c copy -movflags +faststart Digital-Sand-03.mp4
