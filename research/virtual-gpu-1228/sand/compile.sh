g++ -O3 -std=c++17 -fopenmp -ffast-math research/virtual-gpu-1228/sand/surface.cpp -l:libwebp.so.7 -l:libcairo.so.2 -o "${1:-surface}"
