"""Make a light WebP copy next to every PNG/JPG of the website (name.jpg -> name.jpg.webp).

The server sends the WebP copy instead of the original to every browser that accepts WebP, so pages,
database records and the admin's pictures keep using the usual .png/.jpg addresses.

    python frontend/scripts/optimize_images.py            # only missing or outdated copies
    python frontend/scripts/optimize_images.py --force    # redo all

Needs Pillow (pip install pillow). Run it after adding pictures to frontend/public, then rebuild.
"""
import os
import sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
MAX_SIDE = 2400          # wider than any place a picture is shown on the site
PHOTO_QUALITY = 90       # no visible blocks or colour smears, still much lighter than the JPG
ALPHA_QUALITY = 92       # pictures with transparency (logos, icons, cut-out characters)
force = '--force' in sys.argv

before = after = made = kept = 0
for folder, _, files in os.walk(ROOT):
    for name in files:
        if not name.lower().endswith(('.png', '.jpg', '.jpeg')):
            continue
        src = os.path.join(folder, name)
        dst = src + '.webp'
        if not force and os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
            continue
        im = Image.open(src)
        alpha = im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info)
        im = im.convert('RGBA' if alpha else 'RGB')
        if max(im.size) > MAX_SIDE:
            im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
        im.save(dst, 'WEBP', quality=ALPHA_QUALITY if alpha else PHOTO_QUALITY, method=6, use_sharp_yuv=True)
        size, new = os.path.getsize(src), os.path.getsize(dst)
        if new >= size * 0.9:
            os.remove(dst)  # not worth it: keep serving the original
            kept += 1
            continue
        before += size
        after += new
        made += 1

print(f'{made} WebP copies made, {kept} originals kept as they were')
if made:
    print(f'{before / 1048576:.1f} MB -> {after / 1048576:.1f} MB ({100 - after * 100 // before}% lighter)')
