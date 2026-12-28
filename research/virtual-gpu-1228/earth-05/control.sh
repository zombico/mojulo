set -e
sed '/^int main/,$d' experiment > common
cat base.cpp close.h common control >control.cpp
g++ -O3 -march=native -ffp-contract=off -fno-math-errno -std=c++17 -fopenmp control.cpp -o ablate
./ablate
