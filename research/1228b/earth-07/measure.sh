set -e
g++ -O3 -march=native -ffast-math -fopenmp measure.cpp -o measure
./measure >scale.csv
