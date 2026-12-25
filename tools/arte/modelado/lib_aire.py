"""Aviones del Liberculto (2026-12-27): drones de los talleres de Kiev. Ninguno lleva a nadie adentro. Acá el fanatismo es sobrio, como en cualquier avión de verdad: va en lo que
se pinta con plantilla. La ranura de los sensores tiene forma de cruz, las tomas de aire son ojivales, la zona que no se pisa lleva la serpiente ("NO PISAR") y el ala avisa que es
propiedad privada. Negro mate, violeta de casco, cantos ámbar y muy poco neón."""
from lib_tierra import *
from aereo import *
from efe_estilo import Salva, misil

MAR = True
PISO = -14.
ANIMS = {"idle": 96, "move": 96, "attack": 96}
_c = lambda c, c2, **k: dict(c=c, c2=c2, cm=.35, cu=.5, cb=.12, r=.58, me=.12, g=.5, s=.9, ba=0., pan=.62, pl=.42, fi=(108, 106, 114)) | k
MATS = MATS | {
    "casco": _c((54, 53, 61), (45, 44, 52)), "casco2": _c((36, 35, 41), (30, 29, 35)), "panza": _c((74, 72, 82), (64, 62, 72)), "malva": _c((88, 58, 100), (74, 48, 84), fi=(140, 122, 148)),
    "misil": dict(c=(196, 190, 176), r=.45, g=.3, s=.6, ba=0.), "llama": dict(c=(255, 150, 215), r=.3, g=0., s=0., ba=0.), "naranja": dict(c=(204, 143, 32), r=.5, g=.3, s=.6, ba=0.),
    "marca": pintura((186, 178, 156)) | dict(pin=True), "aviso": pintura((204, 143, 32)) | dict(pin=True), "sombra": pintura((70, 52, 80)) | dict(pin=False), "vidrio": dict(c=(16, 18, 26), r=.1, me=.4, g=0., s=.2, ba=0.),
}
LETRAS.update({"D": [(0, 0, 0, 1), (0, 1, .75, 1), (.75, 1, 1, .72), (1, .72, 1, .28), (1, .28, .75, 0), (.75, 0, 0, 0)], "S": [(1, 1, 0, 1), (0, 1, 0, .5), (0, .5, 1, .5), (1, .5, 1, 0), (1, 0, 0, 0)],
               "V": [(0, 1, .5, 0), (.5, 0, 1, 1)], "N": [(0, 0, 0, 1), (0, 1, 1, 0), (1, 0, 1, 1)], "I": [(.5, 0, .5, 1)], "O": [(0, 0, 0, 1), (0, 1, 1, 1), (1, 1, 1, 0), (1, 0, 0, 0)], "E": [(1, 1, 0, 1), (0, 1, 0, 0), (0, 0, 1, 0), (0, .5, .8, .5)],
               "P": [(0, 0, 0, 1), (0, 1, 1, 1), (1, 1, 1, .5), (1, .5, 0, .5)], "R": [(0, 0, 0, 1), (0, 1, 1, 1), (1, 1, 1, .5), (1, .5, 0, .5), (.45, .5, 1, 0)], "A": [(0, 0, 0, .7), (0, .7, .5, 1), (.5, 1, 1, .7), (1, .7, 1, 0), (0, .42, 1, .42)]})


def pegar(o, q, C, m, g=0., anillos_=4, dorso=False):
    """Calco sobre chapa curva: contorno C (2D antihorario) rellenado en anillos desde su centro, para que no se hunda. q(u, v, realce)."""
    c = np.mean(np.array(C, dtype=float), 0); R = [[c + (V(p, dtype=float) - c) * k / anillos_ for p in C] for k in range(1, anillos_ + 1)]
    n = len(C); v = [q(*c, g)] + [q(*p, g) for r in R for p in r]
    F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + (k - 1) * n + i, 1 + k * n + i, 1 + k * n + (i + 1) % n, 1 + (k - 1) * n + (i + 1) % n) for k in range(1, anillos_) for i in range(n)]
    o.malla(v, F, m)


def densa(C, paso=.3):
    """El mismo contorno con más puntos por lado."""
    out = []
    for a, b in zip(C, [*C[1:], C[0]]):
        a, b = V(a, dtype=float), V(b, dtype=float); k = max(1, int(np.linalg.norm(b - a) / paso)); out += [tuple(a + (b - a) * i / k) for i in range(k)]
    return out


def leyenda(o, q, txt, h, m="marca", g=.17):
    """Rótulo de plantilla sobre chapa curva; el espacio separa palabras."""
    k = h * .62 * 1.45; L = len(txt) * k - k * .31; x = -L / 2 + h * .31
    for c in txt:
        if c != " ":
            rotulo_c(o, lambda u, v, r=0., x=x: q(x + u, v, .012 + r), c, h, m, g, 3)
        x += k


def no_pisar(o, q, h=.34, m="aviso"):
    """La serpiente enroscada arriba del aviso de siempre: NO PISAR. q(u, v, realce)."""
    T = np.linspace(0, 1, 26); S = [V([(.95 - .72 * t) * h * 2.0 * math.cos(4.6 * math.pi * t), h * (1.7 + .55 * math.sin(4.6 * math.pi * t) * (1 - .6 * t) + 1.7 * t)]) for t in T]
    for a, b in zip(S, S[1:]):
        d = b - a; d = d / max(1e-6, np.linalg.norm(d)); w = V([-d[1], d[0]]) * h * .1; o.malla([q(*(a - w), .012), q(*(b - w), .012), q(*(b + w), .012), q(*(a + w), .012)], [(0, 1, 2, 3)], m)
    e = S[-1]; o.malla([q(*(e + V(p) * h), .014) for p in ((-.3, -.16), (.18, -.2), (.46, .04), (.18, .26), (-.26, .16))], [tuple(range(5))], m)
    leyenda(o, q, "NO PISAR", h, m)


def cruz_sensor(o, q, h, w=.105, brazo=.56, alto=.71, neon=True):
    """La ranura de los sensores: una cruz de vidrio negro con canto ámbar y, en el cruce, el ojo. q(u, v, realce) sobre la proa; h: alto total."""
    a, b, y = w * h, brazo * h / 2, h * (alto - .5)
    C = [(-a / 2, -h / 2), (a / 2, -h / 2), (a / 2, y - a / 2), (b, y - a / 2), (b, y + a / 2), (a / 2, y + a / 2), (a / 2, h / 2), (-a / 2, h / 2), (-a / 2, y + a / 2), (-b, y + a / 2), (-b, y - a / 2), (-a / 2, y - a / 2)]
    for u0, u1, v0, v1 in ((-a / 2, a / 2, -h / 2, h / 2), (-b, -a / 2, y - a / 2, y + a / 2), (a / 2, b, y - a / 2, y + a / 2)):
        nu, nv = max(1, int((u1 - u0) / .25)), max(1, int((v1 - v0) / .25)); P = [q(u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * j / nv, .045) for j in range(nv + 1) for i in range(nu + 1)]
        o.malla(P, [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)], "vidrio")
    D = densa(C, .3); o.tubo([q(*p, .04) for p in [*D, D[0]]], .05, "ambar", 5)
    if neon:
        o.tubo([q(0, v, .06) for v in np.linspace(-h * .45, h * .45, 14)], .03, "neon", 4); o.tubo([q(u, y, .06) for u in np.linspace(-b * .9, b * .9, 8)], .03, "neon", 4)
    ojo = [(a * .78 * math.cos(t), y + a * .78 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 17)]; pegar(o, q, ojo[:-1], "grafito", .09, 1); pegar(o, q, [(u * .5, y + (v - y) * .5) for u, v in ojo[:-1]], "lente", .11, 1); o.tubo([q(*p, .09) for p in ojo], .035, "ambar", 4)


def boca_ojival(w, z0, z1, x=0., n=6):
    """Contorno de toma en ojiva: ancho w, de z0 a z1, centrado en x."""
    h = z1 - z0; M = ojiva(w / 2, h * .62, n); return [(x - w / 2, z0), (x + w / 2, z0), *[(x + a, z0 + h * .38 + b) for a, b in M], *[(x - a, z0 + h * .38 + b) for a, b in M[-2::-1]]]


def en_punta(F, x0=0., z0=0.):
    """Coordenadas sobre la proa de un fuselaje visto de frente: q(u, v, realce); u hacia la derecha de quien mira."""
    ys = [s[0] for s in F]; ancho = max(F, key=lambda s: s[1])[0]        # de la nariz a la sección más ancha: más atrás no se ve de frente

    def y_de(x, z):                                                   # el y más adelantado cuya sección contiene al punto
        a, b = ancho, ys[0]
        for _ in range(26):
            m = (a + b) / 2; w, lo, hi = (float(np.interp(m, ys[::-1], [s[i] for s in F][::-1])) for i in (1, 2, 3)); c, r = (lo + hi) / 2, max(1e-6, (hi - lo) / 2)
            a, b = (m, b) if (x / max(w, 1e-6)) ** 2 + ((z - c) / r) ** 2 < 1 else (a, m)
        return a

    def q(u, v, g=0.):
        x, z = x0 - u, z0 + v; p = V([x, y_de(x, z), z]); e = .06; n = V([-(y_de(x + e, z) - y_de(x - e, z)) / (2 * e), 1, -(y_de(x, z + e) - y_de(x, z - e)) / (2 * e)])
        return p + unir_(n) * g
    return q


def en_lado(F, y, t):
    """Coordenadas pintables en el costado derecho del fuselaje, centradas en (y, ángulo t): u hacia proa. Para un juego sin espejar."""
    def q(u, v, g=0.):
        w = float(np.interp(y, [s[0] for s in F][::-1], [s[1] for s in F][::-1])); return en_piel(F, y + u, t + math.degrees(v / max(.3, w)), g)
    return q


def en_alas(A, x, y, g=0.):
    """Punto encima de cualquiera de las dos alas (x con signo), con la y del avión."""
    xs = [s[0] for s in A]; return en_ala(A, min(xs[-1], max(xs[0], abs(x))), y, g) * V([1 if x >= 0 else -1, 1, 1]) + V([0. if abs(x) >= xs[0] else x - math.copysign(xs[0], x or 1), 0, 0])


def en_plano(A, x, f, giro=0.):
    """Coordenadas pintables encima del ala derecha, legibles desde arriba con la proa para el norte."""
    p, a, b = marco_ala(A, x, f); y0 = p[1]; c, s = math.cos(math.radians(giro)), math.sin(math.radians(giro)); xs = [k[0] for k in A]

    def q(u, v, g=0.):
        X_, Y_ = x + u * c - v * s, y0 + u * s + v * c; m = 1 if X_ >= 0 else -1; z = en_ala(A, min(xs[-1], max(xs[0], abs(X_))), Y_, .02 + g); return V([X_, Y_, z[2]])
    return q
