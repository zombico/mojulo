set -eu
cd "$(dirname "$0")"
mkdir -p work
# Each invocation uses a fresh probe cache.
if [ -n "$(find work -maxdepth 1 -name '*.ppm' -print -quit)" ]; then
 mv work "work-$(date +%s)-$$"
 mkdir work
fi
bash compile.sh
g++ -std=c++17 bake.cpp -o bake
./bake > parts.json
python3 probe.py
node choose.mjs
node check.mjs
python3 score.py > evidence.log
python3 guard.py
python3 assemble.py
node example.mjs
