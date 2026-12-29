set -euo pipefail
export OMP_STACKSIZE=40M
ulimit -s 65536
g++ -std=c++17 -O3 -march=native -fopenmp -fno-math-errno extra.cpp -o experiment -l:libwebp.so.7
for b in 0 1;do for s in 1 2; do ./experiment $b $s 88 extra >/dev/null;done;done
