vector<pair<int,int>> investigate(const vector<Input13>& futures) {
    // Value each page by the residual demand in its projected footprint.
    constexpr int N = 192, A = N*N;
    struct Term { int bin; float value, keep; };
    struct Candidate { int f, p, begin, end; float weight; };
    int nf = (int)futures.size(), total = 0;
    for (auto &f : futures) total += (int)f.pages.size();
    vector<float> residual(nf*A), pressure(nf,1.f);
    vector<int> taken(nf);
    vector<Term> terms;
    terms.reserve(total*32);
    vector<Candidate> jobs;
    jobs.reserve(total);

    auto unit = [](float x){ return min(1.f,max(0.f,x)); };
    for (int i=0; i<nf; ++i) {
        auto &f = futures[i];
        float motion = f.move + 7.f*f.yaw + 12.f*f.sun + 4.f*f.gust;
        if (motion<=0 || f.activeLimit<=0) continue;
        float trust = .98f*motion/(motion+.14f) + .18f*motion/(motion+2);
        int base=i*A;
        // Approximate a leaf's displacement and area with a bilinear splat.
        // Inherited choices compete more strongly than newly exposed groups.
        for (auto &g : f.known) {
            float area = g.r*g.r*(g.inherited?.0041f:.0022f);
            for (int j=0; j<16; ++j) if ((g.mask>>j)&1u) {
                float t = (j+1)/16.f;
                float u = (g.ax+(g.bx-g.ax)*t)/8-.5f;
                float v = (g.ay+(g.by-g.ay)*t)/8-.5f;
                if (u<=-1 || v<=-1 || u>=N || v>=N) continue;
                float z = g.az+(g.bz-g.az)*t;
                int x0=(int)(u+1)-1, y0=(int)(v+1)-1;
                for (int y=max(y0,0);y<=min(y0+1,N-1);++y)
                    for (int x=max(x0,0);x<=min(x0+1,N-1);++x) {
                        int k=y*N+x;
                        auto &s=f.bins[k];
                        if (s.lo>s.hi || s.lo>z+.08f) continue;
                        float depth=unit((z+.08f-s.lo)/(.16f+s.hi-s.lo));
                        residual[base+k] += area*(1-abs(u-x))*(1-abs(v-y))*depth;
                    }
            }
        }
        for (int k=0; k<A; ++k) {
            auto &s=f.bins[k];
            float &r=residual[base+k];
            float taps = s.lo<=s.hi ? s.land+.83f*s.crown : 0.f;
            // Extra credit for dense patches that can yield high-value groups.
            r = taps>0 ? taps*sqrt(sqrt(taps))/(1+r+.24f*r*r) : 0.f;
        }
        for (int j=0; j<(int)f.pages.size(); ++j) {
            auto &p=f.pages[j];
            if (p.known>=15 || !(p.r>0)) continue;
            float a=p.dx+2, b=p.dy+2;
            int x0=max(0,int((p.x-a)/8)), x1=min(N-1,int((p.x+a)/8));
            int y0=max(0,int((p.y-b)/8)), y1=min(N-1,int((p.y+b)/8));
            float unknown=(15-p.known)/15.f;
            // Estimate expected layers at the peak from ellipse area,
            // within-group clustering and the integral of the two tapers.
            float layers=46.f*p.r*p.r*unknown/(a*b);
            float ia=1/a, ib=1/b;
            int start=(int)terms.size();
            for (int y=y0; y<=y1; ++y) {
                float v=(y*8+4-p.y)*ib;
                if (abs(v)>=1) continue;
                float row=layers*(1-v*v)*(1-.65f*v*v);
                for (int x=x0; x<=x1; ++x) {
                    int k=y*N+x;
                    auto &s=f.bins[k];
                    if (!residual[base+k] || s.lo>=p.z+p.dz) continue;
                    float u=(x*8+4-p.x)*ia;
                    if (abs(u)>=1) continue;
                    float mid=.5f*(s.lo+s.hi);
                    float h=.85f*p.dz+.41f*(s.hi-s.lo)+.02f;
                    float z=unit(.5f+.5f*(p.z-mid)/h);
                    float d=row*(1-u*u)*(1-.65f*u*u)*z;
                    if (d<=0) continue;
                    // Only some discovered groups make it through selection.
                    float value=d/(1+.33f*d);
                    terms.push_back({base+k,value,1-.42f*d/(1+.60f*d)});
                }
            }
            if ((int)terms.size()>start)
                jobs.push_back({i,j,start,(int)terms.size(),trust*(1.25f-.25f*unknown)});
        }
    }
    auto score = [&](int id) {
        auto &j=jobs[id];
        float sum=0;
        for (int n=j.begin; n<j.end; ++n)
            sum+=residual[terms[n].bin]*terms[n].value;
        return sum*j.weight*pressure[j.f];
    };
    // Scores can only decrease. Refresh stale upper bounds on demand.
    vector<pair<float,int>> heap;
    for (int i=0; i<(int)jobs.size(); ++i) heap.emplace_back(score(i),i);
    make_heap(heap.begin(),heap.end());
    vector<pair<int,int>> result;
    int cap=(12*total+99)/100;
    while (!heap.empty() && (int)result.size()<cap) {
        pop_heap(heap.begin(),heap.end());
        int id=heap.back().second;
        heap.pop_back();
        float s=score(id);
        if (!(s>0)) continue;
        if (!heap.empty() && s<heap.front().first) {
            heap.emplace_back(s,id);
            push_heap(heap.begin(),heap.end());
            continue;
        }
        auto &j=jobs[id];
        result.emplace_back(j.f,j.p);
        for (int n=j.begin;n<j.end;++n)
            residual[terms[n].bin]*=terms[n].keep;
        int q=++taken[j.f];
        pressure[j.f]=1.f/(1+1.35f*q/futures[j.f].activeLimit);
    }
    return result;
}
