from probe import *
import io,base64
def packed(im):
 b=io.BytesIO()
 Image.fromarray(im.astype('uint8')).save(b,format='WEBP',quality=89,method=3)
 return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
