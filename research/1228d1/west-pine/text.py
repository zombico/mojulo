from PIL import Image,ImageDraw,ImageFont
a=Image.new('L',(640,256));g=ImageDraw.Draw(a)
def title(y,s,w):
 f=ImageFont.truetype('DejaVuSerif-Bold.ttf',w)
 g.text((320,y),s,font=f,anchor="mm",fill=255)
title(43,'P O S T',85);title(133,'WEST   &   PINE',53)
g.line([(40,168),(600,168)],fill=255,width=4);title(204,'COLLECTION    6 PM',39)
open('type.raw','wb').write(a.tobytes())
