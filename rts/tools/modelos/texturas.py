"""Ida y vuelta de texturas para convertir.mjs.
  leer <entrada.webp> <salida> <tono r,g,b | ->     flotantes RGB; con tono: color lineal multiplicado (y a 1024 si es más grande)
  guardar <flotantes L*L*11> <salida> <L>           _c color · _n relieve · _m rojo = luces, verde = aspereza, azul = dónde va el color del bando
El metal pasa a color y aspereza: el juego no refleja el cielo en las unidades."""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
img = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))

if sys.argv[1] == 'leer':
    a = np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(np.float32) / 255
    if sys.argv[4] != '-': a = lin(a) * np.array([float(x) for x in sys.argv[4].split(',')], np.float32)
    k = a.shape[0] // 1024
    if k > 1: a = a.reshape(1024, k, 1024, k, 3).mean((1, 3))
    a.astype(np.float32).tofile(sys.argv[3]); print(a.shape[0])
else:
    L = int(sys.argv[4]); D = np.fromfile(sys.argv[2], np.float32).reshape(L, L, 11); sal = sys.argv[3]
    c, n, m, ao, marca = D[..., :3], D[..., 3:6], D[..., 6:9], np.clip(D[..., 9:10], 0, 1), np.clip(D[..., 10], 0, 1)
    c = c * (ao ** 1.35) * 1.08
    s = srgb(np.clip(c, 0, 1))
    # de lejos el detalle fino se vuelve gris: se levanta un poco el contraste local y el color
    b = np.asarray(img(s).filter(ImageFilter.GaussianBlur(4))).astype(np.float32) / 255
    s = s + (s - b) * .3; g = s @ np.array([.3, .59, .11], np.float32); s = g[..., None] + (s - g[..., None]) * 1.15
    img(s).save(sal + '_c.webp', quality=88, method=6)
    n = n / np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-6); img(n * .5 + .5).save(sal + '_n.webp', quality=84, method=6)
    img(np.stack([m[..., 0], np.clip(m[..., 1] * (1 - .25 * m[..., 2]), .3, 1), marca], 2)).save(sal + '_m.webp', quality=88, method=6)
    print(os.path.basename(sal), *(f'{s} {os.path.getsize(f"{sal}_{s}.webp") // 1024} KB' for s in 'cnm'))
