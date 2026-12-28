set -euo pipefail
g++ -O3 -ffast-math -fopenmp -std=c++17 src/rock.cpp -o terrain-bake
OMP_NUM_THREADS=4 ./terrain-bake
# Keep the two horizontal components separate, even at sharp seams.
for layer in ore slope; do
 ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgb24 -s 3072x3072 -i "$layer.raw" -vf scale=2048:2048:flags=lanczos -pix_fmt yuvj444p -q:v 4 -frames:v 1 data/"$layer.jpg"
done
for pair in land:3072x3072 stone:1024x1024 mars:2048x1024; do
 name=${pair%:*}
 quality=2
 if [ "$name" = land ]; then quality=4; fi
 ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgb24 -s ${pair#*:} -i "$name.raw" -q:v "$quality" -frames:v 1 data/"$name.jpg"
done
convert -limit thread 1 data/land.jpg -resize 2048 -quality 91 data/land-small.jpg
mv data/land-small.jpg data/land.jpg
g++ -std=c++17 -O3 -ffast-math -fopenmp src/detail.cpp -o detail
OMP_NUM_THREADS=3 ./detail | ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgb24 -s 1024x1024 -i - -q:v 2 -pix_fmt yuvj444p -frames:v 1 data/field.jpg
