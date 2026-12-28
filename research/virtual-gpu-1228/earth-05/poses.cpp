// Called after the Earth renderer and its original allocation code in check.sh.
int main() {
  omp_set_num_threads(3);
  prepare();
  cout << setprecision(numeric_limits<float>::max_digits10);
  for (int k=0; k<6; k++) {
    push=0;
    build(k);
    shade(k,false);
    sort(seeds.begin(),seeds.end(),[](auto& a,auto& b){ return a.z>b.z; });
    float t=(k==5?114.f:62.f)/119.f;
    render(k,t,img);
    rangeAt[k]=hit;
    fill(prevMode,prevMode+M,-1);
    for (int j=118; j<120; ++j) {
      push=1;
      clockT=j/30.f;
      candidates(k,t);
      Trial cost[M]={};
      for (int m=0;m<M;++m) for (int y=5;y<P;y+=10) for (int x=5;x<P;x+=10) {
        int l=idx(m,x,y);
        cost[m].e[0]+=loss(low[l],refRGB[l])/16;
        cost[m].e[1]+=loss(lightOnly[l],refRGB[l])/16;
      }
      decide(cost,mode);
      for (int m=0;m<M;++m)
        cout << cost[m].e[0] << ' ' << cost[m].e[1] << ' ' << mode[m] << '\n';
    }
  }
}
