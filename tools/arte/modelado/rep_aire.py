"""Aviones de la República Última (2026-12-25): los hace la cooperativa en el galpón de las cosechadoras y con lo que hay, chapa de silo, cobre de los molinos y pintura gris de la
milicia. Son aviones de cuidar el pueblo, no de ir a buscar a nadie. Y son bobinas de Tesla: donde otros cuelgan un cañón, acá hay loza, cobre bobinado y un aro de aluminio con carga."""
from rep_tierra import *
from aereo import *
from lib_aire import pegar, densa, leyenda, en_lado, en_alas  # noqa: F401
from efe_estilo import Salva, misil  # noqa: F401
from rep_tierra import MATS as _R

MAR = True
PISO = -14.
ANIMS = {"idle": 96, "move": 96, "attack": 96}
_c = lambda c, c2, **k: dict(c=c, c2=c2, cm=.35, cu=.5, cb=.12, r=.6, me=.1, g=.5, s=.85, ba=0., pan=.7, pl=.42, fi=(204, 200, 190)) | k
MATS = {k: d | dict(ba=0.) for k, d in _R.items()} | {
    "casco": _c((152, 150, 141), (138, 136, 128)), "casco2": _c((92, 97, 87), (80, 85, 76), fi=(156, 158, 148)), "panza": _c((178, 175, 165), (166, 163, 153)),
    "chapa": dict(c=(166, 169, 167), c2=(148, 152, 151), cm=1.1, cu=.5, cb=.25, r=.4, me=.6, g=.5, s=1., ba=0., ox=.07, fi=(212, 214, 212)),
    "trigo": _R["trigo"] | dict(ba=0., ox=0., s=.8), "misil": dict(c=(196, 192, 180), r=.45, g=.3, s=.6, ba=0.), "llama": dict(c=(255, 206, 130), r=.3, g=0., s=0., ba=0.),
    "naranja": dict(c=(206, 158, 52), r=.5, g=.3, s=.6, ba=0.), "vidrio": dict(c=(24, 34, 36), r=.1, me=.4, g=0., s=.2, ba=0.), "marca": pintura((52, 60, 46)) | dict(pin=True), "marca_c": pintura((226, 222, 208)) | dict(pin=True), "llanta": dict(c=(206, 158, 52), r=.55, g=.5, s=1., ba=0.),
}
for _k in ("trigo_p", "verde_p", "blanco_p", "px1", "px2", "px3"):
    MATS[_k] = MATS[_k] | dict(pin=True)


def manchas(o, q, n, w, h, rd, c=.3, vale=None):
    """Camuflaje de cuadraditos sobre chapa curva; q(u, v, realce) y el recuadro w x h centrado. `vale(u, v)`: dónde se puede pintar."""
    j = 0
    for _ in range(n):
        m = rd.choice(("px1", "px1", "px2", "px3")); u, v = rd.uniform(-w / 2, w / 2), rd.uniform(-h / 2, h / 2)
        for _ in range(6):
            a = rd.choice((1, 2, 3)); x, y = round((u + rd.randint(-3, 3) * c) / c) * c, round((v + rd.randint(-2, 2) * c) / c) * c; j += 1
            for i in range(a):
                P = [(x + i * c, y), (x + (i + 1) * c, y), (x + (i + 1) * c, y + c), (x + i * c, y + c)]
                if all(abs(p[0]) <= w / 2 and abs(p[1]) <= h / 2 and (vale is None or vale(*p)) for p in P):
                    o.malla([q(*p, .012 + .0006 * j) for p in P], [(0, 1, 2, 3)], m)


def insignia(o, q, R, estrellas=12):
    """La columna sobre su disco de trigo, en pedazos chicos para que asiente en chapa curva. v: hacia el capitel."""
    pegar(o, q, [(R * .72 * math.cos(t), R * .72 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 28, endpoint=False)], "trigo_p", .012, 5)

    def tira(P, m, g, n=5):                                                 # P: (v, media manga)
        for (v0, a), (v1, b) in zip(P, P[1:]):
            k = max(1, int(n * (v1 - v0) / .5)); E = [(v0 + (v1 - v0) * i / k, a + (b - a) * i / k) for i in range(k + 1)]
            o.malla([q(s * w * R, v * R, g) for v, w in E for s in (-1, 0, 1)], [f for i in range(k) for f in ((3 * i, 3 * i + 1, 3 * i + 4, 3 * i + 3), (3 * i + 1, 3 * i + 2, 3 * i + 5, 3 * i + 4))], m)
    tira([(-.52, .3), (-.42, .3)], "verde_p", .024); tira([(-.42, .24), (-.34, .22)], "verde_p", .024); tira([(-.34, .2), (.34, .165), (.44, .27)], "verde_p", .024); tira([(.44, .31), (.54, .31)], "verde_p", .024)
    for x in (-.1, 0, .1):
        [o.malla([q((x + s * .014) * R, v * R, .034) for v in (a, b) for s in (-1, 1)], [(0, 1, 3, 2)], "trigo_p") for a, b in zip(np.linspace(-.32, .32, 6), np.linspace(-.32, .32, 6)[1:])]
    for i in range(estrellas):
        t = math.radians(90 + 360 / estrellas * i); estrella(o, q, (R * .92 * math.cos(t), R * .92 * math.sin(t)), R * .115, "blanco_p", .016)


def acanalar(A, paso=.24, alto=.035, desde=None):
    """Ala de `plano` con la chapa acanalada: mismas estaciones más las de las ondas, una arriba y otra abajo."""
    xs = [s[0] for s in A]; f = lambda x, i: float(np.interp(x, xs, [s[i] for s in A])); n = int((xs[-1] - xs[0]) / paso); S = []
    for k in range(n + 1):
        x = xs[0] + (xs[-1] - xs[0]) * k / n; w = alto * (1 if k % 2 else -1) if desde is None or x > desde else 0.; S.append((x, f(x, 1), f(x, 2), f(x, 3) + w, f(x, 4)))
    return S


def gruesa(o, P, x0, x1, m, ch=.08):
    """`losa` cerrada también del lado de x0 (sola, esa cara queda abierta). P en (y, z), antihorario visto desde +X."""
    o.losa(P, x0, x1, m, ch=ch); o.malla([(x0, y, z) for y, z in P[::-1]], [tuple(range(len(P)))], m)


def medio_torno(o, P, m, n=16, t0=-90., t1=90., c=(0, 0)):
    """Media vuelta alrededor de Y, lado derecho. P: [(radio, y)] de proa a popa mira hacia afuera; al revés, hacia adentro."""
    T = [math.radians(t0 + (t1 - t0) * k / n) for k in range(n + 1)]
    o.loft([[V([r * math.cos(t) + c[0], y, r * math.sin(t) + c[1]]) for t in T] for r, y in P], m, tapas=False)


def bobinado(o, F, y0, y1, n, r=.09, m="cobre", t0=-90, t1=90):
    """Espiras de cobre abrazadas al fuselaje F entre y0 e y1. Mitad derecha."""
    for k in range(n):
        y = y0 + (y1 - y0) * (k + .5) / n; o.tubo([en_piel(F, y, t, .02) for t in np.linspace(t0, t1, 13)], r, m, 4)


def rueda(o, p, R, w, m="goma"):
    """Rueda de avión, eje X."""
    o.torno(p, [(R * .62, -w * .5), (R * .92, -w * .46), (R, -w * .2), (R, w * .2), (R * .92, w * .46), (R * .62, w * .5)], m, "x", 18, tapas=False); [o.torno(p, [(R * .64, s * w * .44), (R * .3, s * w * .3), (.01, s * w * .42)][::s], "llanta", "x", 14, tapas=False) for s in (1, -1)]


def turbohelice(o, juego, r, L, y0=0., caño=True):
    """Barquilla de turbohélice; origen en el plano de la hélice, hacia atrás -Y. Va en juego propio."""
    o.en(juego, "hull"); P = [(r * .42, -.55), (r * .8, -.75), (r * .98, -1.3), (r * 1.02, -L * .4), (r * .9, -L * .7), (r * .5, -L * .95), (r * .1, -L)]
    o.torno((0, y0, 0), P[::-1], "casco", "y", 18); o.torno((0, y0, 0), [(r * 1.03, -1.55), (r * 1.03, -1.3), (r * .99, -1.25)], "trigo", "y", 18, tapas=False)
    gruesa(o, [(-.72, -r * .5), (-L * .5, -r * .4), (-L * .5, -r * 1.05), (-1.6, -r * 1.25)][::-1], -r * .42, r * .42, "casco2", ch=.06); o.caja((0, y0 - 1.02, -r * .84), (r * .62, .3, r * .5), "negro")
    if caño:
        for s in (1, -1):
            o.tubo([(s * r * .8, y0 - L * .34, r * .3), (s * r * 1.15, y0 - L * .42, r * .36), (s * r * 1.22, y0 - L * .55, r * .38)], r * .16, "tubo", 7)
    for y in (-L * .3, -L * .52):
        q = float(np.interp(y, [p[1] for p in P[::-1]], [p[0] for p in P[::-1]])); o.torno((0, y0, 0), [(q * 1.012, y - .03), (q * 1.012, y + .03)], "negro", "y", 18, tapas=False)
