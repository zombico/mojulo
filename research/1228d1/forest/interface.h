struct Sample13{float land,crown,lo,hi;};
struct Page13{
 float x,y,z;     // projected centre of enclosing box
 float dx,dy,dz;  // half extents incl. conservative leaf margin
 float r;         // mean leaf scale in pixels
 int known;       // already examined inherited groups out of 15
};
struct Known13{float ax,ay,az,bx,by,bz,r;unsigned mask;bool inherited;};
struct Input13{
 float move,yaw,sun,gust;  // absolute changes in metres, radians, radians, metres
 int activeLimit;
 vector<Sample13> bins;
 vector<Page13> pages;
 vector<Known13> known;
};
// vector<pair<int,int>> investigate(const vector<Input13>& futures);
