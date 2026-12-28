set -eo pipefail
g++ -std=c++17 -O3 -fno-math-errno -march=native -fopenmp scene.cpp -o scene
node wind-cache.mjs > wind.cost
function film_pair(){
 ./scene "$1" "$2" 2>"$3.log" | ffmpeg -y -loglevel error -f rawvideo -s 1920x540 -pix_fmt rgb24 -framerate 30 -i - -threads 4 -crf 13 -preset veryfast -pix_fmt yuv420p "$3.mp4"
}
film_pair 150 ../earth-10/new.bin main
film_pair 150 transfer/new.bin second
