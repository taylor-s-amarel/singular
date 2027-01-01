# Turns the raw pictures into the files a training script reads: cut-out photo, mask, depth, normals, part colours, skeleton view.
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__))); import numpy as np, OpenEXR, os, json; from PIL import Image, ImageDraw; from grade import agx
def exr(p):
    c = OpenEXR.File(p).channels(); 
    if 'RGBA' in c: return np.nan_to_num(np.asarray(c['RGBA'].pixels, np.float32))
    if 'RGB' in c: return np.nan_to_num(np.asarray(c['RGB'].pixels, np.float32))
    return {k: np.asarray(v.pixels, np.float32) for k, v in c.items()}
def film(x, ev=0., con=1.16, sat=1.14):
    y, I = agx(x*2**ev); y = np.clip(y, 0, 1); l = (y@np.array([.2126, .7152, .0722]))[..., None]; y = np.clip(y, 0, 1)**con; y = l**con+(y-l**con)*sat; return np.clip(y@I.T, 0, 1)
def cut(p, ev=.35): a = exr(p); al = np.clip(a[..., 3:], 0, 1); rgb = np.where(al > 1e-3, a[..., :3]/np.maximum(al, 1e-3), 0); return np.concatenate([film(rgb, ev), al], -1)
def on(im, bg): a = im[..., 3:]; return im[..., :3]*a+np.array(bg)*(1-a)
if __name__ == '__main__':
    fs = sys.argv[2:]; n = len(fs); c = 3; W = Image.new('RGB', (640*c, 640*((n+c-1)//c)))
    for i, f in enumerate(fs): W.paste(Image.fromarray((on(cut(f), (.32, .33, .32))*255).astype(np.uint8)), (640*(i % c), 640*(i//c)))
    W.save(sys.argv[1], quality=92)
