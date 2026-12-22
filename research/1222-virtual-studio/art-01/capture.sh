mkdir -p "$1"
folder=$1
shift
./camera "$@" > base.ppm
convert base.ppm -strip "$folder/base.png"
cp tags.bin names.json depth.ppm "$folder/"
