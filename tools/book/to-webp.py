"""Turn the before/after screenshots into WebP files for the report and the repo.

    python tools/book/to-webp.py reviews/gm-book-shots

Each <set>/NN-name.png becomes two files: <set>/NN-name.webp at full size (her 2560 px window, for the report's
lightbox) and <set>/NN-name.small.webp, 1280 px wide, for the page itself. The PNGs stay on disk and out of git
(reviews/gm-book-shots/.gitignore).
"""
import sys
from pathlib import Path
from PIL import Image

root = Path(sys.argv[1])
for png in sorted(root.glob("*/*.png")):
    img = Image.open(png).convert("RGB")
    w, h = img.size
    full = png.with_suffix(".webp")
    img.save(full, "WEBP", quality=80, method=6)
    small = png.with_name(png.stem + ".small.webp")
    img.resize((1280, round(h * 1280 / w)), Image.LANCZOS).save(small, "WEBP", quality=80, method=6)
    print(f"{full}  {full.stat().st_size // 1024} KB, small {small.stat().st_size // 1024} KB")
