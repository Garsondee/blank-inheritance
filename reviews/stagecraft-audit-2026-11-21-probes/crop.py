import sys
from PIL import Image

# usage: crop.py in.png out.png x0 y0 x1 y1 [scale]
src, dst = sys.argv[1], sys.argv[2]
x0, y0, x1, y1 = [int(v) for v in sys.argv[3:7]]
scale = float(sys.argv[7]) if len(sys.argv) > 7 else 1.0
im = Image.open(src).convert("RGB")
c = im.crop((x0, y0, x1, y1))
if scale != 1.0:
    resample = Image.NEAREST if scale >= 2 else Image.LANCZOS
    c = c.resize((int(c.width * scale), int(c.height * scale)), resample)
c.save(dst)
print(dst, c.size)
