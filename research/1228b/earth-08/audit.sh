set -e
g++ -O3 -march=native -fopenmp -ffast-math audit.cpp -o audit
./audit >audit.csv
