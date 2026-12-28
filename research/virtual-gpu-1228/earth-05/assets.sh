set -eu
for i in pine maple birch; do
  convert "../atlas/baked/$i.webp" -trim +repage -resize 160x160! -depth 8 "rgba:$i.raw"
done
