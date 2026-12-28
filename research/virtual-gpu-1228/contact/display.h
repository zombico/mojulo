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
