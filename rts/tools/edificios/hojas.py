"""Guarda una hoja de pinturas: python3 hojas.py <entrada cruda> <salida.webp> <ancho> <alto> <calidad> [achica]. La entrada son bytes RGB."""
import sys
from PIL import Image

ent, sal, w, h, q = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
im = Image.frombytes('RGB', (w, h), open(ent, 'rb').read())
if len(sys.argv) > 6:
    k = int(sys.argv[6])
    im = im.resize((w // k, h // k), Image.BOX)
im.save(sal, 'WEBP', quality=q, method=6)
