set -e
XML=1 node --max-old-space-size=2048 audit.cjs "$1"
python validate.py < "$1/images.tmp"; rm "$1/images.tmp"
for i in 0 2; do python raster.py $1/frame$i.svg $1/frame$i.png; done
