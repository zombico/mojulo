vector<pair<int,int>> investigate(const vector<Input13>& futures) {
    constexpr int side = 192, size = side * side;
    int total = 0;
    for (auto& f : futures) total += (int)f.pages.size();
    const int cap = (12 * total + 99) / 100;
    auto unit = [](float x) {return min(1.f, max(0.f, x));};

    // Each revision has its own sequence of decreasing marginal gains.
    struct Cell { int index; float mass, value, depth; };
    struct Offer { int start, end; float scale; int updated; };
    using Bid = pair<float,int>;
    vector<vector<Bid>> queues;
    for (const auto& f : futures) {
        queues.emplace_back();
        float drift = f.move + 11*f.yaw + 8*f.sun + 2*f.gust;
        if (drift <= 0 || f.activeLimit <= 0 || f.bins.size() < size) continue;
        float confidence = .23f + .77f * drift / (drift + .24f);

        // Approximate the fraction already in shadow. Fractional splats
        // account for both the offset from the stem and the finite leaf.
        vector<float> depth(size,0);
        for (const auto& k : f.known) {
            if (!k.mask) continue;
            float area = (.30f/64) * k.r*k.r * (k.inherited ? .91f : .48f);
            for (int j=1; j<=16; ++j) {
                if (!(k.mask & (1u << (j-1)))) continue;
                float t = j/16.f;
                float x = (k.ax + t*(k.bx-k.ax))/8 - .5f;
                float y = (k.ay + t*(k.by-k.ay))/8 - .5f;
                float z = k.az + t*(k.bz-k.az);
                if (x<=-1 || y<=-1 || x>=side || y>=side) continue;
                int ix = (int)floor(x), iy = (int)floor(y);
                for (int v=iy; v<=iy+1; ++v)
                    for (int u=ix; u<=ix+1; ++u) {
                        if ((unsigned)v>=side || (unsigned)u>=side) continue;
                        int h = v*side+u;
                        auto& b = f.bins[h];
                        if (b.lo>b.hi) continue;
                        float p = unit((z-b.lo+.05f)/(b.hi-b.lo+.10f));
                        depth[h] += area*p*(1-abs(x-u))*(1-abs(y-v));
                    }
            }
        }
        vector<float> light(size);
        for (int h=0; h<size; ++h) light[h] = 1/(1+1.3f*depth[h]);

        vector<Cell> cells;
        cells.reserve(f.pages.size()*32);
        vector<Offer> pages(f.pages.size());
        vector<Bid> heap;
        auto score = [&](const Offer& a) {
            float mean=0, square=0;
            for (int h=a.start; h<a.end; ++h) {
                const auto& c = cells[h];
                float value = c.value * light[c.index];
                mean += c.mass * value;
                square += c.mass * value * value;
            }
            // Reward pages offering a few strong groups as well as pages
            // offering many moderate groups. Include empty space in both.
            return a.scale * (.50f*mean + .50f*sqrt(square));
        };
        for (int i=0; i<(int)f.pages.size(); ++i) {
            auto& p = f.pages[i];
            int n = 15-p.known;
            if (n<=0 || p.r<=0) continue;
            float dx = max(6.f,p.dx+1.f), dy = max(6.f,p.dy+1.f);
            float dz = max(.04f,p.dz*.76f);
            float area = p.r*p.r*(16*.30f/64);
            auto& a = pages[i];
            a.start = (int)cells.size();
            a.scale = area*sqrt((float)n)*(1+.027f*n);
            int left = max(0,(int)((p.x-dx)/8)), right=min(side-1,(int)((p.x+dx)/8));
            int top = max(0,(int)((p.y-dy)/8)), bottom=min(side-1,(int)((p.y+dy)/8));
            // Biquadratic density integrates to 16/15 on [-1,1].
            float norm = 56.25f/(dx*dy);
            for (int y=top; y<=bottom; ++y) {
                float v = (8*y+4-p.y)/dy;
                float ky = max(0.f,1-v*v);
                for (int x=left; x<=right; ++x) {
                    int h = y*side+x;
                    auto& b = f.bins[h];
                    if (b.lo>b.hi || b.lo>p.z+p.dz) continue;
                    float u = (8*x+4-p.x)/dx;
                    float kx = max(0.f,1-u*u);
                    float m = norm * kx*kx * ky*ky;
                    if (m<=0) continue;
                    float gap = b.hi-b.lo;
                    float spread = max(2*dz,gap) + .3f*min(2*dz,gap);
                    float prob = unit(.5f+(p.z-.5f*(b.lo+b.hi))/spread);
                    float d = n*area*m*prob;
                    float val = (b.land+.76f*b.crown)*prob/(1+.28f*d);
                    if (val>0) cells.push_back({h,m,val,d});
                }
            }
            a.end = (int)cells.size();
            float bid=score(a);
            if (bid>0) heap.emplace_back(bid,i);
        }
        make_heap(heap.begin(),heap.end());
        auto& q = queues.back();
        while (!heap.empty() && (int)q.size()<cap) {
            pop_heap(heap.begin(),heap.end());
            auto [bid,i] = heap.back();
            heap.pop_back();
            auto& a = pages[i];
            if (a.updated != (int)q.size()) {
                a.updated = (int)q.size();
                bid = score(a);
                if (!heap.empty() && Bid{bid,i}<heap.front()) {
                    heap.emplace_back(bid,i);
                    push_heap(heap.begin(),heap.end());
                    continue;
                }
            }
            float saturation = 1.f + 4.f*q.size()/f.activeLimit;
            q.emplace_back(bid*confidence/saturation,i);
            for (int h=a.start; h<a.end; ++h) {
                auto& c = cells[h];
                light[c.index] /= 1 + .61f*c.depth;
            }
        }
    }
    vector<pair<int,int>> result;
    vector<int> next(queues.size());
    while ((int)result.size()<cap) {
        float best=0;
        int winner=-1;
        for (int i=0; i<(int)queues.size(); ++i) {
            if (next[i]>=(int)queues[i].size()) continue;
            float bid=queues[i][next[i]].first;
            if (bid>best) best=bid,winner=i;
        }
        if (winner<0) break;
        result.emplace_back(winner,queues[winner][next[winner]++].second);
    }
    return result;
}
