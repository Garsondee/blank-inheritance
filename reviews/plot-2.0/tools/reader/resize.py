# Makes a reading-sized copy of one picture for the plot reader (C32): a JPEG no wider than the width asked for.
# python resize.py <source> <destination.jpg> <width>
import os
import sys

from PIL import Image

src, dst, width = sys.argv[1], sys.argv[2], int(sys.argv[3])
im = Image.open(src)
im = im.convert("RGB")
im.thumbnail((width, width * 8), Image.LANCZOS)
tmp = dst + ".tmp"
im.save(tmp, "JPEG", quality=86, optimize=True, progressive=True)
os.replace(tmp, dst)
