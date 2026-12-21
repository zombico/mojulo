set -euo pipefail
src=$(cd "$(dirname "$0")" && pwd)
python "$src/audit.py"
for id in A B C D E F; do
  for i in 1 2 3 4 5; do
    convert "$id$i.png" -resize 1104 -quality 91 "$id$i.jpg"
  done
done
node "$src/build.mjs"
