"""Kit de buques de guerra: cascos furtivos por cuadernas, superestructuras facetadas, mástiles integrados, torres de riel,
celdas de misiles, cubiertas de vuelo.

Mismos ejes que las fortalezas (X derecha, Y proa, Z arriba); la flotación es z = 0. El largo va en unidades de taller
(40 a 60; en el acorazado 1 unidad son unos 4,7 m): el detalle tiene que ser chico para que el barco se lea grande.
"""
from __future__ import annotations

from comun import *

X, Y, Z = V([1., 0, 0]), V([0, 1., 0]), V([0, 0, 1.])


def unir(v):
    v = V(v, dtype=float)
    return v / np.linalg.norm(v)


def sim(media):
    """Media planta [(x, y)] de proa a popa -> planta entera antihoraria vista desde arriba."""
    return [(-x, y) for x, y in media] + [(x, y) for x, y in media[::-1]]


class Casco:
    """Cuadernas [(y, manga en flotación, manga en la arista, alto de la arista, manga en cubierta, alto de cubierta)].
    Medias mangas. lanza: cuánto se adelanta (o se atrasa, negativo) la proa entre el agua y la cubierta."""

    def __init__(self, est, calado=1.7, n=40, lanza=0., tramo=8., suaves=2, bulbo=0.):
        e = V(est, dtype=float)
        self.cal, self.lanza, self.tramo, self.bulbo = calado, lanza, tramo, bulbo
        paso = (e[0, 0] - e[-1, 0]) / (n - 1)
        self.y = V(sorted([*e[:, 0], *[y for y in np.linspace(e[0, 0], e[-1, 0], n) if np.abs(e[:, 0] - y).min() > .4 * paso]], reverse=True))
        # las mangas se suavizan sobre una grilla pareja; los altos no (los escalones de cubierta son escalones)
        g = np.linspace(e[0, 0], e[-1, 0], 401)
        self.c = []
        for k in range(1, 6):
            a = np.interp(-g, -e[:, 0], e[:, k])
            if k not in (3, 5) and suaves:
                m = 15 * suaves
                q = np.hanning(2 * m + 1)
                b = np.convolve(np.pad(a, m, mode="reflect", reflect_type="odd"), q / q.sum(), "valid")
                self.c.append(np.maximum(np.interp(-self.y, -g, b), .03))
            else:
                self.c.append(np.interp(-self.y, -e[:, 0], e[:, k]))

    def en(self, y):
        return [float(np.interp(-y, -self.y, a)) for a in self.c]

    def _dy(self, y, z, zd):
        k = max(0., (y - (self.y[0] - self.tramo)) / self.tramo)
        return self.lanza * k * k * z / zd

    def lado(self, y, u):
        """Punto del costado derecho: u 0 agua, 1 arista, 2 cubierta."""
        a, k, zk, d, zd = self.en(y)
        x, z = (a + (k - a) * u, zk * u) if u <= 1 else (k + (d - k) * (u - 1), zk + (zd - zk) * (u - 1))
        return V([x, y + self._dy(y, z, zd), z])

    def marco(self, y, u):
        """(punto, normal hacia afuera, hacia proa, hacia arriba) sobre el costado derecho."""
        p = self.lado(y, u)
        a = unir(self.lado(y + .2, u) - self.lado(y - .2, u))
        lo, hi = (max(u - .1, 0), min(u + .1, 1)) if u <= 1 else (max(u - .1, 1.001), min(u + .1, 2))
        b = unir(self.lado(y, hi) - self.lado(y, lo))
        n = unir(np.cross(a, b))
        return p, n, a, np.cross(n, a)

    def cubierta(self, y):
        return self.en(y)[4]

    def modelar(self, o, juego="casco", bajo="casco", alto="casco", cub="cubierta", borde="jade", fondo="fondo", faja="negro", hueso="hull"):
        """Mitad derecha; se copia espejada."""
        o.en(juego, hueso)
        sec, mx = [], self.c[0].max()
        for y in self.y:
            wl = self.en(y)[0]
            k = self.cal * min(1, .25 + wl / (mx * .5)) if wl > .06 * mx else self.cal * .7
            sec.append([V([0, y, -k]), V([wl * .6, y, -k * .94]), V([wl * .94, y, -k * .45]), self.lado(y, 0)])
        o.loft(sec, fondo, tapas=False)
        tiras = ((0, .16, faja), (.16, .6, bajo), (.6, 1, bajo), (1, 1.74, alto), (1.74, 2, borde))
        for a, b, m in tiras:
            o.loft([[self.lado(y, a), self.lado(y, b)] for y in self.y], m, tapas=False)
        # trancanil pintado y cubierta
        def cu(y, f):
            q = self.lado(y, 2)
            return V([max(q[0] - f, q[0] * .1 if f else 0), q[1], q[2]])
        o.loft([[self.lado(y, 2), cu(y, .16)] for y in self.y], borde, tapas=False)
        o.loft([[cu(y, .16), V([0, self.lado(y, 2)[1], self.en(y)[4]])] for y in self.y], cub, tapas=False)
        for i, s in ((0, 1), (-1, -1)):
            y = self.y[i]
            p = [*sec[i], *[self.lado(y, u) for u in (.5, 1, 1.5, 2)], V([0, self.lado(y, 2)[1], self.en(y)[4]])]
            o.malla(p, [tuple(range(len(p)))[::-s]], alto)
        if self.bulbo:
            y0 = self.y[0]
            o.loft([[V([0, y, z - r]), V([r * .8, y, z]), V([0, y, z + r])] for y, z, r in ((y0 + self.bulbo, -self.cal * .7, .1), (y0 + self.bulbo * .7, -self.cal * .72, .42), (y0 - 1.5, -self.cal * .66, .55))], fondo)

    def placa(self, o, y, u, w, h, m, e=.04, corte=0.):
        p, n, a, b = self.marco(y, u)
        placa(o, p + n * e * .5, a, b, w, h, m, e=e, ch=min(.02, e * .5), corte=corte)

    def filete(self, o, u, r, m, y0=None, y1=None, n=4):
        o.tubo([self.lado(y, u) for y in self.y if (y0 is None or y <= y0) and (y1 is None or y >= y1)], r, m, n)


SEG = {"0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg"}


def numero(o, p, der, arr, texto, h, m="linea", g=.03):
    """Número pintado: p = esquina de abajo a la izquierda, der y arr = direcciones de lectura."""
    p, der, arr = V(p, dtype=float), unir(der), unir(arr)
    n = np.cross(der, arr)
    w, t = h * .55, h * .16
    T = {"a": (0, h - t, w, t), "g": (0, h / 2 - t / 2, w, t), "d": (0, 0, w, t), "f": (0, h / 2, t, h / 2), "e": (0, 0, t, h / 2), "b": (w - t, h / 2, t, h / 2), "c": (w - t, 0, t, h / 2)}
    for i, c in enumerate(texto):
        for j, s in enumerate(SEG[c]):
            x, y, a, b = T[s]
            q = p + der * (i * h * .78 + x) + arr * y + n * (g + .002 * j)
            o.malla([q, q + der * a, q + der * a + arr * b, q + arr * b], [(0, 1, 2, 3)], m)


def matricula(o, casco, y, u, texto, h, dx=0., m="linea", g=.02):
    """El mismo número en las dos bandas, siempre derecho (no puede ir en un juego espejado). dx: corrimiento de un casco lateral; g: altura sobre la chapa."""
    e, k = V([-1., 1, 1]), len(texto)
    for i, c in enumerate(texto):
        p, n, a, b = casco.marco(y + h * .78 * i, u)
        numero(o, p + X * dx, a, b, c, h, m, g=g)
        p, n, a, b = casco.marco(y + h * .78 * (k - 1 - i) + h * .55, u)
        numero(o, (p + X * dx) * e, -a * e, b * e, c, h, m, g=g)


# -- superestructura --------------------------------------------------------------------------------

class Bloque:
    """Prisma facetado de planta convexa (antihoraria) con las paredes inclinadas hacia adentro."""

    def __init__(self, o, planta, z0, z1, incl=.16, m="casco", techo=None, rebaje=0.):
        B = V(planta, dtype=float)
        n = len(B)
        d = np.roll(B, -1, 0) - B
        nn = np.stack([d[:, 1], -d[:, 0]], 1) / np.linalg.norm(d, axis=1)[:, None]
        inc = np.full(n, float(incl)) if np.isscalar(incl) else V(incl, dtype=float)
        k = (B * nn).sum(1) - inc * (z1 - z0)
        T = []
        for i in range(n):
            a, b = nn[i - 1], nn[i]
            det = a[0] * b[1] - a[1] * b[0]
            if abs(det) < 1e-3:
                T.append(B[i] - a * inc[i] * (z1 - z0))
            else:
                T.append(V([(k[i - 1] * b[1] - k[i] * a[1]) / det, (a[0] * k[i] - b[0] * k[i - 1]) / det]))
        self.o, self.n = o, n
        self.b, self.t = np.column_stack([B, np.full(n, z0)]), np.column_stack([T, np.full(n, z1)])
        self.z0, self.z1 = z0, z1
        o.malla([*self.b, *self.t], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m)
        o.malla(self.t, [tuple(range(n))], techo or m)

    def pared(self, i, u, v):
        """Punto de la pared i (u de izquierda a derecha visto de afuera, v de abajo arriba), derecha, arriba y normal."""
        i %= self.n
        j = (i + 1) % self.n
        p = (self.b[i] * (1 - u) + self.b[j] * u) * (1 - v) + (self.t[i] * (1 - u) + self.t[j] * u) * v
        a = unir(self.b[j] - self.b[i])
        w = unir((self.t[i] + self.t[j]) - (self.b[i] + self.b[j]))
        nn = unir(np.cross(a, w))
        return p, a, np.cross(nn, a), nn

    def par(self, k):
        """Paredes k (de proa a popa, banda izquierda) y su espejo. Con planta de sim()."""
        return k, self.n - 2 - k

    def ancho(self, i):
        return float(np.linalg.norm(self.b[(i + 1) % self.n] - self.b[i % self.n]))

    def placa(self, i, u, v, w, h, m, e=.05, corte=0.):
        p, a, b, n = self.pared(i, u, v)
        placa(self.o, p + n * e * .5, a, b, w, h, m, e=e, ch=min(.02, e * .5), corte=corte)

    def ventanas(self, paredes, v, h, paso=.34, luz=True):
        """Banda de puente: vidrio corrido con parantes."""
        for i in paredes:
            w = self.ancho(i) * .9
            self.placa(i, .5, v, w, h, "vidrio", e=.04)
            k = max(1, int(round(w / paso)))
            p, a, b, n = self.pared(i, .5, v)
            for j in range(k + 1):
                q = p + a * w * (j / k - .5) + n * .05
                o = self.o
                o.malla([q - a * .025 - b * h / 2, q + a * .025 - b * h / 2, q + a * .025 + b * h / 2, q - a * .025 + b * h / 2], [(0, 1, 2, 3)], "acero")

    def rejilla(self, i, u, v, w, h, n=5, m="grafito"):
        """Toma de aire: marco hundido con lamas."""
        self.placa(i, u, v, w, h, "negro", e=.03)
        p, a, b, nn = self.pared(i, u, v)
        for j in range(n):
            c = p + b * h * ((j + .5) / n - .5) + nn * .05
            q = [c - a * w / 2 - b * h / n * .3, c + a * w / 2 - b * h / n * .3, c + a * w / 2 + b * h / n * .22 + nn * .05, c - a * w / 2 + b * h / n * .22 + nn * .05]
            self.o.malla(q, [(0, 1, 2, 3)], m)

    def radar(self, i, v, r, u=.5):
        """Cara plana de antena activa: octógono con marco."""
        self.placa(i, u, v, r * 2.2, r * 2.2, "acero", e=.05, corte=r * .62)
        self.placa(i, u, v, r * 1.9, r * 1.9, "antena", e=.09, corte=r * .55)

    def baranda(self, bordes, h=.24, z=0.):
        for i in bordes:
            a, b = self.t[i % self.n] + [0, 0, z], self.t[(i + 1) % self.n] + [0, 0, z]
            baranda(self.o, [a, b], m="acero", h=h, paso=.8, r=.014, dos=True)


def mastil(o, c, r, h, m="casco", m2="jade", caras=True, incl=.13, giro=22.5):
    """Mástil integrado: torre de ocho caras con antenas planas, corona de guerra electrónica y palos."""
    x, y, z = c
    oc = lambda q: [(x + q * math.cos(math.radians(giro + 45 * k)), y + q * math.sin(math.radians(giro + 45 * k))) for k in range(8)]
    a = Bloque(o, oc(r), z, z + h * .62, incl, m)
    if caras:
        for i in (0, 2, 4, 6):
            a.radar(i, .55, min(r * .33, h * .2))
        for i in (1, 3, 5, 7):
            a.placa(i, .5, .72, r * .4, h * .1, "vidrio", e=.05); a.placa(i, .5, .36, r * .4, h * .13, "acero", e=.03)
    r1 = r - incl * h * .62
    b = Bloque(o, oc(r1 * 1.14), z + h * .62, z + h * .70, -.1, m2)
    for i in range(8):
        b.placa(i, .5, .5, b.ancho(i) * .6, h * .045, "antena", e=.03)
    d = Bloque(o, oc(r1 * .8), z + h * .70, z + h, incl * 1.1, m)
    for i in (0, 2, 4, 6):
        d.radar(i, .5, min(r1 * .26, h * .1))
    zt = z + h
    return zt, r1 * .8 - incl * 1.1 * h * .3


def palo(o, x, y, z, h, r=.05, vergas=((.55, .9), (.75, .6))):
    o.torno((x, y, z), [(r, 0), (r * .8, h * .7), (r * .3, h)], "acero", "z", 7)
    for f, w in vergas:
        o.caja((x, y, z + h * f), (w, .05, .04), "acero")
        for s in (1, -1):
            o.cil((x + s * w * .46, y, z + h * f + .09), .035, .16, "linea", "z", 6)


def domo(o, x, y, z, r, m="linea"):
    o.cil((x, y, z + r * .25), r * .55, r * .5, "acero", "z", 10)
    o.torno((x, y, z + r * 1.1), [(r * .62, -r * .78), (r, -r * .1), (r * .86, r * .5), (r * .5, r * .87), (.01, r)], m, "z", 12, tapas=False)


def radar(o, juego, hueso, c, w=1.1, h=.3):
    """Antena plana giratoria; c es el eje."""
    o.en(juego, hueso)
    x, y, z = c
    o.cil((x, y, z + .06), .1, .14, "acero", "z", 8)
    o.caja((x, y, z + .14 + h / 2), (w, .12, h), "casco", b=.03)
    for s in (1, -1):
        o.caja((x, y + s * .07, z + .14 + h / 2), (w * .9, .02, h * .76), "antena")


def celdas(o, x, y, z, nx, ny, p=.36, m="acero"):
    """Lanzadores verticales al ras: marco, tapas y pasillo de escape entre cada dos filas."""
    W, L = nx * p, ny * p
    o.caja((x, y, z + .03), (W + .16, L + .16, .06), m)
    for i in range(nx):
        for j in range(ny):
            o.caja((x + (i - (nx - 1) / 2) * p, y + (j - (ny - 1) / 2) * p, z + .075), (p * .8, p * .8, .05), "jade" if j % 4 == 0 else "casco")
    for i in range(1, nx, 2):
        o.caja((x + (i - (nx - 1) / 2 + .5) * p, y, z + .07), (p * .16, L, .05), "negro")


def helipuerto(o, x, y, z, w, l, circulo=True, m="linea"):
    """Marcas de la cubierta de vuelo."""
    t, h = .07, .012
    def raya(cx, cy, a, b, mm=m):
        o.caja((cx, cy, z + h), (a, b, .016), mm)
    for s in (1, -1):
        raya(x + s * w / 2, y, t, l); raya(x, y + s * l / 2, w, t)
    raya(x, y, t * .8, l, "ambar"); raya(x, y, w, t * .8, "ambar")
    if circulo:
        r = min(w, l) * .34
        k = 28
        P = [(x + q * math.cos(2 * math.pi * i / k), y + q * math.sin(2 * math.pi * i / k), z + .026) for q in (r - t, r) for i in range(k)]
        o.malla(P, [(i, k + i, k + (i + 1) % k, (i + 1) % k) for i in range(k)], m)
        for s in (1, -1):
            o.caja((x + s * r * .3, y, z + .03), (t * 1.3, r * .95, .012), m)
        o.caja((x, y, z + .03), (r * .6, t * 1.3, .012), m)


def tubos(o, x, y, z, giro=0.):
    """Afuste triple de torpedos o misiles antibuque inclinados."""
    M = mat(rot("z", giro), (x, y, z))
    o.mover(M)
    o.caja((0, 0, .1), (.9, .7, .2), "acero", b=.03)
    for i in range(3):
        o.cil((-.28 + .28 * i, .1, .34), .12, 1.5, "casco", "y", 8); o.cil((-.28 + .28 * i, .86, .34), .125, .05, "jade", "y", 8)
    o.volver()


def bote(o, x, y, z):
    o.loft([[(x + s * a, y + yy, z + b) for s, a, b in ((0, 0, -.12), (1, w, .0), (1, w, .12), (0, 0, .14))] for yy, w in ((.62, .04), (.35, .17), (-.55, .18))], "naranja")
    o.caja((x, y - .2, z + .2), (.2, .3, .12), "grafito")


# -- armas --------------------------------------------------------------------------------------------

def canon_riel(o, x, y0, z, L, r):
    """Cañón de riel: camisa cuadrada que se afina, costillas de refrigeración y boca partida."""
    o.caja((x, y0 + .28, z), (r * 3.4, .56, r * 3.2), "grafito", b=r * .6)
    s = [(0, 1.35), (.55, 1.1), (1., .8)]
    o.loft([[(x + a * q, y0 + L * t, z + b * q) for a, b in ((0, -r * 1.1), (r, -r * 1.1), (r, r * 1.1), (0, r * 1.1))] for t, q in s[::-1]], "casco2")
    k = len(o.partes) - 1
    p = dict(o.partes[k]); M = np.diag([-1., 1, 1]); cx = (o.pila[-1] @ V([x, 0, 0, 1]))[:3]
    R = o.pila[-1][:3, :3]; S = R @ M @ np.linalg.inv(R)
    p["v"] = (p["v"] - cx) @ S.T + cx; p["f"] = [f[::-1] for f in p["f"]]; o.partes.append(p)
    for t in (.24, .46):
        q = 1.35 - .55 * t
        o.caja((x, y0 + L * t, z), (r * 2.1 * q + .05, .06, r * 2.3 * q + .05), "grafito")
    o.caja((x, y0 + L * .97, z), (r * 2.3, L * .06, r * 2.5), "grafito", b=r * .3)
    o.caja((x, y0 + L * 1.002, z), (r * .7, .02, r * 1.8), "negro")


def torre_naval(o, juego="torre", hueso="torre", hc="canon", n=2, L=4.2, r=.1, a=1., m="casco", techo="jade"):
    """Torre furtiva facetada; origen en el centro del anillo, frente +Y. a: medio ancho."""
    o.en(juego, hueso)
    o.cil((0, 0, .02), a * .98, .28, "acero", "z", 22)
    pl = sim([(a * .62, a * 1.35), (a * 1.0, a * .55), (a * 1.05, -a * .9), (a * .72, -a * 1.5)])
    b0 = Bloque(o, pl, .14, .38, -.12, m)
    t = b0.t[:, :2]
    inc = [.55, .42, .5, .4, .5, .42, .55, 1.0]
    b = Bloque(o, t, .38, .38 + a * .62, inc, m, techo)
    z = b.z1
    for i in b.par(1):
        b.placa(i, .5, .45, a * .8, a * .3, techo, e=.03)
        b0.placa(i, .5, .5, a * 1.1, .1, "grafito", e=.03)
    b.placa(3, .5, .5, a * .8, a * .3, "grafito", e=.04)
    o.caja((-a * .3, -a * .55, z + .05), (a * .3, a * .42, .1), m, b=.03)
    o.cil((a * .32, -a * .3, z + .04), a * .14, .1, "grafito", "z", 10); o.caja((a * .3, -a * .85, z + .07), (a * .26, a * .3, .16), "acero", b=.03); o.caja((a * .3, -a * .69, z + .08), (a * .18, .02, .08), "vidrio")
    # cuna y cañones
    o.en(juego, hc)
    zc = .38 + a * .27
    w = a * (1.0 if n > 1 else .5)
    o.caja((0, a * .95, zc), (w, a * .5, a * .42), "grafito", b=.05)
    for i in range(n):
        canon_riel(o, (i - (n - 1) / 2) * w * (.72 if n == 3 else .62) / max(1, n - 1) * (1.15 if n == 3 else 1), a * 1.1, zc, L, r)
    return zc


def ciws(o, juego="chica", hueso="chica", hc="chica_canon"):
    """Defensa cercana: láser y cañón rotativo en un montaje de un metro de anillo (se escala al colocarlo)."""
    o.en(juego, hueso)
    o.cil((0, 0, .1), .5, .2, "acero", "z", 14)
    b = Bloque(o, sim([(.34, .42), (.46, .1), (.42, -.45)]), .2, .62, .12, "casco")
    for s in (1, -1):
        o.caja((s * .34, .0, .78), (.12, .4, .5), "casco", b=.03)
    o.en(juego, hc)
    o.cil((0, 0, .86), .3, .52, "jade", "x", 14, b=.04)
    o.cil((0, .5, .86), .1, .8, "grafito", "y", 10); o.cil((0, .95, .86), .13, .12, "acero", "y", 10)
    o.cil((0, .1, 1.2), .17, .3, "acero", "y", 12, b=.03); o.cil((0, .26, 1.2), .13, .03, "vidrio", "y", 12)


def dron(o, x, y, z, giro=0., e=1.):
    """Avión no tripulado de ala en delta, estacionado."""
    o.mover(mat(rot("z", giro) * e, (x, y, z)))
    k = len(o.partes)
    o.loft([[(0, 1.0, .2), (.01, 1.0, .21), (0, 1.0, .22)], [(0, .4, .12), (.13, .4, .2), (0, .4, .32)], [(0, -.4, .12), (.18, -.4, .2), (0, -.4, .32)], [(0, -.75, .16), (.12, -.75, .2), (0, -.75, .27)]], "casco2")
    o.malla([(.1, .4, .21), (.95, -.5, .22), (.95, -.68, .22), (.12, -.62, .21)], [(0, 3, 2, 1)], "jade_o"); o.malla([(.1, .4, .19), (.95, -.5, .21), (.95, -.68, .21), (.12, -.62, .19)], [(0, 1, 2, 3)], "casco2")
    o.malla([(.15, -.4, .25), (.15, -.76, .25), (.3, -.82, .5), (.28, -.66, .5)], [(0, 1, 2, 3), (3, 2, 1, 0)], "jade_o")
    espejar(o, k)
    for a, b in ((0, .55), (.16, -.35), (-.16, -.35)):
        o.caja((a, b, .07), (.03, .05, .14), "negro")
    o.volver()


# -- movimiento --------------------------------------------------------------------------------------

CUADROS_MAR = {"idle": 144, "move": 96, "attack": 108}      # un barco se mece despacio: varios ciclos de los de tierra


def repetir(disparos, cuadros=CUADROS_MAR):
    """Los fogonazos de un ciclo de fuego (36 cuadros), en todos los ciclos de la animación."""
    n = CUADROS["attack"]
    return tuple((c + n * k, h) for k in range(cuadros["attack"] // n) for c, h in disparos)


def pose_nave(a, f, torres=(), tiros=(), radares=(), banderas=(), peso=1., cuadros=CUADROS_MAR):
    """Mecida del casco en el mar, torres, retroceso y radares. Devuelve también t (0..1) y w (0..2 pi)."""
    g = f % CUADROS[a]
    p, _, _ = pose_general(a, g, (), tiros, banderas=banderas, peso=0.)
    t = f / cuadros[a]
    w = 2 * math.pi * t
    s = math.sin
    k = {"idle": .6, "move": 1., "attack": .7}[a] * peso
    n = cuadros[a] // 48                                     # una mecida cada dos segundos
    n = max(1, n // 2) if a == "idle" else max(1, n)
    c = max((golpe(g, q[3], 2, 12) * q[2] for q in tiros), default=0) if a == "attack" else 0
    p["hull"] = (rot("x", k * (.9 * s(n * w) + (.5 if a == "move" else 0)) + .5 * c) @ rot("y", 1.5 * k * s(n * w + 1.1)), (0, -.12 * c, .16 * k * s(n * w + .6)))
    if a == "idle":
        for h, amp, fase in torres:
            p[h] = (rot("z", amp * (s(w + fase) - s(fase))), (0, 0, 0))
    for i, h in enumerate(radares):
        p[h] = (rot("z", (360 if i % 2 == 0 else -360) * t), (0, 0, 0))
    return p, t, w
