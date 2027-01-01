# Lay finished frames side by side with a short label on each. usage: label.py out.jpg cols w "id|label|note" ...
import os as _os; ROOT = _os.environ.get('SP_HOME') or _os.path.dirname(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))) # the folder that holds film, parts, test
import sys; from PIL import Image, ImageDraw, ImageFont, ImageFilter
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); L=[a.split('|') for a in sys.argv[4:]]; h=w*9//16; g=max(6,w//160); rows=(len(L)+cols-1)//cols
def font(s,b=700): f=ImageFont.truetype('/tmp/fam.ttf',s); 
W=Image.new('RGB',(w*cols+g*(cols-1),h*rows+g*(rows-1)),'#0d0b0a')
def F(s,wt):
    f=ImageFont.truetype('/tmp/fam.ttf',s)
    try: f.set_variation_by_axes([wt])
    except Exception: pass
    return f
for i,a in enumerate(L):
    im=Image.open(a[0] if '/' in a[0] else f'{ROOT}/film/fin/jpg/{a[0]}.jpg').convert('RGB').resize((w,h),Image.LANCZOS)
    if len(a)>1 and a[1]:
        sh=Image.new('L',(w,h),0); d=ImageDraw.Draw(sh); s=w//26; m=w//34; f1,f2=F(s,700),F(int(s*.66),500); y=h-m-s-(int(s*.95) if len(a)>2 and a[2] else 0)
        d.text((m,y),a[1],255,font=f1); 
        if len(a)>2 and a[2]: d.text((m,y+int(s*1.22)),a[2],255,font=f2)
        bl=sh.filter(ImageFilter.GaussianBlur(w//70)).point(lambda v:min(255,int(v*2.6))); im=Image.composite(Image.new('RGB',(w,h),'#0a0706'),im,bl.point(lambda v:int(v*.62))); im=Image.composite(Image.new('RGB',(w,h),'#fff4e6'),im,sh)
    W.paste(im,((i%cols)*(w+g),(i//cols)*(h+g)))
W.save(out,quality=92,subsampling=0); print(W.size)
