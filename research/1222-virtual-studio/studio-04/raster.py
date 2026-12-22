import ctypes as c,sys
r=c.CDLL('librsvg-2.so.2');a=c.CDLL('libcairo.so.2')
p=c.c_void_p;i=c.c_int;d=c.c_double;z=c.c_char_p
def sig(lib,n,v,*args):
 f=getattr(lib,n);f.restype=v;f.argtypes=args;return f
class Box(c.Structure):_fields_=[(k,d) for k in 'xywh']
def paint(path,out):
 data=open(path,'rb').read()
 h=sig(r,'rsvg_handle_new_from_data',p,z,c.c_size_t,p)(data,len(data),None)
 assert h,path
 surf=sig(a,'cairo_image_surface_create',p,i,i,i)(0,960,540)
 ctx=sig(a,'cairo_create',p,p)(surf)
 assert sig(r,'rsvg_handle_render_document',i,p,p,p,p)(h,ctx,c.byref(Box(0,0,960,540)),None)
 assert sig(a,'cairo_surface_write_to_png',i,p,z)(surf,out.encode())==0
if __name__=='__main__':paint(*sys.argv[1:])
