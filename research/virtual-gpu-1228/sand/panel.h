extern "C" {
void* cairo_image_surface_create_for_data(unsigned char*,int,int,int,int);
void* cairo_create(void*);
void cairo_destroy(void*); void cairo_surface_destroy(void*);void cairo_surface_flush(void*);
void cairo_select_font_face(void*,const char*,int,int);void cairo_set_font_size(void*,double);
void cairo_move_to(void*,double,double);void cairo_show_text(void*,const char*);
void cairo_set_source_rgba(void*,double,double,double,double);
void cairo_rectangle(void*,double,double,double,double);void cairo_fill(void*);
void cairo_line_to(void*,double,double);void cairo_stroke(void*);void cairo_set_line_width(void*,double);
}
const int WW=1280,HH=616,frames=240;
void movie(int d,int k,RGB* buf,int active){
 static vector<unsigned> canvas(WW*HH,0xff10161a);
 for(int i=0;i<WW*480;i++){
 RGB c=buf[i];canvas[WW*72+i]=0xff000000|(c.r<<16)|(c.g<<8)|c.b;
 }
 auto surface=cairo_image_surface_create_for_data((U*)canvas.data(),1,WW,HH,WW*4);auto c=cairo_create(surface);
 auto color=[&](int v,float a=1.f){cairo_set_source_rgba(c,((v>>16)&255)/255.,((v>>8)&255)/255.,(v&255)/255.,a);};
 auto box=[&](int x,int y,int w,int h,int rgb){color(rgb);cairo_rectangle(c,x,y,w,h);cairo_fill(c);};
 auto label=[&](int x,int y,int size,const char* str,int rgb,bool bold=false){
 cairo_select_font_face(c,"DejaVu Sans",0,bold);cairo_set_font_size(c,size);color(rgb);
 cairo_move_to(c,x,y);cairo_show_text(c,str);
 };
 int dark=0x10161a,cream=0xf2ece2,gold=0xeec082,dim=0x9eafaf;
 box(0,0,WW,72,dark);box(0,552,WW,64,dark);box(639,72,2,480,dark);

 label(24,29,14,"BEFORE     /     UNDISTURBED",dim,true);
 label(24,55,22,materials[d],cream,true);
 label(664,29,14,"AFTER     /     SAME SURFACE",gold,true);
 label(664,55,22,labels[active],cream,true);
 label(1050,42,15,"DIGITAL SAND    /    03",dim,true);
 for(int n=0;n<6;n++){
 int x=22+206*n;
 box(x,566,191,3,n<=active?gold:0x364247);
 label(x,593,16,labels[n],n==active?gold:dim,n==active);
 }
 cairo_surface_flush(surface);cairo_destroy(c);cairo_surface_destroy(surface);
 fwrite(canvas.data(),4,canvas.size(),stdout);
}
