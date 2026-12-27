"""Fotos de los mapas a webp y portada con las diez facciones, a partir de lo que sacan mapas.cjs y retratos.cjs.
   python3 tools/arte/achicar.py mapas carpeta public/arte      carpeta/<mapa>_<fase>.png  ->  <mapa>.webp
   python3 tools/arte/achicar.py portada fondo.png public/arte  usa public/arte/<FAC>.webp ->  portada.webp"""
import sys, glob, os, re
from PIL import Image, ImageEnhance, ImageFilter, ImageChops

que, ent, sal = sys.argv[1:4]
if que == 'mapas':
    for f in sorted(glob.glob(f'{ent}/*.png')):
        m = re.sub(r'(_[\d.]+)?\.png$', '', os.path.basename(f))
        im = Image.open(f).convert('RGB').point(lambda v: int(255 * (v / 255) ** .8))
        ImageEnhance.Color(im).enhance(1.12).save(f'{sal}/{m}.webp', quality=78, method=6)
        print(m, os.path.getsize(f'{sal}/{m}.webp') // 1024, 'KB')
else:
    W, H = 1920, 1080
    fondo = Image.open(ent).convert('RGB').resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(2.2))
    fondo = ImageEnhance.Brightness(fondo).enhance(1.12)
    def pone(t, x, alto, y, luz):
        im = Image.open(f'{sal}/{t}.webp').resize((alto // 2, alto), Image.LANCZOS); a = im.getchannel('A')
        c = ImageChops.multiply(im.convert('RGB'), Image.new('RGB', im.size, luz))
        # canto de luz del sol: el borde de la figura corrido unos píxeles
        b = ImageChops.subtract(a, ImageChops.offset(a, -4, 3)).filter(ImageFilter.GaussianBlur(1.6)).point(lambda v: int(v * .55))
        c = Image.composite(Image.new('RGB', im.size, (255, 196, 128)), c, b)
        s = Image.new('RGB', im.size, (12, 14, 16)); fondo.paste(s, (x + 14, y + 10), a.filter(ImageFilter.GaussianBlur(16)).point(lambda v: int(v * .5)))
        fondo.paste(c, (x, y), a)
    for t, x in (('SHD', -30), ('HSN', 318), ('NAS', 672), ('ZAL', 1024), ('APF', 1366)): pone(t, x, 900, 128, (214, 196, 184))
    for t, x in (('FCU', 60), ('NRE', 400), ('EFE', 760), ('ASC', 1110), ('ZJP', 1440)): pone(t, x, 1250, 225, (255, 238, 222))
    fondo.save(f'{sal}/portada.webp', quality=80, method=6); print('portada', os.path.getsize(f'{sal}/portada.webp') // 1024, 'KB')
