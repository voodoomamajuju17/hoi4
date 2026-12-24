"""Kit de aviones: fuselajes por secciones, alas y colas de perfil, barquillas con turbina que gira, cabinas. Nariz hacia +Y."""
from __future__ import annotations

from comun import *
from naval import X, Y, Z  # noqa: F401


def plano(o, S, arriba="casco", abajo="panza", punta=True):
    """Ala, cola o brazo de perfil aerodinámico. S: [(x, borde de ataque, borde de fuga, z, espesor)] de la raíz a la punta (+X)."""
    T, B = [], []
    for x, a, b, z, e in S:
        c = a - b
        T.append([V([x, y, w]) for y, w in ((a, z), (a - .06 * c, z + .34 * e), (a - .3 * c, z + .58 * e), (a - .65 * c, z + .36 * e), (b, z + .03))])
        B.append([V([x, y, w]) for y, w in ((b, z + .03), (b, z - .03), (a - .5 * c, z - .34 * e), (a - .1 * c, z - .3 * e), (a, z))])
    o.loft(T, arriba, tapas=False)
    o.loft(B, abajo, tapas=False)
    if punta:
        o.malla([*T[-1], *B[-1][1:-1]], [tuple(range(8))], arriba)


def fuselaje(o, S, m="casco", panza="panza", n=10, corte=3, medio=None):
    """Mitad derecha (se espeja por copia). S: [(y, media manga, z de abajo, z de arriba, exponente)] de la nariz a la cola."""
    R = []
    for y, w, a, b, p in S:
        q = []
        for k in range(n + 1):
            t = math.radians(-90 + 180 * k / n)
            f = lambda v: math.copysign(abs(v) ** p, v)
            q.append(V([max(0., w * f(math.cos(t))) if 0 < k < n else 0., y, (a + b) / 2 + (b - a) / 2 * f(math.sin(t))]))
        R.append(q)
    o.loft([r[:corte + 1] for r in R], panza, tapas=False)
    o.loft([r[corte:] for r in R], m, tapas=False)
    for r, s in ((R[0], 1), (R[-1], -1)):
        o.malla(r, [tuple(range(n + 1))[::-s]], m)
    return R


def barquilla(o, r, L, m="casco", labio="oro", juego="motor", fan="fan", palas=16):
    """Turbina de gran caudal; origen en el centro, boca hacia +Y. El disco de álabes va en el juego y hueso `fan`."""
    o.en(juego, "hull")
    P = [(r * .5, -L * .5), (r * .62, -L * .42), (r * .9, -L * .28), (r * 1.06, L * .05), (r * 1.08, L * .3), (r * 1.02, L * .45)]
    o.torno((0, 0, 0), P, m, "y", 20, tapas=False)
    o.torno((0, 0, 0), [(r * 1.02, L * .45), (r * .97, L * .49), (r * .9, L * .47)], labio, "y", 20, tapas=False)
    o.torno((0, 0, 0), [(r * .9, L * .47), (r * .88, L * .28), (.02, L * .27)], "grafito", "y", 20, tapas=False)
    o.torno((0, 0, 0), [(.02, -L * .44), (r * .46, -L * .45), (r * .5, -L * .5)], "negro", "y", 16, tapas=False)
    o.cil((0, -L * .46, 0), r * .3, L * .16, "grafito", "y", 12, r2=r * .3); o.torno((0, 0, 0), [(.02, -L * .66), (r * .3, -L * .52)], "acero", "y", 12, tapas=False)
    for t in (-.28, .05):
        q = float(np.interp(t * L, [p[1] for p in P], [p[0] for p in P]))
        o.torno((0, 0, 0), [(q * 1.012, L * t - .03), (q * 1.012, L * t + .03)], "casco2", "y", 20, tapas=False)
    o.en(fan, "fan")
    o.torno((0, 0, 0), [(r * .24, L * .28), (r * .2, L * .33), (.02, L * .4)], "acero", "y", 12, tapas=False)
    for k in range(palas):
        a = 2 * math.pi * k / palas
        c, s = math.cos(a), math.sin(a)
        d, e = .5 * math.pi * r / palas, .05 * L
        q = [V([c * R_ - s * w, L * .3 + y, s * R_ + c * w]) for R_, w, y in ((r * .2, -d * .4, e * .5), (r * .86, -d, e * .6), (r * .86, d, -e * .6), (r * .2, d * .4, -e * .5))]
        o.malla(q, [(0, 1, 2, 3), (3, 2, 1, 0)], "acero" if k % 2 else "grafito")


def cabina(o, S, marcos, m="vidrio", marco="casco2", r=.05):
    """Mitad derecha del techo de vidrio: S = [(y, media manga abajo, z abajo, z arriba)], de proa a popa. marcos: índices con cuaderna."""
    R = []
    for y, w, a, b in S:
        R.append([V([w, y, a]), V([w * .93, y, a + (b - a) * .45]), V([w * .6, y, a + (b - a) * .86]), V([0, y, b])])
    o.loft(R, m, tapas=False)
    for i in marcos:
        o.tubo(R[i], r, marco, 4)
    for k in (0, 2):
        o.tubo([q[k] for q in R], r, marco, 4)
    return R


def pose_avion(a, f, cuadros, fans=(), vueltas=6, peso=1.):
    """Vuelo: el avión flota, se ladea apenas y gira las turbinas. Hueso raíz `hull`."""
    N = cuadros[a]
    t, w = f / N, 2 * math.pi * f / N
    k = {"idle": .7, "move": 1., "attack": .6}[a] * peso
    s = math.sin
    p = {"hull": (rot("y", 2.6 * k * s(w)) @ rot("x", (1.2 if a != "move" else -1.5) * k * s(w + .8)), (0, 0, .22 * k * s(w + .4)))}
    for i, h in enumerate(fans):
        p[h] = (rot("y", (360 if i % 2 else -360) * vueltas * t), (0, 0, 0))
    return p, t, w


# -- aviones de apoyo cercano ---------------------------------------------------------------------------

def solido(o, S, m, tapas=True):
    """Cáscara cerrada por secciones cerradas; se da vuelta sola si quedó con la cara para adentro."""
    S = [[V(p, dtype=float) for p in s] for s in S]
    c = np.mean([p for s in S for p in s], 0)
    vol = 0.
    for A, B in zip(S, S[1:]):
        for i in range(len(A)):
            j = (i + 1) % len(A)
            for t in ((A[i], A[j], B[j]), (A[i], B[j], B[i])):
                vol += np.dot(t[0] - c, np.cross(t[1] - c, t[2] - c))
    if vol < 0:
        S = [s[::-1] for s in S]
    o.loft([[*s, s[0]] for s in S], m, tapas=False)
    if tapas:
        k = len(S[0])
        o.malla(S[0], [tuple(range(k))[::-1]], m); o.malla(S[-1], [tuple(range(k))], m)


def en_piel(F, y, t, g=0.):
    """Punto sobre un fuselaje (las mismas secciones de `fuselaje`), lado derecho: t = -90 panza, 0 costado, 90 lomo. g: altura sobre la chapa."""
    ys = [s[0] for s in F][::-1]

    def P(y, t):
        w, a, b, p = (float(np.interp(y, ys, [s[i] for s in F][::-1])) for i in (1, 2, 3, 4))
        f = lambda v: math.copysign(abs(v) ** p, v)
        return V([w * f(math.cos(math.radians(t))), y, (a + b) / 2 + (b - a) / 2 * f(math.sin(math.radians(t)))])
    q = P(y, t)
    if g:
        n = np.cross(P(y + .05, t) - P(y - .05, t), P(y, min(90, t + 2)) - P(y, max(-90, t - 2)))
        q = q + unir_(n) * g
    return q


def unir_(v):
    return V(v, dtype=float) / max(1e-9, np.linalg.norm(v))


def faja(o, F, y0, y1, m, t0=-60, t1=90, g=.03, ny=2, nt=10):
    """Franja pintada (o chapa sobrepuesta, con g grande) que abraza el fuselaje entre y0 (proa) e y1. Mitad derecha."""
    S = [[en_piel(F, y0 + (y1 - y0) * i / ny, t0 + (t1 - t0) * k / nt, g) for k in range(nt + 1)] for i in range(ny + 1)]
    for s in S:
        if t1 >= 90:
            s[-1][0] = 0.
    o.loft(S, m, tapas=False)


PERFIL = ((0, 0.), (.06, .34), (.3, .58), (.65, .36), (1., 0.))


def sobre(A, x, f, g=0.):
    """Punto en la cara de arriba de un ala de `plano`, en la estación x y a la fracción f de la cuerda (0 = borde de ataque)."""
    xs = [s[0] for s in A]
    a, b, z, e = (float(np.interp(x, xs, [s[i] for s in A])) for i in (1, 2, 3, 4))
    return V([x, a + (b - a) * f, z + e * float(np.interp(f, [p[0] for p in PERFIL], [p[1] for p in PERFIL])) + (.03 if f > .99 else 0) + g])


def en_ala(A, x, y, g=.03):
    """Como `sobre`, pero con la y del avión: para pintar signos encima del ala."""
    xs = [s[0] for s in A]
    a, b = (float(np.interp(x, xs, [s[i] for s in A])) for i in (1, 2))
    return sobre(A, x, min(1, max(0, (a - y) / (a - b))), g)


def pano(o, A, x0, x1, f0, f1, m, g=.03, nx=1):
    """Paño pintado sobre el ala entre dos estaciones y dos fracciones de la cuerda."""
    fs = [f0, *[p[0] for p in PERFIL if f0 < p[0] < f1], f1]
    o.loft([[sobre(A, x0 + (x1 - x0) * i / nx, f, g) for f in fs] for i in range(nx + 1)], m, tapas=False)


def alerones(o, A, x0, x1, f=.76, m="negro", r=.03):
    """La ranura de un alerón: tres trazos."""
    o.tubo([sobre(A, x0, 1., .0), sobre(A, x0, f, .01), sobre(A, x1, f, .01), sobre(A, x1, 1., .0)], r, m, 4)


def helice(o, juego, hueso, R, palas=5, c=.17, m="grafito", punta="ambar", cono=.3, buje=.9, paso=(64, 26), alfanje=.35, mano=1, mc="acero"):
    """Hélice de palas alfanje; cubo en el origen, tira hacia +Y. mano: 1 o -1, sentido de giro (para las contrarrotativas)."""
    o.en(juego, hueso)
    o.torno((0, 0, 0), [(cono * .92, -buje * .5), (cono, -buje * .2), (cono * .97, buje * .12), (cono * .72, buje * .42), (cono * .34, buje * .62), (.02, buje * .7)], mc, "y", 14)
    E = [(cono * .7, .5, 0.), (R * .3, .95, .1), (R * .55, 1.1, .0), (R * .78, .9, -.35), (R * .88, .72, -.62), (R * .96, .46, -.88), (R, .2, -1.05)]
    for k in range(palas):
        w = 2 * math.pi * k / palas
        N, T = V([math.cos(w), 0, math.sin(w)]), V([-math.sin(w), 0, math.cos(w)]) * mano
        S = []
        for r, q, s in E:
            b = math.radians(np.interp(r, [cono, R], paso))
            d, n = math.cos(b) * T + math.sin(b) * V([0, 1., 0]), -math.sin(b) * T + math.cos(b) * V([0, 1., 0])
            u, h = c * R * q / 2, c * R * (.16 if r < R * .5 else .08) * min(1, q + .3)
            o_ = N * r + T * alfanje * R * .3 * s
            S.append([o_ + d * u, o_ + d * u * .3 + n * h, o_ - d * u, o_ + d * u * .1 - n * h * .6])
        solido(o, S[:5], m); solido(o, S[4:], punta or m)


def cohetera(o, R=.6, L=3.2, m="casco2", boca="grafito", aro="naranja"):
    """Cápsula de diecinueve cohetes; origen en el centro, boca hacia +Y. Va en el juego que esté puesto."""
    o.torno((0, 0, 0), [(R * .55, -L * .5), (R * .9, -L * .4), (R, -L * .25), (R, L * .42), (R * .94, L * .47)], m, "y", 14, tapas=False)
    o.torno((0, 0, 0), [(R * .5, -L * .47), (R * .55, -L * .5)], "negro", "y", 14); o.cil((0, L * .455, 0), R * .95, L * .03, boca, "y", 14)
    o.torno((0, 0, 0), [(R * 1.015, L * .28), (R * 1.015, L * .32)], aro, "y", 14, tapas=False)
    for n, r in ((1, 0), (6, .42), (12, .78)):
        for k in range(n):
            a = 2 * math.pi * (k + .5 * (n > 6)) / n
            o.cil((R * r * math.cos(a), L * .473, R * r * math.sin(a)), R * .125, .02, "negro", "y", 6)


def bola_optica(o, p, r=.4, cuello=.25, m="casco2"):
    """Torreta de sensores: cuello, bola y dos lentes al frente. Cuelga de p."""
    x, y, z = p
    o.cil((x, y, z - cuello / 2), r * .82, cuello, "grafito", "z", 12)
    c = V([x, y, z - cuello - r * .7])
    o.torno(tuple(c), [(r * math.sin(math.radians(q)), -r * math.cos(math.radians(q))) for q in (6, 35, 62, 90, 118, 145, 174)], m, "z", 14)
    o.cil(tuple(c + V([-r * .28, r * .8, .02])), r * .36, r * .35, "vidrio", "y", 12); o.cil(tuple(c + V([r * .42, r * .72, .1])), r * .2, r * .35, "vidrio", "y", 10)


def pilon(o, x, y, z0, z1, l=2.4, e=.2, m="casco2"):
    """Soporte de carga colgado del ala, con el riel abajo."""
    o.caja((x, y, (z0 + z1) / 2), (e, l, z1 - z0), m, afina=(1, 1.15)); o.caja((x, y, z0), (e * 1.5, l * 1.25, .14), "grafito", b=.03)


def marco_ala(A, x, f):
    """Punto sobre el ala y sus dos direcciones (hacia la punta y hacia proa), para apoyar un signo plano."""
    return sobre(A, x, f), unir_(sobre(A, x + .3, f) - sobre(A, x - .3, f)), unir_(sobre(A, x, f - .06) - sobre(A, x, f + .06))


def en_v(o, S, c, g, m="casco", m2="casco2", canto=None, r=.05):
    """Derivas en V: `S` como en `plano`, apoyadas en c (x, z) y abiertas g grados desde la horizontal. Va en el juego espejado."""
    o.mover(mat(rot("y", -g), (c[0], 0, c[1])))
    plano(o, S, m, m2)
    if canto:
        o.tubo([(x, a + .02, z) for x, a, b, z, e in S], r, canto, 4)
    o.volver()


def cifra(o, F, y, texto, h, t0=6, t1=48, m="marca", g=.07):
    """Número pintado en los dos costados del fuselaje, centrado en y y recostado sobre la chapa entre los ángulos t0 y t1."""
    from naval import numero
    L = h * (.78 * (len(texto) - 1) + .55)
    for s in (1, -1):
        e = V([s, 1, 1])
        a, b = en_piel(F, y, t0), en_piel(F, y, t1)
        der = (en_piel(F, y + .8, t0) - en_piel(F, y - .8, t0)) * e * s
        der, arr = unir_(der), unir_((b - a) * e)
        numero(o, a * e - der * L / 2, der, arr, texto, h, m, g=g)


# -- cazas y bombarderos ------------------------------------------------------------------------------------

def tobera(o, c, r, L, m="acero", n=16, aro=None):
    """Tobera de pétalos con la boca hacia -Y; c: centro del arranque."""
    o.torno(c, [(r * .72, -L), (r * .94, -L * .45), (r, 0)], m, "y", n, tapas=False)
    o.torno(c, [(.02, -L * .3), (r * .62, -L * .34), (r * .66, -L * .9), (r * .72, -L)], "negro", "y", n, tapas=False)
    for k in range(0, n, 2):
        a = 2 * math.pi * k / n
        o.tubo([V(c) + V([r * q * math.cos(a), y, r * q * math.sin(a)]) for q, y in ((1.005, -.04 * L), (.945, -.45 * L), (.73, -.98 * L))], .025, "negro", 3)
    if aro:
        o.torno(c, [(r * 1.02, -.08 * L), (r * 1.07, 0), (r * 1.02, .08 * L)], aro, "y", n, tapas=False)


def tobera_plana(o, x, y, z, w, h, L, m="acero", labio=None):
    """Tobera chata de dos labios, boca hacia -Y; (x, y, z) es el centro del arranque."""
    for s in (1, -1):
        o.caja((x, y - L / 2, z + s * h / 2), (w, L, h * .16), m); o.caja((x + s * w / 2, y - L * .4, z), (h * .14, L * .8, h), m)
        if labio:
            o.caja((x, y - L * .93, z + s * h / 2), (w * 1.02, L * .12, h * .2), labio)
    o.caja((x, y - L * .55, z), (w * .97, .05, h * .9), "negro")
    for k in range(1, 4):
        o.caja((x + w * (k / 4 - .5), y - L * .62, z), (.05, L * .2, h * .84), "grafito")


def conducto(o, S, m, labio, r=.09, hondo=.6, panel=None):
    """Toma de aire y barquilla en una sola cáscara. S: [(y, [(x, z)...])] de la boca a popa, contorno cerrado; labio alrededor de la boca."""
    C = [[V([x, y, z]) for x, z in q] for y, q in S]
    solido(o, C, m, tapas=False)
    B = [p - Y * hondo for p in C[0]]
    o.malla(B, [tuple(range(len(B)))], "negro"); o.malla(B, [tuple(range(len(B)))[::-1]], "negro")
    o.tubo([*C[0], C[0][0]], r, labio, 5)


def cifra_ala(o, A, x, f, texto, h, m="marca", g=.06, lados=(1, -1)):
    """Número pintado encima de las dos alas, legible desde arriba con la nariz para el norte. Va en un juego sin espejar."""
    from naval import numero
    p, a, b = marco_ala(A, x, f)
    L = h * (.78 * (len(texto) - 1) + .55)
    for s in lados:
        e = V([s, 1, 1])
        der, arr = a * e * s, b * e
        numero(o, p * e - der * L / 2 - arr * h / 2, der, arr, texto, h, m, g=g)


class Bombas:
    """Bombas que caen de la bodega en la animación de ataque: se abren las compuertas, salen de a una y se pierden de vista abajo.
    lista: [(nombre, punto, cuadro)]; ancho, y0, y1, z: la compuerta derecha, con la bisagra en x = ancho."""

    def __init__(self, lista, ancho, y0, y1, z, grados=104, vuelo=26, g=.05, cola=.028, padre="hull"):
        self.__dict__.update(lista=lista, ancho=ancho, y0=y0, y1=y1, z=z, grados=grados, vuelo=vuelo, g=g, cola=cola, padre=padre)
        self.a, self.b = min(c for *_, c in lista) - 9, max(c for *_, c in lista) + 9

    def colocar(self, o, m="panza"):
        o.copias["bomba"] = [(mat(None, p), suf(n)) for n, p, _ in self.lista]
        o.libres = set(getattr(o, "libres", ())) | {"bomba"}
        o.en("puerta", "puerta")
        y, L, w = (self.y0 + self.y1) / 2, self.y0 - self.y1, self.ancho
        o.caja((w / 2 + .01, y, self.z - .05), (w - .05, L, .1), m, b=.02)
        for k in range(5):
            o.caja((w / 2, self.y1 + L * (k + .5) / 5, self.z + .02), (w * .86, .12, .1), "grafito")
        for k in (.2, .8):
            o.cil((w, self.y1 + L * k, self.z - .04), .09, .5, "acero", "y", 8)
        o.copias["puerta"] = [(np.eye(4), suf("D")), (ESX, suf("I"))]
        o.en("bodega", "hull")
        o.caja((0, y, self.z + .1), (2 * w, L, .1), "negro")

    def huesos(self, H):
        for n, p, _ in self.lista:
            H[f"bomba_{n}"] = (self.padre, tuple(p))
        for n, s in (("D", 1), ("I", -1)):
            H[f"puerta_{n}"] = (self.padre, (s * self.ancho, (self.y0 + self.y1) / 2, self.z))

    def pose(self, p, a, f):
        for n, _, c in self.lista:
            t = f - c
            if a == "attack" and 0 <= t < self.vuelo:
                u = min(1., t / 20)
                p[f"bomba_{n}"] = (rot("x", -58 * u * u * (3 - 2 * u)), (0, -self.cola * t * t, -.12 * t - self.g * t * t / 2), 1. if t < self.vuelo - 2 else .02)
            else:
                p[f"bomba_{n}"] = (np.eye(3), (0, 0, 0), .02)
        k = 0.
        if a == "attack":
            k = min(1, max(0, (f - self.a) / 8)) * min(1, max(0, (self.b + 9 - f) / 9))
        k = k * k * (3 - 2 * k)
        p["puerta_D"], p["puerta_I"] = (rot("y", -self.grados * k), (0, 0, 0)), (rot("y", self.grados * k), (0, 0, 0))


def bomba(o, L=2.6, r=.32, m="misil", aro="naranja"):
    """Bomba planeadora gorda con aletas de rejilla; origen en el centro, nariz +Y."""
    o.en("bomba", "bomba")
    o.torno((0, 0, 0), [(r * .5, -L * .5), (r * .82, -L * .36), (r, -L * .12), (r, L * .2), (r * .72, L * .38), (r * .3, L * .48), (.01, L * .5)], m, "y", 12)
    o.cil((0, L * .12, 0), r * 1.03, L * .05, aro, "y", 12); o.cil((0, -L * .2, 0), r * 1.03, L * .03, "grafito", "y", 12)
    for g in (45, 135, 225, 315):
        c, s = math.cos(math.radians(g)), math.sin(math.radians(g))
        o.malla([V([c * a, b, s * a]) for a, b in ((r * .6, -L * .32), (r * 1.7, -L * .4), (r * 1.7, -L * .54), (r * .5, -L * .5))], [(0, 1, 2, 3), (3, 2, 1, 0)], "casco2")


def cifra_deriva(o, x, y, z, texto, h, m="marca", g=.04):
    """Número en las dos caras de una deriva vertical, centrado en y; x: media manga de la deriva a esa altura."""
    from naval import numero
    L = h * (.78 * (len(texto) - 1) + .55)
    for s in (1, -1):
        numero(o, (s * x, y - s * L / 2, z), (0, s, 0), (0, 0, 1), texto, h, m, g=g)
