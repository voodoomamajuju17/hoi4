"""Piezas para barcos: casco por cuadernas, techos curvos, pagodas, velas de listones, torres de riel, dragones.

Mismos ejes que las fortalezas (X derecha, Y proa, Z arriba); la línea de flotación es z = 0. El largo va en unidades
de taller (40 a 65): el build lleva cada barco a la medida de su tipo.
"""
from __future__ import annotations

from comun import *

X, Y, Z = V([1., 0, 0]), V([0, 1., 0]), V([0, 0, 1.])


class Nave:
    """Casco por cuadernas [(y, manga en flotación, manga en cubierta, alto de borda)] de proa a popa (medias mangas)."""

    def __init__(self, est, calado=2.2, n=26, flare=1.5, suaves=2):
        e = V(est, dtype=float)
        self.cal, self.flare = calado, flare
        self.y = np.linspace(e[0, 0], e[-1, 0], n)
        c = [np.interp(-self.y, -e[:, 0], e[:, k]) for k in (1, 2, 3)]
        for _ in range(suaves):
            c = [np.concatenate([[a[0]], .25 * a[:-2] + .5 * a[1:-1] + .25 * a[2:], [a[-1]]]) for a in c]
        self.c = c

    def en(self, y):
        return [float(np.interp(-y, -self.y, a)) for a in self.c]

    def lado(self, y, u):
        """Punto del costado derecho: u 0 en el agua, 1 en la borda."""
        wl, wd, zd = self.en(y)
        return V([wl + (wd - wl) * u ** self.flare, y, zd * u])

    def cubierta(self, y):
        return self.en(y)[2] - .3

    def modelar(self, o: Obra, juego, bandas, fondo="fondo", cub="cubierta", hueso="hull"):
        """bandas: [(u0, u1, material)] del agua a la borda. Hace la mitad derecha."""
        o.en(juego, hueso)
        sec = []
        for y in self.y:
            wl, wd, zd = self.en(y)
            k = self.cal * min(1, wl / max(self.c[0].max() * .45, 1e-6))
            sec.append([V([0, y, -k]), V([wl * .55, y, -k * .92]), V([wl * .92, y, -k * .4]), V([wl, y, 0])])
        o.loft(sec, fondo, tapas=False)
        for a, b, m in bandas:
            us = np.linspace(a, b, 3 if b - a > .3 else 2)
            o.loft([[self.lado(y, u) for u in us] for y in self.y], m, tapas=False)
        o.loft([[self.lado(y, 1), self.lado(y, 1) * [.95, 1, 1], V([self.lado(y, 1)[0] * .94, y, self.en(y)[2] - .3]), V([0, y, self.en(y)[2] - .18])] for y in self.y], cub, tapas=False)
        for i, s in ((0, 1), (-1, -1)):
            y = self.y[i]
            p = [*sec[i], *[self.lado(y, u) for u in (.35, .7, 1)], V([0, y, self.en(y)[2]])]
            o.malla(p, [tuple(range(len(p)))[::-s]], "oro" if s > 0 else bandas[-1][2])

    def liston(self, o: Obra, u, r, m, y0=None, y1=None, n=5, k=1, sube=0.):
        ys = [y for y in self.y if (y0 is None or y <= y0) and (y1 is None or y >= y1)]
        o.tubo([self.lado(y, u) + V([.02, 0, sube]) for y in ys[::k]], r, m, n)

    def placas(self, o: Obra, y0, y1, n, u0, u1, mats, e=.14, ch=.05, junta=.03):
        ys = np.linspace(y0, y1, n + 1)
        for i, (a, b) in enumerate(zip(ys, ys[1:])):
            m = mats[i % len(mats)] if isinstance(mats, (list, tuple)) else mats
            if m:
                o.chapa([self.lado(b, u0), self.lado(a, u0), self.lado(a, u1), self.lado(b, u1)], m, e=e, ch=ch, junta=junta)

    def marco(self, y, u):
        """(punto, normal hacia afuera, hacia proa) sobre el costado."""
        p = self.lado(y, u)
        a = self.lado(y + .3, u) - self.lado(y - .3, u)
        b = self.lado(y, min(u + .1, 1)) - self.lado(y, max(u - .1, 0))
        a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
        n = np.cross(a, b)
        return p, n / np.linalg.norm(n), a


# -- arquitectura -----------------------------------------------------------------------------------

def techo(o: Obra, c, w, l, alero, h, tope=(.3, .3), m="teja", filo="oro", punta=.45, n=6, anillos=4):
    """Techo de cuatro aguas con caída curva y esquinas levantadas. w, l: paredes; tope: medias medidas de arriba."""
    c = V(c, dtype=float)
    q = np.linspace(-1, 1, n + 1)[:-1]
    borde = [(x, -1.) for x in q] + [(1., x) for x in q] + [(-x, 1.) for x in q] + [(-1., -x) for x in q]
    k = len(borde)
    v = []
    A, B = w / 2 + alero, l / 2 + alero
    for j in range(anillos):
        s = j / (anillos - 1)
        a, b = A + (tope[0] - A) * s, B + (tope[1] - B) * s
        for x, y in borde:
            e = (min(abs(x), abs(y))) ** 4 * (1 - s) ** 2
            v.append(c + V([x * a * (1 + .05 * e), y * b * (1 + .05 * e), h * s ** 1.7 + punta * e]))
    base = len(v)
    v += [p - V([0, 0, .1]) for p in v[:k]]
    v += [c + V([x * w / 2, y * l / 2, .02]) for x, y in borde]
    f = [(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i) for j in range(anillos - 1) for i in range(k)]
    f.append(tuple((anillos - 1) * k + i for i in range(k)))
    f += [(base + i, base + (i + 1) % k, (i + 1) % k, i) for i in range(k)]
    f += [(base + k + i, base + k + (i + 1) % k, base + (i + 1) % k, base + i) for i in range(k)]
    o.malla(v, f, m)
    for i in range(0, k, n):
        o.tubo([v[j * k + i] + V([0, 0, .05]) for j in range(anillos)], .075, filo, 4)
        o.bulon(v[i] + V([0, 0, .03]), (0, 0, 1), filo, .13, .3)
    o.tubo([v[i] + V([0, 0, .02]) for i in range(k)] + [v[0] + V([0, 0, .02])], .05, filo, 4)


def pagoda(o: Obra, c, pisos, alero=.7, m="hueso", col="laca", teja="teja", filo="oro", aguja=1.6, luz="ambarluz"):
    """pisos: [(ancho, largo, alto de pared, alto de techo)] de abajo hacia arriba. Devuelve la altura del último techo."""
    x, y, z = c
    for i, (w, l, h, t) in enumerate(pisos):
        o.caja((x, y, z + h / 2), (w, l, h), m)
        o.caja((x, y, z + h * .58), (w + .06, l + .06, h * .4), "vidrio")
        nx, ny = max(2, int(w / .8)), max(2, int(l / .8))
        for s in (1, -1):
            for k in range(nx):
                o.caja((x + w * ((k + .5) / nx - .5), y + s * (l / 2 + .04), z + h * .58), (w / nx * .55, .05, h * .22), luz)
            for k in range(ny):
                o.caja((x + s * (w / 2 + .04), y + l * ((k + .5) / ny - .5), z + h * .58), (.05, l / ny * .55, h * .22), luz)
            for r in (1, -1):
                o.caja((x + s * w / 2, y + r * l / 2, z + h / 2), (.24, .24, h), col)
        o.caja((x, y, z + .06), (w + .5, l + .5, .12), filo)
        z += h
        ult = i == len(pisos) - 1
        sig = (.22, .22) if ult else (pisos[i + 1][0] / 2 + .12, pisos[i + 1][1] / 2 + .12)
        techo(o, (x, y, z), w, l, alero * (1 - .08 * i), t, sig, teja, filo)
        z += t
    if aguja:
        o.torno((x, y, z - .05), [(.24, 0), (.34, .12), (.2, .3), (.3, .5), (.12, .7), (.06, aguja * .8), (.01, aguja)], filo, "z", 8)
    return z


def farol(o: Obra, p, r=.28, m="laca"):
    o.torno(p, [(r * .4, -r * 1.1), (r, -r * .5), (r * 1.08, 0), (r, r * .5), (r * .4, r * 1.1)], m, "z", 8)
    o.torno(p, [(r * .5, r), (r * .5, r * 1.3)], "oro", "z", 6); o.torno(p, [(r * .5, -r * 1.3), (r * .5, -r)], "oro", "z", 6)


def vela(o: Obra, juego, hueso, H, C, n=6, m=("vela", "vela"), mastil="hueso", marca=True, comba=.09):
    """Vela rígida de junco (listones y paneles solares). Origen al pie del mástil; el paño queda en el plano Y-Z."""
    o.en(juego, hueso)
    o.torno((0, 0, 0), [(.3, 0), (.26, H * .5), (.12, H * 1.06), (.02, H * 1.16)], mastil, "z", 10)
    o.cil((0, 0, .15), .5, .5, "oro", "z", 12, b=.06)
    perf = np.interp(np.linspace(0, 1, n + 1), [0, .25, .55, .8, 1], [.84, 1., 1.02, .9, .58])
    div = 5
    L = []
    for k in range(n + 1):
        s = k / n
        z0 = H * (.13 + .8 * s)
        ta = C * (.02 + .34 * s ** 1.5)
        fila = []
        for i in range(div + 1):
            u = i / div
            y = C * perf[k] * (.24 - u)
            fila.append(V([C * comba * math.sin(math.pi * u ** .8) * (1 - .3 * s), y, z0 + ta * max(0, u - .24) / .76 - .02 * C * (1 - u)]))
        L.append(fila)
    for k in range(n):
        v = V(L[k] + L[k + 1])
        a = div + 1
        f = [(i + 1, i, a + i, a + i + 1) for i in range(div)]
        nn = np.cross(v[f[0][1]] - v[f[0][0]], v[f[0][3]] - v[f[0][0]])
        if nn[0] < 0:
            f = [q[::-1] for q in f]
        g = V([.03, 0, 0])
        o.malla(np.concatenate([v + g, v - g]), f + [tuple(i + len(v) for i in q[::-1]) for q in f], m[k % len(m)])
    for k in range(n + 1):
        o.tubo([p for p in L[k]], .085 if k in (0, n) else .06, "oro", 5)
        o.torno((0, 0, L[k][1][2]), [(.24, -.07), (.24, .07)], "oro", "z", 8)
    o.tubo([q[0] for q in L], .06, "oro", 4); o.tubo([q[-1] for q in L], .06, "oro", 4)
    if marca:                              # sello: el sol y las tres olas del Directorio
        k = n // 2
        c = (L[k][2] + L[k + 1][3]) / 2
        r = C * .17
        for s in (1, -1):
            d = c + V([s * .07, 0, 0])
            P = [d + r * V([0, math.cos(2 * math.pi * i / 16), math.sin(2 * math.pi * i / 16)]) for i in range(16)]
            o.malla(P, [tuple(range(16))[::s]], "oro")
            for j, dz in enumerate((-.42, 0, .42)):
                an = r * (.95 if j == 1 else .72)
                o.tubo([d + V([s * .03, an * t, r * dz + r * .13 * math.sin(t * 6.3)]) for t in np.linspace(-.85, .85, 7)], r * .07, "vela", 4)


# -- armas y sensores -------------------------------------------------------------------------------

def riel(o: Obra, x, y0, z, L, r):
    """Cañón de riel: dos barras, núcleo encendido y boca cuadrada dorada."""
    o.caja((x, y0 + L * .13, z), (r * 3.2, L * .26, r * 3.0), "grafito", b=r * .5)
    for s in (1, -1):
        o.caja((x, y0 + L * .55, z + s * r * .85), (r * 1.7, L * .9, r * .75), "acero", b=r * .2)
    o.caja((x, y0 + L * .55, z), (r * .7, L * .86, r * .8), "cian")
    for u in (.36, .58, .8):
        o.caja((x, y0 + L * u, z), (r * 2.3, L * .035, r * 2.8), "jade")
    o.caja((x, y0 + L * .985, z), (r * 2.6, L * .05, r * 3.0), "oro", b=r * .3)
    o.caja((x, y0 + L * 1.012, z), (r * 1.2, .03, r * 1.3), "negro")


def torre_riel(o: Obra, juego="torre", hueso="torre", hc="canon", n=2, L=5.4, r=.17, a=1.0):
    """Torre naval, origen en el centro del anillo y frente +Y. a: ancho relativo."""
    o.en(juego, hueso)
    o.torno((0, 0, 0), [(1.75 * a, -.3), (1.75 * a, .16), (1.5 * a, .16), (1.5 * a, .3)], "acero", "z", 20, tapas=False)
    k0 = len(o.partes)
    T = [(2.1, 1.05 * a, 1.2 * a, 1.0 * a, .3, .55, 1.0), (.9, 1.55 * a, 1.75 * a, 1.35 * a, .28, .7, 1.45), (-1.2, 1.6 * a, 1.8 * a, 1.35 * a, .28, .75, 1.55), (-2.4, 1.1 * a, 1.25 * a, .9 * a, .4, .8, 1.3)]
    coraza(o, T, "acero", ["jade", "jade", "jade2"], ["jade2", "jade", "jade2"], e=.12, ch=.05, falda=["hueso", "hueso", "hueso"])
    o.caja((1.74 * a, -.2, 1.05), (.1, 1.5, .12), "oro", b=.02)
    espejar(o, k0)
    o.caja((0, -.7, 1.72), (.8 * a, 1.2, .22), "oro", b=.06)
    o.cil((.75 * a, .1, 1.62), .22, .3, "hueso", "z", 10, b=.05); o.caja((-.75 * a, .2, 1.66), (.34, .4, .24), "grafito", b=.04)
    o.en(juego, hc)
    o.caja((0, 1.95, .78), (1.75 * a if n > 1 else .9, .5, .7), "grafito", b=.1)
    for i in range(n):
        riel(o, (i - (n - 1) / 2) * (1.5 * a / max(n - 1, 1) if n > 2 else .9 * a), 2.0, .78, L, r)


def celdas(o: Obra, c, nx, ny, p=.62, m="acero"):
    x, y, z = c
    o.caja((x, y, z + .12), (nx * p + .25, ny * p + .25, .24), m, b=.05)
    for i in range(nx):
        for j in range(ny):
            o.caja((x + (i - (nx - 1) / 2) * p, y + (j - (ny - 1) / 2) * p, z + .26), (p * .8, p * .8, .08), "jade" if (i + j) % 2 else "hueso", b=.02)


def domo(o: Obra, c, r, m="hueso"):
    o.torno(c, [(r * .7, -r * .9), (r * .75, -r * .5), (r * .98, -.1 * r), (r * .92, .4 * r), (r * .55, .84 * r), (.02, r)], m, "z", 12, tapas=False)


def radar(o: Obra, juego, hueso, c, w=2.2, h=.8):
    """Antena reticulada giratoria: c es el eje, arriba del mástil."""
    o.en(juego, hueso)
    x, y, z = c
    o.cil((x, y, z + .1), .16, .3, "oro", "z", 8)
    o.caja((x, y + .1, z + .3 + h / 2), (w, .12, h), "grafito")
    for i in range(6):
        o.caja((x + w * ((i + .5) / 6 - .5), y + .18, z + .3 + h / 2), (w / 6 * .7, .06, h * .8), "jade")
    o.caja((x, y - .2, z + .3 + h * .4), (w * .3, .4, h * .4), "acero", b=.05)


def lancha(o: Obra, c, m="hueso"):
    x, y, z = c
    o.loft([[(x, y + 1.0, z), (x + .05, y + 1.0, z + .3), (x, y + 1.0, z + .34)], [(x, y + .5, z - .22), (x + .34, y + .5, z + .22), (x, y + .5, z + .42)], [(x, y - .8, z - .22), (x + .36, y - .8, z + .22), (x, y - .8, z + .42)], [(x, y - 1., z - .1), (x + .3, y - 1., z + .22), (x, y - 1., z + .4)]], m)
    espejar(o, len(o.partes) - 1) if abs(x) < 1e-6 else None


def ojo(o: Obra, nave: Nave, y, u, r):
    """El ojo pintado en la proa de los juncos, en relieve."""
    p, n, a = nave.marco(y, u)
    b = np.cross(n, a)
    def disco(R, e, m, k=18, ax=1.):
        P = [p + n * e + R * (math.cos(2 * math.pi * i / k) * a * ax + math.sin(2 * math.pi * i / k) * b) for i in range(k)]
        Q = [q - n * .3 for q in P]
        o.malla([*P, *Q], [tuple(range(k))] + [(k + i, k + (i + 1) % k, (i + 1) % k, i) for i in range(k)], m)
    disco(r * 1.18, .12, "oro", ax=1.12); disco(r, .16, "hueso", ax=1.1); disco(r * .55, .2, "negro", 14)
    q = p + n * .24 + a * r * .16 + b * r * .18
    o.bulon(q, n, "hueso", r * .16, .03)


# -- dragones ---------------------------------------------------------------------------------------

def _sec(E, i, t):
    """Punto de una espina E = [(y, z, medio alto, medio ancho, (dy, dz) hacia popa)]; t 0 vientre, 1 lomo."""
    k = min(int(i), len(E) - 2)
    u = i - k
    y, z, h, w = [a * (1 - u) + b * u for a, b in zip(E[k][:4], E[k + 1][:4])]
    d = V(E[k][4], dtype=float) * (1 - u) + V(E[k + 1][4], dtype=float) * u
    d /= np.linalg.norm(d)
    a = math.pi * (t - .5)
    c, s = abs(math.cos(a)) ** .8, math.sin(a)
    return V([w * c, y + d[1] * h * s, z - d[0] * h * s])


def cuello(o: Obra, E, m, i0=0, i1=None, n=9, paso=.5):
    i1 = len(E) - 1 if i1 is None else i1
    ii = np.arange(i0, i1 + 1e-6, paso)
    o.loft([[_sec(E, min(i, len(E) - 1 - 1e-6), k / (n - 1)) * [1 if 0 < k < n - 1 else 0, 1, 1] for k in range(n)] for i in ii], m)


def escamas(o: Obra, E, i0, i1, paso, m, cuantas=6, t0=.2, largo=.75, alto=.14):
    """Hileras de escamas en rombo sobre la espina, con la punta hacia popa."""
    for f, i in enumerate(np.arange(i0, i1, paso)):
        for k in range(cuantas):
            t = t0 + (1 - t0) * (k + .5 * (f % 2)) / cuantas
            if t > .985:
                continue
            p, q = _sec(E, i, t), _sec(E, min(i + largo, len(E) - 1.01), t)
            s = (_sec(E, i + .1, min(t + .4 / cuantas, 1)) - _sec(E, i + .1, max(t - .4 / cuantas, 0))) * .8
            nn = np.cross(q - p, s)
            nn /= np.linalg.norm(nn)
            c = (_sec(E, i, 0) + _sec(E, i, 1)) / 2 * [0, 1, 1]
            nn = nn if nn @ (p - c) > 0 else -nn
            a, b, md = p + nn * .02, q + nn * alto, p + (q - p) * .5 + nn * alto * .6
            v = [a, md - s * .6, b, md + s * .6, md + nn * alto * .9]
            fs = [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)]
            w = np.cross(V(v[1]) - v[0], V(v[4]) - v[0])
            o.malla(v, fs if w @ nn > 0 else [g[::-1] for g in fs], m)


def cuerno(o: Obra, pts, r0, r1, m="oro", n=6):
    """Caño que se afina (la curva se suaviza si tiene cuatro puntos o más)."""
    P = V(pts, dtype=float)
    if len(P) >= 4 and n >= 6:
        Q = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]])
        cr = lambda a, b, c, d, t: .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
        P = V([cr(*Q[i:i + 4], t) for i in range(len(P) - 1) for t in (0, 1 / 3, 2 / 3)] + [P[-1]])
    v, f = [], []
    for i, p in enumerate(P):
        d = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]
        d /= np.linalg.norm(d)
        a = np.cross(Z if abs(d[2]) < .9 else X, d)
        a /= np.linalg.norm(a)
        b = np.cross(d, a)
        r = r0 + (r1 - r0) * i / (len(P) - 1)
        v += [p + r * (math.cos(2 * math.pi * k / n) * a + math.sin(2 * math.pi * k / n) * b) for k in range(n)]
    for i in range(len(P) - 1):
        f += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    f += [tuple(range(n - 1, -1, -1)), tuple((len(P) - 1) * n + k for k in range(n))]
    o.malla(v, f, m)


def aleta(o: Obra, P, m, g=.04):
    """Lámina de dos caras por un polígono plano."""
    P = V(P, dtype=float)
    n = np.cross(P[1] - P[0], P[2] - P[0])
    n /= np.linalg.norm(n)
    k = len(P)
    o.malla(np.concatenate([P + n * g, P - n * g]), [tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))], m)


CABEZA = [(5.5, 4.45, .28, .5, (-1, .1)), (5.0, 4.62, .52, .68, (-1, .05)), (4.2, 4.72, .5, .6, (-1, .1)), (3.4, 4.95, .62, .74, (-1, .22)), (2.5, 5.25, .86, .98, (-1, .0)),
          (1.6, 5.0, .95, .95, (-1, -.55)), (1.0, 4.0, .95, .85, (-.45, -1)), (.95, 2.6, 1.05, .9, (.05, -1)), (.7, 1.2, 1.25, 1.0, (-.35, -1)), (-.2, .0, 1.4, 1.1, (-.8, -1))]
QUIJADA = [(4.95, 3.62, .12, .4, (-1, .05)), (4.3, 3.5, .22, .5, (-1, .0)), (3.3, 3.55, .3, .58, (-1, .15)), (2.3, 3.95, .42, .66, (-1, .4)), (1.5, 4.4, .4, .6, (-1, .3))]


def cabeza_dragon(o: Obra, piel="jade", vientre="oro", crin="vela", escama="jade2", cuello_=True):
    """Media cabeza de dragón (se espeja por copia). Origen al pie del cuello, mirando a +Y; mide unos 6 de alto."""
    cuello(o, CABEZA, piel, 0, 9 if cuello_ else 6)
    cuello(o, QUIJADA, vientre)
    if cuello_:
        escamas(o, CABEZA, 4.6, 8.4, .36, escama, 6, .3)
        for i in np.arange(5.6, 8.9, .55):
            p = _sec(CABEZA, i, .0)
            o.caja((.25, p[1] + .02, p[2]), (.5, .3, .34), vientre)
    # boca: fondo encendido, colmillos y dientes
    o.caja((.175, 3.3, 4.1), (.35, 2.4, .3), "vela"); o.caja((.15, 2.6, 4.25), (.3, .8, .5), "cian")
    for y, z, l in ((5.2, 4.1, .5), (4.6, 4.15, .3), (4.1, 4.2, .28), (3.6, 4.28, .26)):
        o.torno((.46, y, z - l), [(.01, 0), (.1, l)], "hueso", "z", 5)
    for y, z, l in ((4.8, 3.7, .4), (4.3, 3.68, .26), (3.8, 3.75, .24)):
        o.torno((.4, y, z), [(.1, 0), (.01, l)], "hueso", "z", 5)
    # nariz, ceja, ojo
    o.torno((.38, 5.25, 4.85), [(.2, -.1), (.26, .08), (.12, .16)], vientre, "z", 8)
    o.malla([(.45, 3.7, 5.55), (1.0, 3.1, 5.75), (1.25, 2.1, 6.05), (.7, 2.2, 6.3), (.3, 3.1, 6.0), (1.05, 2.9, 5.45)], [(0, 1, 4), (1, 3, 4), (1, 2, 3), (0, 5, 1), (5, 2, 1)], vientre)
    o.cil((.86, 2.95, 5.35), .26, .3, "negro", "x", 10); o.cil((.98, 2.98, 5.35), .15, .18, "cian", "x", 8)
    # cuernos con ramas, bigotes, barba
    cuerno(o, [(.55, 1.9, 6.0), (.9, 1.0, 6.7), (1.15, -.2, 7.0), (1.4, -1.3, 7.7)], .24, .05, vientre)
    cuerno(o, [(1.0, .5, 6.85), (1.5, .3, 7.3), (1.7, -.2, 7.9)], .14, .03, vientre, 5)
    cuerno(o, [(.55, 5.2, 4.6), (1.2, 5.6, 4.5), (1.8, 5.1, 4.0), (2.0, 4.1, 3.9), (2.3, 3.2, 4.4)], .1, .025, vientre, 5)
    for x, y in ((.1, 4.6), (.35, 4.1)):
        cuerno(o, [(x, y, 3.4), (x * 1.3, y - .1, 2.8), (x * 1.5, y - .5, 2.3)], .12, .02, crin, 5)
    # orejas y crin
    aleta(o, [(.95, 1.9, 5.4), (1.9, 1.0, 5.9), (1.3, .7, 5.0)], crin)
    for k, i in enumerate(np.linspace(4.3, 8.6 if cuello_ else 5.6, 8 if cuello_ else 4)):
        p, q = _sec(CABEZA, i, 1), _sec(CABEZA, min(i + .9, 8.95), 1)
        d = q - p
        out = p - (_sec(CABEZA, i, 0) + p) / 2
        out /= np.linalg.norm(out)
        for x in (.08, .32):
            aleta(o, [p * [0, 1, 1] + V([x * .6, 0, 0]), q * [0, 1, 1] + V([x * .6, 0, 0]), p * [0, 1, 1] + out * (1.1 - x) + d * 1.25 + V([x * 2.2, 0, 0])], crin if k % 2 or x > .1 else vientre)


# -- movimiento --------------------------------------------------------------------------------------

CUADROS_MAR = {"idle": 144, "move": 96, "attack": 108}      # un barco se mece despacio: varios ciclos de los de tierra


def repetir(disparos, cuadros=CUADROS_MAR):
    """Los fogonazos de un ciclo de fuego (36 cuadros), en todos los ciclos de la animación."""
    n = CUADROS["attack"]
    return tuple((c + n * k, h) for k in range(cuadros["attack"] // n) for c, h in disparos)


def pose_nave(a, f, torres=(), tiros=(), velas=(), radares=(), banderas=(), peso=1., cuadros=CUADROS_MAR):
    """Mecida del casco en el mar, torres, retroceso, velas que ceden y radares. Devuelve también t (0..1) y w (0..2 pi)."""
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
    for i, h in enumerate(velas):
        p[h] = (rot("z", (2.2 if a != "move" else 3.2) * s(n * w + i * .9)), (0, 0, 0))
    for i, h in enumerate(radares):
        p[h] = (rot("z", (360 if i % 2 == 0 else -360) * t), (0, 0, 0))
    return p, t, w
