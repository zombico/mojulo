set -e
sed '/^void emit/,$d' sati >prefix
cat ../earth-05/base.cpp ../earth-05/close.h prefix prices >prices.cpp
g++ -I../earth-05 -O3 -march=native -ffp-contract=off -fno-math-errno -std=c++17 -fopenmp prices.cpp -o testprice
./testprice
