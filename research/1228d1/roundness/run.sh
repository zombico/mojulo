set -eu
g++ -std=c++17 -O2 -fopenmp hall.cpp -o round -l:libembree4.so.4
export OMP_NUM_THREADS=6
for v in 0 1 2;do for m in 0 1 2 3;do ./round "$m" "$v" 0 960 16 "$v$m.ppm";done;done |tee counts.csv
for m in 4 5;do ./round "$m" 0 0 960 16 "0$m.ppm";done |tee -a counts.csv
