g++ -std=c++17 -O3 -ffast-math -march=native -fopenmp "$1.cpp" -o "$1" -l:libembree4.so.4
