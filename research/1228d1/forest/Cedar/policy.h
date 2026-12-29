vector<pair<int,int>> investigate(const vector<Input13>& futures) {
    // Approximate a page by a field of expected shadow areas, in bin units.
    constexpr int W=192, N=W*W;
    struct Tap { int bin; float gain, load; };
    struct Choice { int frame,page,first,last; float weight; };
    vector<Tap> taps;
    vector<Choice> choices;
    vector<float> left(N*futures.size(),0);
    vector<float> effort(futures.size(),0);
    int total=0;
    auto above=[](const Sample13& s,float z,float h) {
        // Smooth depth test against the distribution of lit tap heights.
        float mid=.5f*(s.hi+s.lo), spread=.5f*(s.hi-s.lo);
        float v=(z-mid)/sqrtf(h*h+spread*spread+.001f);
        v=min(1.f,max(-1.f,v));
        return .5f+v*(.64f-.14f*v*v);
    };
    for(int f=0;f<int(futures.size());++f) {
        const auto &a=futures[f];
        total+=int(a.pages.size());
        float change=a.move+11*a.yaw+9*a.sun+3*a.gust;
        if(change<=0 || a.activeLimit<=0) continue;
        float trust=.12f+.88f*change/(change+.53f);
        vector<float> old(N,0);
        for(const auto &g:a.known) {
            if(!g.mask) continue;
            // Bilinear splat of mean leaf area along the masked segment.
            float area=(g.inherited ? .32f : .105f)*g.r*g.r/64;
            for(int j=0;j<16;++j) if(g.mask&(1u<<j)) {
                float u=(j+1)*.0625f;
                float x=(g.ax+(g.bx-g.ax)*u)*.125f-.5f;
                float y=(g.ay+(g.by-g.ay)*u)*.125f-.5f;
                if(x<=-1 || y<=-1 || x>=W || y>=W) continue;
                int ix=int(floorf(x)), iy=int(floorf(y));
                float z=g.az+(g.bz-g.az)*u;
                for(int b=iy;b<=iy+1;++b) for(int c=ix;c<=ix+1;++c) {
                    if(unsigned(b)>=W || unsigned(c)>=W) continue;
                    int k=b*W+c;
                    auto &s=a.bins[k];
                    if(s.lo<=s.hi) old[k]+=area*(1-fabsf(x-c))*(1-fabsf(y-b))
                                          *above(s,z,.023f*g.r);
                }
            }
        }
        for(int k=0;k<N;k++) {
            const auto &s=a.bins[k];
            if(s.lo>s.hi) continue;
            float value=1.24f*s.land+s.crown;
            // Slightly favor concentrated taps that can yield standout groups.
            if(value>0) left[N*f+k]=value*sqrtf(sqrtf(value))/(1+old[k]*(1+.23f*old[k]));
        }
        for(int i=0;i<int(a.pages.size());++i) {
            const auto &p=a.pages[i];
            int count=15-p.known;
            if(count<=0 || p.r<=0) continue;
            float w=max(5.f,p.dx+2), h=max(5.f,p.dy+2);
            int x0=max(0,int((p.x-w)*.125f)), x1=min(W-1,int((p.x+w)*.125f));
            int y0=max(0,int((p.y-h)*.125f)), y1=min(W-1,int((p.y+h)*.125f));
            if(x0>x1 || y0>y1) continue;
            // Separable, tapered box density, normalized on the full plane.
            float scale=4.65f*p.r*p.r*count*.70f/(w*h);
            int start=int(taps.size());
            for(int b=y0;b<=y1;++b) {
                float y=(8*b+4-p.y)/h;
                float row=scale*(1-y*y);
                if(row<=0) continue;
                for(int c=x0;c<=x1;++c) {
                    int k=b*W+c;
                    if(left[f*N+k]<=0) continue;
                    float x=(8*c+4-p.x)/w;
                    float box=row*(1-x*x);
                    if(box<=0) continue;
                    float area=box*sqrtf(box/scale)*above(a.bins[k],p.z,p.dz);
                    if(area<=0) continue;
                    taps.push_back({f*N+k,area/(1+.62f*area),.68f*area});
                }
            }
            if(start<int(taps.size())) {
                float quality=sqrtf(p.r)*sqrtf(15.f/count);
                choices.push_back({f,i,start,int(taps.size()),quality*trust});
            }
        }
    }
    // Lazy greedy search. Scores can only decrease as coverage grows.
    auto score=[&](const Choice &q) {
        float v=0;
        for(int i=q.first;i<q.last;++i) v+=left[taps[i].bin]*taps[i].gain;
        return v*q.weight/(1+effort[q.frame]);
    };
    vector<pair<float,int>> heap;
    for(int i=0;i<int(choices.size());++i) heap.emplace_back(score(choices[i]),i);
    make_heap(heap.begin(),heap.end());
    vector<pair<int,int>> answer;
    int limit=(total*12+99)/100;
    while(!heap.empty() && int(answer.size())<limit) {
        pop_heap(heap.begin(),heap.end());
        int index=heap.back().second;
        heap.pop_back();
        const auto &q=choices[index];
        float v=score(q);
        if(v<=0) continue;
        if(!heap.empty() && v<heap.front().first) {
            heap.emplace_back(v,index);
            push_heap(heap.begin(),heap.end());
            continue;
        }
        answer.emplace_back(q.frame,q.page);
        for(int i=q.first;i<q.last;++i) left[taps[i].bin]/=1+taps[i].load;
        effort[q.frame]+=5.f/futures[q.frame].activeLimit;
    }
    return answer;
}
