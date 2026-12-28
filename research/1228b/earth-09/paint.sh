set -e
g++ -O3 -std=c++17 -fopenmp relief.cpp -o relief
./relief $(node -e "let m=require('./address.json');console.log(m.atlas.span,...m.bank,m.audit.identity.slice(0,8))")
