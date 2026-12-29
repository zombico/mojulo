// One frame of the original six-way search. See snapshot.cpp for capture.
#include <bits/stdc++.h>
using namespace std;
#include "interface.h"
namespace Fir {
#include "Fir/policy.h"
}
namespace Ash {
#include "Ash/policy.h"
}
namespace Cedar {
#include "Cedar/policy.h"
}
template<class T> void getValue(T& x) {
  if(!cin.read(reinterpret_cast<char*>(&x),sizeof x)) throw runtime_error("Missing sample");
}
int count13() {
  int n; getValue(n);
  if(n<0 || n>500000) throw runtime_error("Invalid length");
  return n;
}
int main() {
  static_assert(sizeof(Sample13)==16 && sizeof(Page13)==32);
  vector<Input13> batch(6);
  int pages=0;
  for(auto& f:batch) {
    getValue(f.move);getValue(f.yaw);getValue(f.sun);getValue(f.gust);getValue(f.activeLimit);
    f.bins.resize(count13()); assert(f.bins.size()==192*192);
    for(auto& b:f.bins)getValue(b);
    f.pages.resize(count13());pages+=f.pages.size();
    for(auto& p:f.pages)getValue(p);
    f.known.resize(count13());
    for(auto& k:f.known) {
      getValue(k.ax);getValue(k.ay);getValue(k.az);getValue(k.bx);getValue(k.by);
      getValue(k.bz);getValue(k.r);getValue(k.mask);int prior;getValue(prior);k.inherited=prior;
    }
  }
  for(auto rank:{Fir::investigate,Ash::investigate,Cedar::investigate}) {
    auto order=rank(batch);
    int n=count13();
    assert(n==int(order.size()) && n<=(pages*12+99)/100);
    set<pair<int,int>> seen;
    for(auto entry:order) {
      int i,j;getValue(i);getValue(j);
      assert(i>=0 && i<6 && j>=0 && j<int(batch[i].pages.size()));
      assert(entry==make_pair(i,j) && seen.insert(entry).second);
    }
    cout<<n<<" ordered inspections matched\n";
  }
  assert(cin.peek()==EOF);
}
