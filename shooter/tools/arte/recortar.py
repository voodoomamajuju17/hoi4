"""Recorta los retratos: de la misma foto sobre negro y sobre blanco sale la transparencia exacta, pelos y antenas incluidos.
   python3 tools/arte/recortar.py entrada public/arte   (necesita Pillow y numpy)"""
import sys, glob, os
import numpy as np
from PIL import Image

ent, sal = sys.argv[1], sys.argv[2]
for f in sorted(glob.glob(f'{ent}/???_0.png')):
    t = os.path.basename(f)[:3]
    n, b = (np.asarray(Image.open(f'{ent}/{t}_{k}.png').convert('RGB')).astype(float) for k in (0, 1))
    fn, fb = n[:6, :6].mean((0, 1)), b[:6, :6].mean((0, 1))
    a = 1 - ((b - n) / np.maximum(fb - fn, 1)).mean(2)
    a = np.clip((a - .03) / .94, 0, 1)
    c = np.clip((n - fn * (1 - a[..., None])) / np.maximum(a[..., None], .02), 0, 255)
    im = Image.fromarray(np.dstack([c, a * 255]).astype('uint8'), 'RGBA')
    im = im.crop((140, 70, 700, 1190))  # la misma ventana para todos: así las diez figuras quedan a la misma escala
    im.save(f'{sal}/{t}.webp', quality=86, method=6)
    print(t, im.size, im.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox(), os.path.getsize(f'{sal}/{t}.webp') // 1024, 'KB')
