set -eu
g++ -std=c++17 -O2 -fopenmp hall.cpp -o hall -l:libembree4.so.4
g++ -std=c++17 cost.cpp -o cost
