set -eu
node export.mjs
g++ -O3 camera.cpp -o camera
bash capture.sh bridge 4 4 14 0 -1 0
bash capture.sh hill 23 6 3 18 5.85 -9
sha256sum -c freeze.txt
for d in A B C;do cp bridge/* "$d/"; (cd "$d";python paint.py);done
cp hill/* next/
(cd next;python paint.py)
python build.py
