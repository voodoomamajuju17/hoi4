"""Piezas que comparten las fortalezas: orugas, ruedas, torretas, cañones, grúas, barandas, banderas y animación."""
from __future__ import annotations

import math

import numpy as np

from base import Obra, V, mat, rot

I3 = np.eye(3)
ESX = np.diag([-1.0, 1, 1, 1])
ESY = np.diag([1.0, -1, 1, 1])
igual = lambda h: h


def suf(n):
    return lambda h: f"{h}_{n}"


# -- movimiento --------------------------------------------------------------------------------------

def golpe(f, f0, sube=1.5, baja=9.):
    d = f - f0
    if d <= 0 or d >= sube + baja:
        return 0.
    if d < sube:
        return math.sin(d / sube * math.pi / 2)
    u = 1 - (d - sube) / baja
    return u * u * (3 - 2 * u)


def ventana(t, a, b):
    return math.sin(math.pi * (t - a) / (b - a)) ** 2 if a < t < b else 0.


# -- orugas ------------------------------------------------------------------------------------------

class Oruga:
    """Oruga de estadio: `nr` eslabones por media vuelta y `ns` por tramo recto (mismo paso). Rueda de radio R."""

    def __init__(self, R=2.0, nr=8, ns=8, ancho=2.7, prefijo=""):
        self.R, self.nr, self.ns, self.ancho, self.pre = R, nr, ns, ancho, prefijo
        self.paso = math.pi * R / nr
        self.recta = ns * self.paso
        self.zc = R + .22
        self.juego = "eslabon" + prefijo

    def modelar(self, o: Obra, m="goma", d="oruga", guias=True):
        o.en(self.juego, "eslabon")
        o.copias[self.juego] = []
        a, p = self.ancho, self.paso
        o.caja((0, 0, 0), (a, p * .9, .16), m)
        o.caja((0, -p * .16, .13), (a * .96, .16, .16), m, afina=(1, .55))
        for x in (-a * .36, a * .36) if guias else ():
            o.caja((x, p * .2, .11), (a * .18, .24, .1), d, afina=(.8, .6))

    def colocar(self, o: Obra, n: str, P: np.ndarray, comp=False):
        """P lleva del carro (origen al centro, en el piso) al vehículo."""
        R, p = self.R, self.paso
        for k in range(2 * (self.nr + self.ns)):
            if k < self.ns:
                q = mat(None, (0, -self.recta / 2 + (k + .5) * p, self.zc + R)); g = "sube"
            elif k < self.ns + self.nr:
                a = (k - self.ns + .5) * 180 / self.nr
                q = mat(None, (0, self.recta / 2, self.zc)) @ mat(rot("x", -a)) @ mat(None, (0, 0, R)); g = "curvaf"
            elif k < 2 * self.ns + self.nr:
                q = mat(None, (0, self.recta / 2 - (k - self.ns - self.nr + .5) * p, self.zc - R)) @ mat(rot("x", 180)); g = "baja"
            else:
                a = 180 + (k - 2 * self.ns - self.nr + .5) * 180 / self.nr
                q = mat(None, (0, -self.recta / 2, self.zc)) @ mat(rot("x", -a)) @ mat(None, (0, 0, R)); g = "curvar"
            o.copias[self.juego].append((P @ q, lambda h, g=g, n="T" if comp and g in ("sube", "baja") else n: f"{g}_{n}"))

    def rueda(self, o: Obra, juego, hueso, y, x_af, m="acero", cubo="oro", ancho=None):
        """Rueda motriz de la oruga (se repite cada 180/nr*... grados); x_af: cara de afuera."""
        R, z = self.R, self.zc
        w = (ancho or self.ancho) * .34
        o.en(juego, hueso)
        for x in (-self.ancho * .33, self.ancho * .33):
            o.cil((x, y, z), R - .24, w * .5, m, "x", 20, b=.07)
        o.cil((0, y, z), R * .4, self.ancho * .6, m, "x", 10)
        for k in range(2 * self.nr // 2):
            o.caja((0, 0, R - .24), (.3, .3, .24), m, afina=(1, .5), r=rot("x", 360 / self.nr * k), t=(self.ancho * .33, y, z))
        o.torno((x_af - .16, y, z), [(R * .7, 0), (R * .7, .1), (R * .6, .2), (R * .6, .1), (R * .48, .1)], m, "x", 20, tapas=False)
        o.torno((x_af - .16, y, z), [(R * .5, .1), (R * .5, .28), (R * .4, .36), (R * .3, .36), (R * .3, .26), (.1, .26)], cubo, "x", 20, tapas=False)
        o.cil((x_af + .14, y, z), R * .2, .3, cubo, "x", 10, b=.07)
        for k in range(self.nr):
            a = 2 * math.pi * k / self.nr
            o.bulon((x_af + .02, y + R * .55 * math.cos(a), z + R * .55 * math.sin(a)), (1, 0, 0), cubo, .08, .07)

    def apoyos(self, o: Obra, juego, hueso, m="acero", n=None, cubo="oro", r=.55):
        n = n or max(3, int(self.recta / 1.25))
        o.en(juego, hueso)
        for y in np.linspace(-self.recta / 2 + .3, self.recta / 2 - .3, n):
            o.cil((self.ancho * .28, y, .22 + r + .07), r, .5, m, "x", 12, b=.06)
            o.cil((self.ancho * .28 + .3, y, .29 + r), r * .45, .14, cubo, "x", 8, b=.04)
        o.caja((0, 0, self.zc), (self.ancho * .42, self.recta + .4, self.R * .85), m, b=.12)

    def huesos(self, H, n, P, padre=None):
        c = lambda y: tuple((P @ V([0, y, self.zc, 1]))[:3])
        H[f"carro_{n}"] = (padre, c(0))
        H[f"sube_{n}"] = H[f"baja_{n}"] = (f"carro_{n}", c(0))
        for g, s in (("f", 1), ("r", -1)):
            H[f"curva{g}_{n}"] = (f"carro_{n}", c(s * self.recta / 2))

    def huesos_comp(self, H, lista):
        """Muchos carros: los tramos rectos comparten hueso (todos se corren igual) y solo las curvas llevan uno propio."""
        H["sube_T"] = H["baja_T"] = (None, (0, 0, self.zc))
        for n, P in lista.items():
            for g, s in (("f", 1), ("r", -1)):
                H[f"curva{g}_{n}"] = (None, tuple((P @ V([0, s * self.recta / 2, self.zc, 1]))[:3]))

    def pose_comp(self, p, lista, t, pasos=2):
        s = (-1 + 2 * t) * pasos / 2
        p["sube_T"], p["baja_T"] = (I3, (0, s * self.paso, 0)), (I3, (0, -s * self.paso, 0))
        for n in lista:
            for g in ("curvaf", "curvar"):
                p[f"{g}_{n}"] = (rot("x", -s * 180 / self.nr), (0, 0, 0))

    def pose(self, p, n, t, fase=0., pasos=2, cabeceo=.6):
        """t 0..1 del bucle. Las ruedas motrices van pegadas al hueso de su curva."""
        w = 2 * math.pi * t
        s = (-1 + 2 * t) * pasos / 2
        p[f"carro_{n}"] = (rot("x", cabeceo * math.sin(w + fase)), (0, 0, .045 * (1 + math.sin(w + fase + .8))))
        p[f"sube_{n}"] = (I3, (0, s * self.paso, 0))
        p[f"baja_{n}"] = (I3, (0, -s * self.paso, 0))
        for g in ("curvaf", "curvar"):
            p[f"{g}_{n}"] = (rot("x", -s * 180 / self.nr), (0, 0, 0))


def ruedota(o: Obra, juego, hueso, R, W, goma="goma", llanta="acero", cubo="oro", tacos=12, lados=20, afuera=1):
    """Rueda enorme de tractor, centrada en el origen, eje X. Se repite cada 360/tacos grados."""
    o.en(juego, hueso)
    w = W / 2
    o.torno((0, 0, 0), [(R * .52, -w * .82), (R * .8, -w), (R * .93, -w * .86), (R * .97, -w * .4), (R * .97, w * .4),
                        (R * .93, w * .86), (R * .8, w), (R * .52, w * .82)], goma, "x", lados, tapas=False)
    for k in range(tacos):
        for s in (1, -1):
            r = rot("x", 360 / tacos * (k + (.5 if s < 0 else 0)))
            o.malla([(s * w * .02, -.16 * R, R * .95), (s * w * 1.0, .02 * R, R * .87), (s * w * 1.0, .17 * R, R * .87), (s * w * .02, .02 * R, R * .95),
                     (s * w * .04, -.12 * R, R * 1.03), (s * w * .9, .04 * R, R * .97), (s * w * .9, .14 * R, R * .97), (s * w * .04, .01 * R, R * 1.03)],
                    [q if s > 0 else q[::-1] for q in ((4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))], goma, r=r)
    s = afuera
    P = [(R * .56, .7), (R * .56, .82), (R * .48, .84), (R * .44, .5), (R * .3, .42), (R * .28, .62), (R * .2, .66)]
    v = [(a, s * b * w) for a, b in P]
    if s < 0:
        v = v[::-1]
    o.torno((0, 0, 0), v, llanta, "x", 16, tapas=False)
    o.cil((s * w * .78, 0, 0), R * .2, w * .5, cubo, "x", 12, b=.06)
    for k in range(tacos // 2):
        a = 4 * math.pi * k / tacos
        o.bulon((s * w * .84, R * .52 * math.cos(a), R * .52 * math.sin(a)), (s, 0, 0), cubo, .09, .08)
    o.cil((-s * w * .3, 0, 0), R * .5, w * .8, "acero", "x", 12)


# -- armas -------------------------------------------------------------------------------------------

def canon(o: Obra, y0, z, L, r, m="tubo", aro="oro", x=0., freno=True, n=14, funda=None):
    """Cañón hacia +Y desde y0, con funda en la base, aros y freno de boca."""
    c = (x, y0, z)
    f = L * .24
    o.torno(c, [(r * 1.6, 0), (r * 1.6, f * .7), (r * 1.35, f)], funda or m, "y", n, tapas=False)
    for a, b in ((0, .05), (.62, .05)):
        o.torno((x, y0 + f * a, z), [(r * 1.6, 0), (r * 1.85, .03 * L * .2), (r * 1.85, b * L), (r * 1.6, b * L + .02)], aro, "y", n, tapas=False)
    o.torno((x, y0 + f, z), [(r * 1.12, 0), (r, L - f)], m, "y", n, tapas=False)
    if freno:
        k = r * 4.4
        o.torno((x, y0 + L - k, z), [(r, 0), (r * 1.5, r * .3), (r * 1.55, k - r * .2), (r * 1.4, k), (r * .95, k), (r * .9, k * .6)], m, "y", n, tapas=False)
        for i in range(2):
            for s in (1, -1):
                o.caja((x + s * r * 1.42, y0 + L - k * (.72 - .36 * i), z), (r * .4, k * .16, r * 1.4), "negro")
    o.cil((x, y0 + L - r * 1.2, z), r * .92, .06, "negro", "y", n)


def coraza(o: Obra, E, base, lados, techo, e=.12, ch=.05, junta=.025, falda=None):
    """Mitad derecha de una torre por secciones E = [(y, media manga abajo, m. m. centro, m. m. techo, z0, z1, z2)],
    de adelante hacia atrás. lados/techo: material por tramo (o uno para todos). Se espeja por copia."""
    def pt(i, j):
        y, a, b, c, z0, z1, z2 = E[i]
        return V([[0, y, z0], [a, y, z0], [b, y, z1], [c, y, z2], [0, y, z2]][j], dtype=float)
    n = len(E)
    o.loft([[pt(i, j) for j in range(5)] for i in range(n)], base)
    get = lambda m, i: m if isinstance(m, str) else m[i % len(m)]
    for i in range(n - 1):
        for a, b, m in ((1, 2, falda or lados), (2, 3, lados)):
            o.chapa([pt(i + 1, a), pt(i, a), pt(i, b), pt(i + 1, b)], get(m, i), e=e, ch=ch, junta=junta)
        if min(E[i][3], E[i + 1][3]) > .15:
            p, q = pt(i, 3), pt(i + 1, 3)
            o.chapa([(.02, p[1], p[2]), (.02, q[1], q[2]), q, p], get(techo, i), e=e, ch=ch, junta=junta)
    return pt


def torreta(o: Obra, juego="chica", hueso="chica", hc="chica_canon", m1="acero", m2="acero", aro="oro", dos=False, L=3.0, r=.12, extra=True):
    """Torreta chica (anillo de 1 m), origen en el centro del anillo, frente +Y."""
    o.en(juego, hueso)
    o.cil((0, 0, .12), 1.0, .24, "acero", "z", 18, b=.05)
    E = [(1.05, .62, .7, .42, .22, .5, .8), (.35, .9, 1.02, .66, .22, .54, 1.06), (-.9, .9, 1.0, .66, .22, .54, 1.06), (-1.5, .6, .7, .5, .34, .56, .88)]
    k0 = len(o.partes)
    coraza(o, E, "acero", [m1, m2, m1], [m2, m1, m2], e=.09, ch=.035, junta=.02)
    espejar(o, k0)
    if extra:
        o.cil((.3, -.4, 1.18), .3, .16, aro, "z", 10, b=.04)
        o.caja((-.4, .1, 1.24), (.3, .42, .26), "acero", b=.04)
        o.caja((-.4, .33, 1.26), (.2, .04, .14), "vidrio")
    o.en(juego, hc)
    o.caja((0, 1.05, .54), (.95 if dos else .6, .5, .44), aro, b=.07)
    for x in ((-.27, .27) if dos else (0,)):
        canon(o, 1.2, .54, L, r, x=x, aro=aro, n=10)


def espejar(o: Obra, desde):
    """Duplica espejadas en X (textura propia) las partes agregadas desde el índice `desde`."""
    M = o.pila[-1]
    S = M @ ESX @ np.linalg.inv(M)
    for p in list(o.partes[desde:]):
        q = dict(p)
        q["v"] = p["v"] @ S[:3, :3].T + S[:3, 3]
        q["f"] = [f[::-1] for f in p["f"]]
        o.partes.append(q)


# -- equipamiento ------------------------------------------------------------------------------------

def baranda(o: Obra, pts, m="oro", h=.7, paso=1.6, r=.035, dos=True):
    pts = V(pts, dtype=float)
    for a, b in zip(pts, pts[1:]):
        L = np.linalg.norm(b - a)
        n = max(1, int(round(L / paso)))
        for i in range(n + 1):
            p = a + (b - a) * i / n
            o.tubo([p, p + [0, 0, h]], r, m, 4)
        for z in ((h, h * .5) if dos else (h,)):
            o.tubo([a + [0, 0, z], b + [0, 0, z]], r * .9, m, 4)


def escalera(o: Obra, a, b, lado, m="oro", w=.55, paso=.32):
    """De a hasta b; `lado` es la dirección de los peldaños."""
    a, b, l = V(a, dtype=float), V(b, dtype=float), V(lado, dtype=float) * w / 2
    for s in (-1, 1):
        o.tubo([a + s * l, b + s * l], .045, m, 4)
    n = int(np.linalg.norm(b - a) / paso)
    for i in range(1, n):
        p = a + (b - a) * i / n
        o.tubo([p - l, p + l], .032, m, 4)


def cajon(o: Obra, c, d, m, fleje="oro", b=.06):
    o.caja(c, d, m, b=b)
    x, y, z = d
    for k in (-.3, .3):
        o.caja((c[0], c[1] + k * y, c[2]), (x + .06, .1, z + .06), fleje)


def reja(o: Obra, c, d, eje, n, m="oruga", marco=None):
    """Persiana: n listones sobre la caja c, d; eje = dirección en que se repiten (0 x, 1 y, 2 z)."""
    c, d = V(c, dtype=float), V(d, dtype=float)
    if marco:
        o.caja(c, d * V([1.0, 1.0, 1.0]) * .96, marco)
    for i in range(n):
        q, e = c.copy(), d.copy()
        q[eje] += d[eje] * ((i + .5) / n - .5)
        e[eje] = d[eje] / n * .5
        o.caja(q, e * 1.03, m)


def antena(o: Obra, x, y, z, h, m="oruga", base="oro"):
    o.cil((x, y, z + .2), .13, .4, base, "z", 8)
    o.torno((x, y, z + .3), [(.05, 0), (.03, h * .6), (.015, h)], m, "z", 5)


def bandera(o: Obra, juego, hueso, base, largo, alto, m, ondas=1.5, dir=(0, -1, 0), puntas=0., n=8, caida=.25):
    """Paño ondeado, doble cara, colgado de un asta que está en `base` (esquina de arriba)."""
    o.en(juego, hueso)
    d = V(dir, dtype=float)
    lat = np.cross(d, [0, 0, 1.0])
    lat /= np.linalg.norm(lat)
    base = V(base, dtype=float)
    v = []
    for i in range(n + 1):
        u = i / n
        off = lat * (.16 * alto * u ** .5 * math.sin(ondas * 2 * math.pi * u)) + V([0, 0, -caida * largo * u * u])
        a = 1 - puntas * u
        for z in (0, -alto * .5, -alto):
            v.append(base + d * largo * u + off + V([0, 0, z * a - alto * (1 - a) * .5]))
    f = [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(n) for j in range(2)]
    v = V(v)
    g = lat * .012
    o.malla(np.concatenate([v + g, v - g]), [q[::-1] for q in f] + [tuple(k + len(v) for k in q) for q in f], m)


def colgante(o: Obra, c, ancho, alto, normal, m, borde=None, jiron=0., n=5):
    """Estandarte colgado contra una pared (c: centro del borde de arriba)."""
    nn = V(normal, dtype=float)
    s = np.cross([0, 0, 1.0], nn)
    s /= np.linalg.norm(s)
    c = V(c, dtype=float)
    v = []
    for i in range(n + 1):
        u = i / n - .5
        fondo = alto * (1 - jiron * (.5 + .5 * math.sin(i * 2.4 + c[1])))
        for w in (0, .5, 1):
            v.append(c + s * ancho * u + nn * (.05 + .06 * math.sin(i * 2.1) * w) + V([0, 0, -fondo * w]))
    f = [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(n) for j in range(2)]
    q = V(v)
    nq = np.cross(q[1] - q[0], q[3] - q[0])
    o.malla(q, f if nq @ nn > 0 else [k[::-1] for k in f], m)
    o.tubo([c - s * ancho * .54 + nn * .07, c + s * ancho * .54 + nn * .07], .05, borde or "oro", 5)


def gancho(o: Obra, p, largo, m="oro", cable="oruga"):
    x, y, z = p
    for s in (-.09, .09):
        o.tubo([(x + s, y, z), (x + s, y, z - largo)], .025, cable, 4)
    o.caja((x, y, z - largo - .22), (.42, .34, .5), m, b=.06)
    o.torno((x, y, z - largo - .68), [(.24, -.05), (.24, .05), (.13, .05), (.13, -.05)], "oruga", "x", 8, cerrado=True)


def triangulo(o: Obra, c, ux, uy, L, m, e=.06):
    """Triángulo equilátero en relieve."""
    c, ux, uy = V(c, dtype=float), V(ux, dtype=float), V(uy, dtype=float)
    h = L * .866
    o.chapa([c - ux * L / 2 - uy * h / 3, c + ux * L / 2 - uy * h / 3, c + uy * h * 2 / 3], m, e=e, junta=0, ch=min(.04, e * .8))


def placa(o: Obra, c, ux, uy, a, b, m, e=.1, ch=.05, corte=0.):
    """Chapa rectangular centrada en c (ux a lo ancho, uy a lo alto; normal ux x uy), con esquinas cortadas."""
    c, ux, uy = V(c, dtype=float), V(ux, dtype=float), V(uy, dtype=float)
    a, b = a / 2, b / 2
    if corte:
        k = corte
        P = [(-a + k, -b), (a - k, -b), (a, -b + k), (a, b - k), (a - k, b), (-a + k, b), (-a, b - k), (-a, -b + k)]
    else:
        P = [(-a, -b), (a, -b), (a, b), (-a, b)]
    o.chapa([c + ux * x + uy * y for x, y in P], m, e=e, junta=0, ch=ch)


# -- pose general ------------------------------------------------------------------------------------

CUADROS = {"idle": 48, "move": 24, "attack": 36}


def pose_general(anim, f, torres=(), tiros=(), casco=("hull",), antenas=(), banderas=(), peso=1.):
    """torres: [(hueso, amplitud en grados, fase)]; tiros: [(hueso del cañón, dirección de retroceso, metros, cuadro)].
    El módulo agrega orugas, ruedas y grúas."""
    N = CUADROS[anim]
    t = f / N
    w = 2 * math.pi * t
    s = math.sin
    p = {}
    c0 = casco[0]
    if anim == "idle":
        p[c0] = (I3, (0, 0, .012 * s(6 * w)))
        for k, (h, amp, fase) in enumerate(torres):
            p[h] = (rot("z", amp * (s(w + fase) - s(fase))), (0, 0, 0))
    elif anim == "move":
        p[c0] = (rot("x", .4 * peso * s(w)) @ rot("y", .35 * peso * s(w + 1.2)), (0, 0, .05 * s(2 * w)))
    else:
        fuerte = max((g for g in tiros), key=lambda g: g[2], default=None)
        c = golpe(f, fuerte[3], 2.5, 11) if fuerte else 0
        d = V(fuerte[1], dtype=float) if fuerte else V([0, -1.0, 0])
        p[c0] = (rot("x", .9 * peso * c * (-d[1])) @ rot("y", .9 * peso * c * d[0]), tuple(.18 * peso * c * d))
        for h, dd, m, f0 in tiros:
            # el que dispara al final termina de volver en la vuelta siguiente del bucle
            p[h] = (I3, tuple(V(dd, dtype=float) * m * max(golpe(f, f0, 1.2, 8 + 3 * m), golpe(f + N, f0, 1.2, 8 + 3 * m))))
    for h in antenas:
        p[h] = (rot("x", (-2.5 if anim == "move" else 0) + 1.5 * s(2 * w)) @ rot("y", s(w)), (0, 0, 0))
    for k, h in enumerate(banderas):
        p[h] = (rot("z", 9 * s(w + k) + 4 * s(2 * w + 1 + k)) @ rot("x", 3 * s(w + 2 * k)), (0, 0, 0))
    return p, t, w


class Bateria:
    """Torretas iguales repartidas: copias, huesos, giro en reposo y disparos."""

    def __init__(self, juego, hueso, canon, lista, eje_canon, boca, retro=.4, amp=14, padre="hull"):
        # lista: [(nombre, x, y, z, giro en grados (0 = adelante), escala)]
        self.__dict__.update(juego=juego, hueso=hueso, canon=canon, lista=lista, eje=eje_canon, boca=boca, retro=retro, amp=amp, padre=padre)

    def M(self, it):
        n, x, y, z, g, e = it
        return mat(rot("z", g) * e, (x, y, z))

    def colocar(self, o, *juegos):
        for j in juegos or (self.juego,):
            o.copias[j] = [(self.M(it), suf(it[0])) for it in self.lista]

    def huesos(self, H):
        for it in self.lista:
            M, n = self.M(it), it[0]
            q = lambda p: tuple((M @ V([*p, 1]))[:3])
            H[f"{self.hueso}_{n}"] = (self.padre if isinstance(self.padre, str) else self.padre[n], q((0, 0, 0)))
            H[f"{self.canon}_{n}"] = (f"{self.hueso}_{n}", q(self.eje))
            H[f"muzzle_{self.hueso}_{n}"] = (f"{self.canon}_{n}", q(self.boca))

    def torres(self):
        return [(f"{self.hueso}_{it[0]}", self.amp * (1 if k % 2 else -1), k * 1.7) for k, it in enumerate(self.lista)]

    def tiros(self, f0, paso):
        out = []
        for k, it in enumerate(self.lista):
            d = rot("z", it[4]) @ V([0, -1.0, 0])
            out.append((f"{self.canon}_{it[0]}", tuple(d), self.retro * it[5], f0 + paso * k))
        return out

    def disparos(self, f0, paso):
        return tuple((f0 + paso * k, f"muzzle_{self.hueso}_{it[0]}") for k, it in enumerate(self.lista))


def en_esquinas(x, y):
    return {"FR": mat(None, (x, y, 0)), "FL": ESX @ mat(None, (x, y, 0)), "RR": ESY @ mat(None, (x, y, 0)), "RL": ESX @ ESY @ mat(None, (x, y, 0))}
