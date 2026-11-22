import sys
from PIL import Image, ImageDraw

# usage: montage.py out.png cols cellW cellH label1=file1 label2=file2 ... [--crop x0,y0,x1,y1]
out = sys.argv[1]
cols = int(sys.argv[2])
cw, ch = int(sys.argv[3]), int(sys.argv[4])
args = sys.argv[5:]
crop = None
if "--crop" in args:
    i = args.index("--crop")
    crop = [int(v) for v in args[i + 1].split(",")]
    args = args[:i] + args[i + 2:]
items = [a.split("=", 1) for a in args]
rows = (len(items) + cols - 1) // cols
sheet = Image.new("RGB", (cols * cw, rows * ch), (20, 20, 20))
d = ImageDraw.Draw(sheet)
for n, (label, path) in enumerate(items):
    im = Image.open(path).convert("RGB")
    if crop:
        im = im.crop(crop)
    im = im.resize((cw, ch), Image.LANCZOS)
    x, y = (n % cols) * cw, (n // cols) * ch
    sheet.paste(im, (x, y))
    d.rectangle((x, y, x + 9 * len(label) + 12, y + 20), fill=(0, 0, 0))
    d.text((x + 6, y + 4), label, fill=(255, 255, 255))
sheet.save(out)
print(out, sheet.size)
