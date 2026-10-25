"""Turn the before/after screenshots into small WebP files for the report and the repo.

    python tools/book/to-webp.py reviews/gm-book-shots

Each <set>/NN-name.png becomes <set>/NN-name.webp, 1600 px wide (her 2560 px window scaled down), quality 82.
The PNGs stay on disk and out of git (reviews/gm-book-shots/.gitignore).
"""
import sys
from pathlib import Path
from PIL import Image

root = Path(sys.argv[1])
for png in sorted(root.glob("*/*.png")):
    img = Image.open(png).convert("RGB")
    w, h = img.size
    if w > 1600:
        img = img.resize((1600, round(h * 1600 / w)), Image.LANCZOS)
    out = png.with_suffix(".webp")
    img.save(out, "WEBP", quality=82, method=6)
    print(f"{out}  {out.stat().st_size // 1024} KB")
