"""Vehículos de tierra del EFE, el Imperio Verde (2026-12-25, "odio bastante los vehículos viejos del EFE"). Lo que comparten:

- El bioacero no se suelda: se cría en cubas. Cascos y torres salen de una sola pieza, lisos y redondeados como los tanques de fundición (`Piel`).
- Encima van las escamas (`Piel.escama`, `faldon`): blindaje suelto, encimado de adelante hacia atrás, con el canto sin pintar. El canto pelado es bronce, igual que en la
  fortaleza y en los barcos. Ese es el único dorado que hay, junto con el laurel pintado.
- Lo demás es un tanque: rejillas, escotillas, faros, canastos y herramientas del mismo kit que Nueva Seleucia (`zsl_estilo.Cara`), en verdes.

Las claves "arena", "arena_c" y "arena_o" son del kit: acá valen verde oliva, oliva claro y verde oscuro. Escala: 3 unidades por metro, frente +Y."""
from zsl_estilo import *
import zsl_estilo as _z
from comun import suf

_v = lambda c, c2=None, **k: dict(c=c, r=.6, me=.05, g=.34, s=.7, ba=.6, fi=(134, 128, 96)) | (dict(c2=c2, cm=.2, cu=.5, cb=.012) if c2 else {}) | k
MATS = _z.MATS | {
    "arena": _v((88, 104, 73), (54, 68, 51)), "arena_c": _v((110, 121, 88), (72, 88, 65)), "arena_o": _v((56, 68, 54)), "escama": _v((99, 114, 80), (62, 78, 58), g=.42), "escama_o": _v((70, 85, 62), (51, 63, 50), g=.42),
    "canto": dict(c=(142, 106, 56), r=.46, me=.6, g=.35, s=.9, ba=.35, fi=(206, 170, 104)), "laurel": pintura((206, 162, 76)) | dict(r=.5, me=.25), "rotulo": pintura((206, 204, 184)), "rotulo_o": pintura((32, 38, 32)),
    "grafito": _v((44, 48, 46), r=.6, me=.4, fi=(112, 116, 112), g=.4), "negro2": _v((30, 33, 31), r=.72, me=.2, fi=(78, 82, 76), g=.3), "lona": _v((94, 92, 66), (74, 78, 56), r=.95, g=0., cm=1.1, cb=.2),
    "goma": _v((36, 35, 33), r=.92, fi=(66, 63, 58), ba=1.), "oruga": _v((62, 60, 56), r=.6, me=.5, fi=(130, 126, 118), g=.6, ba=1., s=.9), "caja_m": _v((78, 84, 58)), "violeta": _v((34, 78, 56)),
    "vidrio": dict(c=(22, 38, 40), r=.16, me=.35, g=0., s=.25, ba=.1), "lente": dict(c=(30, 88, 82), r=.1, me=.4, g=0., s=.1, ba=0.), "antena": dict(c=(28, 34, 33), r=.45, me=.15, g=.05, s=.2, ba=0., pan=.18, pl=.3),
}
LETRAS.update({"A": LETRAS["Α"], "E": LETRAS["Ε"], "T": LETRAS["Τ"], "C": [(1, 1, 0, 1), (0, 1, 0, 0), (0, 0, 1, 0)], "G": [(1, 1, 0, 1), (0, 1, 0, 0), (0, 0, 1, 0), (1, 0, 1, .5), (1, .5, .55, .5)], "U": [(0, 1, 0, 0), (0, 0, 1, 0), (1, 0, 1, 1)],
               "R": [(0, 0, 0, 1), (0, 1, 1, 1), (1, 1, 1, .5), (1, .5, 0, .5), (.45, .5, 1, 0)], "Y": [(0, 1, .5, .5), (1, 1, .5, .5), (.5, .5, .5, 0)], "É": [(1, 1, 0, 1), (0, 1, 0, 0), (0, 0, 1, 0), (0, .5, .8, .5), (.35, 1.22, .8, 1.42)],
               "F": [(1, 1, 0, 1), (0, 1, 0, 0), (0, .5, .8, .5)], "P": [(0, 0, 0, 1), (0, 1, 1, 1), (1, 1, 1, .45), (1, .45, 0, .45)], "H": [(0, 0, 0, 1), (1, 0, 1, 1), (0, .5, 1, .5)], "D": [(0, 0, 0, 1), (0, 1, .65, 1), (.65, 1, 1, .7), (1, .7, 1, .3), (1, .3, .65, 0), (.65, 0, 0, 0)],
               "N": LETRAS["Ν"], "I": LETRAS["Ι"], "O": LETRAS["Ο"], "Ñ": [*LETRAS["Ν"], (.12, 1.28, .88, 1.28)], "Ú": [(0, 1, 0, 0), (0, 0, 1, 0), (1, 0, 1, 1), (.35, 1.22, .8, 1.42)]})


# -- superficies de una sola pieza -----------------------------------------------------------------------------------

def _chaikin(P, it, puntas=True):
    """Redondea una línea abierta cortándole las esquinas; las puntas quedan donde están."""
    P = V(P, dtype=float)
    for _ in range(it):
        A = .75 * P[:-1] + .25 * P[1:]; B = .25 * P[:-1] + .75 * P[1:]
        P = np.concatenate([P[:1], np.stack([A, B], 1).reshape(-1, *P.shape[1:])[1:-1], P[-1:]])
    return P


class Piel:
    """Mitad derecha de una cáscara lisa. S: [(y, [(x, z), ...])] de adelante hacia atrás; cada sección va del centro de abajo al centro de arriba, todas con la misma
    cantidad de puntos. Se redondea en los dos sentidos: `it` = (vueltas a lo largo, vueltas en la sección). (y, b) ubica un punto: b = 0 abajo, 1 arriba."""

    def __init__(s, o, S, it=(1, 2)):
        G = V([[(x, y, z) for x, z in P] for y, P in S], dtype=float)
        s.o, s.G = o, np.stack([_chaikin(f, it[1]) for f in _chaikin(G, it[0])])
        s.ys = s.G[:, 0, 1]
        L = np.linalg.norm(np.diff(s.G, axis=1), axis=2); s.B = np.concatenate([np.zeros((len(L), 1)), np.cumsum(L, 1)], 1); s.per = s.B[:, -1]; s.B = s.B / s.per[:, None]

    def modelar(s, m, tapas=(True, True)):
        """m: material, o lista [(b hasta donde llega, material), ...] por bandas."""
        G = s.G; k = G.shape[1]; bandas = [(1.01, m)] if isinstance(m, str) else m; j0 = 0; mb = s.B[len(s.B) // 2]
        for b, mm in bandas:
            j1 = k - 1 if b >= 1 else max(j0 + 1, int(np.argmin(abs(mb - b)))); s.o.loft([f[j0:j1 + 1] for f in G], mm, tapas=False); j0 = j1
        for c, f, d in ((tapas[0], s.G[0], 1), (tapas[1], s.G[-1], -1)):
            if c:
                s.o.malla(f, [tuple(range(k))[::-d]], bandas[-1][1])

    def __call__(s, y, b, k=0.):
        def P(y, b):
            i = int(np.clip(np.searchsorted(-s.ys, -y) - 1, 0, len(s.ys) - 2)); t = float(np.clip((s.ys[i] - y) / (s.ys[i] - s.ys[i + 1]), 0, 1)); b = min(1, max(0, b))
            f = lambda n: V([np.interp(b, s.B[n], s.G[n][:, c]) for c in range(3)])
            return f(i) * (1 - t) + f(i + 1) * t
        p = P(y, b)
        if k:
            p = p + s.normal(y, b, P) * k
        return p

    def normal(s, y, b, P=None):
        P = P or (lambda y, b: s(y, b)); y0, y1 = max(s.ys[-1], y - .25), min(s.ys[0], y + .25); b0, b1 = max(0, b - .025), min(1, b + .025)
        n = np.cross(P(y1, b) - P(y0, b), P(y, b1) - P(y, b0)); n = n / max(1e-9, np.linalg.norm(n))
        if b > .985:
            n[0] = 0.; n = n / np.linalg.norm(n)
        return n

    def b(s, y, x, z):
        """El b más cercano al punto (x, z) de la sección y."""
        B = np.linspace(0, 1, 121); return float(B[np.argmin([np.hypot(*(s(y, b)[[0, 2]] - [x, z])) for b in B])])

    def techo_p(s, y, x, g=0.):
        """Punto de la cara de arriba a la distancia x del centro (con signo)."""
        B = np.linspace(.45, 1, 90); b = float(B[np.argmin([abs(s(y, b)[0] - abs(x)) for b in B])]); b = b if abs(x) > .05 else 1.; p = s(y, b, g); p[0] = p[0] if x > 0 else -p[0] if x < 0 else 0.
        return p

    def techo(s, y, x, k=0.):
        """Plano apoyado en el techo: u hacia +X, v hacia adelante."""
        d = .2; return Cara(s.o, s.techo_p(y, x, k), s.techo_p(y, x + d) - s.techo_p(y, x - d), s.techo_p(y + d, x) - s.techo_p(y - d, x))

    def escama_x(s, y0, y1, x0, x1, m="escama", g0=.05, g1=.18, bow=.3, nu=4, nv=2, e=.09):
        """Escama sobre el techo o el frente, medida en x: puede cruzar el centro."""
        lamina_curva(s.o, lambda u, v, g: s.techo_p(y0 + (y1 - y0) * v * (1 - bow * u * u * v), x0 + (x1 - x0) * (u + 1) / 2, g0 + (g1 - g0) * v + g), m, True, nu, nv, e, abs(y1 - y0), abs(x1 - x0))

    def tapa(s, y0, y1, b0, b1, m="arena_c", cierre=True, manija=True, e=.07):
        """Tapa de un cajón al ras de la piel curva, con su traba y su manija."""
        P = lambda d: lambda u, v, g: s(y0 + d + (y1 - y0 - 2 * d) * v, b0 + (d + (b1 - b0) * s.largo(y0) * (u + 1) / 2 * (1 - 2 * d / ((b1 - b0) * s.largo(y0)))) / s.largo(y0), g)
        lamina_curva(s.o, P(-.05), "negro2", False, 3, 1, .025); lamina_curva(s.o, P(0), m, False, 3, 1, e); a = y0 - y1; ym, bm = (y0 + y1) / 2, (b0 + b1) / 2
        if cierre:
            s.cara(ym + a * .33, bm, e - .1).cierre(0, 0, .1)
        if manija:
            s.cara(ym - a * .12, bm, e - .02).manija(0, 0, min(.6, a * .3))

    def alto(s, y, z):
        """El b del costado que está a la altura z."""
        B = np.linspace(.12, .97, 110); return float(B[int(np.argmin([abs(s(y, b)[2] - z) + .02 * b for b in B]))])

    def ventana(s, y0, y1, z0, z1, marco="arena_o", d=.11):
        """Vidrio blindado curvo sobre el costado, entre las alturas z0 y z1."""
        a, b, L = s.alto(y0, z0), s.alto(y0, z1), s.largo(y0); H = (b - a) * L
        f = lambda c: lambda u, v, g: s(y0 - c + (y1 - y0 + 2 * c) * v, a + (c + (H - 2 * c) * (u + 1) / 2) / L, g)
        lamina_curva(s.o, f(0), marco, False, 3, 2, .1); lamina_curva(s.o, f(d), "negro2", False, 3, 2, .115); lamina_curva(s.o, f(d * 1.5), "vidrio", False, 3, 2, .13)

    def ventana_x(s, y0, y1, x0, x1, marco="arena_o", d=.13):
        """Paño de parabrisas sobre la cara de adelante; y0 abajo (adelante), y1 arriba."""
        L = float(np.linalg.norm(s.techo_p(y0, x0) - s.techo_p(y1, x0)))
        f = lambda c: lambda u, v, g: s.techo_p(y0 + (y1 - y0) * (c + (L - 2 * c) * v) / L, x0 + c + (x1 - x0 - 2 * c) * (u + 1) / 2, g)
        lamina_curva(s.o, f(0), marco, False, 3, 3, .1); lamina_curva(s.o, f(d), "negro2", False, 3, 3, .115); lamina_curva(s.o, f(d * 1.4), "vidrio", False, 3, 3, .13)

    def largo(s, y):
        return float(np.interp(-y, -s.ys, s.per))

    def cara(s, y, b, k=0.):
        """Plano apoyado en la piel: u hacia adelante, v hacia arriba."""
        d = .02; return Cara(s.o, s(y, b, k), Y, s(y, min(1, b + d)) - s(y, max(0, b - d)))

    def q(s, y, b, lado=1, g=.02):
        """Para pintar sobre la piel: (u, v) derecho visto de afuera. lado -1: el costado izquierdo."""
        L = s.largo(y)
        def f(u, v, k=0.):
            p = s(y + lado * u, b + v / L, g + k); p[0] *= lado; return p
        return f

    def escama(s, y0, y1, b0, b1, m="escama", g0=.05, g1=.2, bow=.3, canto=True, nu=4, nv=2, e=.09):
        """Escama encimada: y0 adelante, y1 atrás (y1 < y0), entre b0 y b1; el borde de atrás es redondeado y queda más salido."""
        lamina_curva(s.o, lambda u, v, g: s(y0 + (y1 - y0) * v * (1 - bow * u * u * v), b0 + (b1 - b0) * (u + 1) / 2, g0 + (g1 - g0) * v + g), m, canto, nu, nv, e, abs(y1 - y0), (b1 - b0) * s.largo((y0 + y1) / 2))


def lamina_curva(o, P, m, canto=True, nu=4, nv=2, e=.09, L=2., H=1., borde=.075):
    """Chapa curva sobre P(u en -1..1, v en 0..1, altura), con el canto de bronce asomando por atrás y los costados."""
    def capa(du, dv0, dv1, g0, g1, mm):
        U, W = np.linspace(-1 + du, 1 - du, nu + 1), np.linspace(dv0, 1 - dv1, nv + 1)
        A = [P(u, v, g1) for v in W for u in U]; I = lambda i, j: i * (nu + 1) + j
        F = [(I(i, j), I(i + 1, j), I(i + 1, j + 1), I(i, j + 1)) for i in range(nv) for j in range(nu)]
        B = [(i, 0) for i in range(nv + 1)] + [(nv, j) for j in range(1, nu + 1)] + [(i, nu) for i in range(nv - 1, -1, -1)] + [(0, j) for j in range(nu - 1, 0, -1)]
        n = len(A); A += [P(U[j], W[i], g0) for i, j in B]; k = len(B)
        F += [(I(*B[a]), n + a, n + (a + 1) % k, I(*B[(a + 1) % k])) for a in range(k)]
        A = V(A); c = A[list(F[0])]; nn = np.cross(c[1] - c[0], c[2] - c[0]); fuera = P(U[0], W[0], g1 + .5) - P(U[0], W[0], g1)
        o.malla(A, F if nn @ fuera > 0 else [f[::-1] for f in F], mm)
    if canto:
        capa(0, 0, 0, -.12, e * .55, "canto"); capa(2 * borde / H, borde * .3 / L, borde / L, e * .4, e, m)
    else:
        capa(0, 0, 0, -.12, e, m)


def quilla(o, P, L, W, h, m="arena_o", canto=True):
    """Placa con quilla, como las del lomo de un yacaré: rompe el chorro de una carga hueca antes de que toque el casco. P(u, v, alto): u a lo ancho, v adelante, en metros."""
    if canto:
        o.chapa([P(u * (W / 2 + .06), v * (L / 2 + .06), .0) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))], "canto", e=.05, junta=0, ch=.015)
    v = [P(u * W / 2, w * L / 2, .02) for u, w in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [P(0, -L * .42, h), P(0, L * .3, h * .5)]
    o.malla(v, [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5)], m)


def laurel_q(o, q, R, hojas=9, m="laurel"):
    """La corona del imperio pintada sobre cualquier superficie."""
    p = lambda r, t: (r * math.cos(t), r * math.sin(t))
    for s in (1, -1):
        for i in range(hojas):
            t, d = math.radians(-90 + s * (12 + i * 138 / (hojas - 1))), s * math.radians(24)
            for r1 in (1.3, .74):
                poli(o, q, [p(R, t - d * .1), p(R * (1 + r1) / 2 + R * .09, t + d * .42), p(R * r1, t + d), p(R * (1 + r1) / 2 - R * .09, t + d * .67)], m, .002 * (r1 > 1))
        T = [math.radians(-90 + s * g) for g in (4, 60, 118, 150)]
        for a, b in zip(T, T[1:]):
            poli(o, q, [p(R * .97, a), p(R * 1.03, a), p(R * 1.03, b), p(R * .97, b)], m, .004)


def rotulo_c(o, q, txt, h, m="rotulo", g=.16, n=4):
    """`rotulo` para superficies curvas: cada trazo va en `n` pedazos, así el medio no se hunde en la chapa."""
    a, e = h * .62, h * g / 2; L = len(txt) * a * 1.45 - a * .45
    for i, c in enumerate(txt):
        for j, (x1, y1, x2, y2) in enumerate(LETRAS[c]):
            p, r = (V([-L / 2 + i * a * 1.45 + x * a, (y - .5) * h]) for x, y in ((x1, y1), (x2, y2))); d = (r - p) / np.linalg.norm(r - p); w = V([-d[1], d[0]]) * e; p, r = p - d * e, r + d * e
            K = [p + (r - p) * k / n for k in range(n + 1)]; o.malla([q(*(x + s * w), .001 * j) for x in K for s in (-1, 1)], [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(n)], m)


def faldon(o, x, ys, z0, z1, m=("escama", "escama_o"), sale=.17, solape=.5, e=.1, caida=0., corte=.42):
    """Fila de escamas planas colgadas del costado: cada una arranca metida bajo la anterior y termina salida. ys de adelante hacia atrás; `caida`: cuánto se abre abajo."""
    h = z1 - z0
    for i, (a, b) in enumerate(zip(ys, ys[1:])):
        L = a + solape - b; f = lambda u, v, g: V([x + sale * u + caida * (1 - v) + g, a + solape - L * u, z0 + h * v])
        c, d = corte * min(1, h / 2), corte * .45
        P = [(0, 1), (0, c / h * .6), (d / L, 0), (1 - c / L, 0), (1, c / h), (1, 1)]
        for r, g, mm in ((0, 0, "canto"), (.06, e * .5, m[i % len(m)])):
            Q = [(min(1 - r / L, max(r / L, u)), min(1 - r / h * .5, max(r / h, v))) for u, v in P]; o.chapa([f(u, v, g) for u, v in Q][::-1], mm, e=e * .62, junta=0, ch=.02)
        o.malla([f(u, v, 0) for u, v in P], [tuple(range(len(P)))], "arena_o")                      # el revés: se ve desde adelante
        for v in (.86,):
            for u in (.3, .8):
                o.bulon(f(u, v, e * 1.12), X, "grafito", .06, .04)


# -- tren de rodaje de verdad: motriz y tensora levantadas, ruedas en el piso ------------------------------------------

class Cadena:
    """Oruga que rodea ruedas de distinto tamaño. C: círculos [(y, z, radio)] en orden: trasera de arriba, delantera de arriba, primera de piso, última de piso."""

    def __init__(self, C, n=64, ancho=1.75, ruedas=(), R=1., XO=4.):
        self.C, self.n, self.ancho, self.ruedas, self.R, self.XO = [V(c, dtype=float) for c in C], n, ancho, ruedas, R, XO
        k = len(C); N = []
        for a, b in zip(self.C, [*self.C[1:], self.C[0]]):
            D = b[:2] - a[:2]; L = np.linalg.norm(D); D = D / L; c = (a[2] - b[2]) / L; N.append(D * c + V([-D[1], D[0]]) * math.sqrt(1 - c * c))
        self.tramos = []                                     # (tipo, largo, datos)
        for i in range(k):
            a, b, n0, n1 = self.C[i], self.C[(i + 1) % k], N[i], N[(i + 1) % k]
            p, q = a[:2] + n0 * a[2], b[:2] + n0 * b[2]; self.tramos.append(("t", float(np.linalg.norm(q - p)), p, (q - p) / np.linalg.norm(q - p), n0))
            g = math.acos(max(-1, min(1, n0 @ n1))); self.tramos.append(("a", g * b[2], b, n0, g))
        self.total = sum(t[1] for t in self.tramos); self.paso = self.total / n; self.gira = [None] * len(self.tramos); self.usados = set()
        self.lugar = []
        for j in range(n):
            s = (j + .5) * self.paso
            for i, t in enumerate(self.tramos):
                if s <= t[1]:
                    break
                s -= t[1]
            if t[0] == "t":
                p, nn = t[2] + t[3] * s, t[4]
            else:
                g = s / t[2][2]; c, d = math.cos(-g), math.sin(-g); nn = V([t[3][0] * c - t[3][1] * d, t[3][0] * d + t[3][1] * c]); p = t[2][:2] + nn * t[2][2]
            self.usados.add(i); self.lugar.append((i, p, math.degrees(math.atan2(-nn[0], nn[1]))))
        self.usados |= {1, 2 * k - 1}

    def LUG(self):
        return {"D": mat(None, (self.XO, 0, 0)), "I": ESX @ mat(None, (self.XO, 0, 0))}

    def modelar(self, o, cubo="canto", disco="arena_o", agujeros=6):
        a, p = self.ancho, self.paso
        o.en("eslabon", "eslabon"); o.copias["eslabon"] = []
        o.caja((0, 0, 0), (a, p * .9, .15), "oruga")
        for s in (1, -1):
            o.caja((s * a * .24, -p * .1, .12), (a * .4, p * .42, .14), "goma", afina=(.94, .7))
        o.caja((0, 0, -.2), (.16, p * .4, .28), "grafito", afina=(1, 1))
        for n, P in self.LUG().items():
            for i, q, g in self.lugar:
                o.copias["eslabon"].append((P @ mat(rot("x", g), (0, q[0], q[1])), lambda h, i=i, n=n: f"t{i}_{n}"))
        # motriz y tensora
        for jg, i, c in (("motriz", len(self.tramos) - 1, self.C[0]), ("tensora", 1, self.C[1])):
            y, z, R = c; hue = f"t{i}"; o.en(jg, hue); nd = int(round(2 * math.pi * R / self.paso))
            for s in (1, -1):
                o.cil((s * a * .27, y, z), R - .2, a * .16, "grafito", "x", 24, b=.05)
                if jg == "motriz":
                    for k in range(nd):
                        o.caja((0, 0, R - .16), (a * .1, .2, .22), "acero", afina=(1, .5), r=rot("x", 360 / nd * k), t=(s * a * .27, y, z))
            o.cil((0, y, z), R * .5, a * .5, "negro2", "x", 14); x = a * .35
            o.torno((x, y, z), [(R - .3, 0), (R - .34, .08), (R * .52, .02), (R * .44, .16), (R * .3, .2)], disco, "x", 24, tapas=False); o.cil((x + .2, y, z), R * .3, .2, cubo, "x", 12, b=.05)
            for k in range(8):
                w = 2 * math.pi * k / 8; o.bulon((x + .05, y + R * .62 * math.cos(w), z + R * .62 * math.sin(w)), (1, 0, 0), "acero", .07, .05)
            o.copias[jg] = [(P, suf(n)) for n, P in self.LUG().items()]
        # ruedas de apoyo: dobles, de llanta estampada con agujeros
        R = self.R; o.en("rodado", "rueda")
        for s in (1, -1):
            o.torno((s * a * .25, 0, 0), [(R * .8, -a * .1), (R, -a * .1), (R, a * .1), (R * .8, a * .1)], "goma", "x", 20, tapas=False)
        x = a * .35
        o.torno((x, 0, 0), [(R * .82, .02), (R * .7, -.1), (R * .46, -.14), (R * .38, .03)], disco, "x", 20, tapas=False)
        o.torno((x + .03, 0, 0), [(R * .32, 0), (R * .3, .13), (R * .13, .14), (R * .12, .2)], cubo, "x", 10)
        for k in range(agujeros):
            w = 2 * math.pi * k / agujeros; c = V([x - .105, R * .59 * math.cos(w), R * .59 * math.sin(w)]); o.malla([c + V([0, R * .13 * math.cos(z), R * .13 * math.sin(z)]) for z in np.linspace(0, 2 * math.pi, 8)[:-1]], [tuple(range(7))], "hueco")
        o.copias["rodado"] = [(P @ mat(None, (0, y, R + .28)), suf(f"{n}{i}")) for n, P in self.LUG().items() for i, y in enumerate(self.ruedas)]
        # brazos de la suspensión y rodillos de arriba
        o.en("brazos", "carro")
        for y in self.ruedas:
            o.tubo([(-a * .55, y + 1.0, R + .75), (-a * .42, y, R + .28)], .17, "grafito", 6)
        o.copias["brazos"] = [(P, suf(n)) for n, P in self.LUG().items()]

    def huesos(self, H):
        for n, P in self.LUG().items():
            x = P[0, 3]; H[f"carro_{n}"] = (None, (x, 0, 1.2))
            for i in sorted(self.usados):
                t = self.tramos[i]; c = t[2][:2] if t[0] == "a" else t[2] + t[3] * t[1] / 2; H[f"t{i}_{n}"] = (f"carro_{n}", (x, float(c[0]), float(c[1])))
            for i, y in enumerate(self.ruedas):
                H[f"rueda_{n}{i}"] = (f"carro_{n}", (x, y, self.R + .28))

    def pose(self, p, a, t, pasos=2, agujeros=6):
        m = a == "move"; s = (-1 + 2 * t) * pasos / 2 if m else 0.; w = 2 * math.pi * t
        for n in "DI":
            f = 0 if n == "D" else 1.3
            p[f"carro_{n}"] = (I3, (0, 0, .03 * (1 + math.sin(2 * w + f)) if m else 0.))
            for i in self.usados:
                u = self.tramos[i]; d = s * self.paso
                p[f"t{i}_{n}"] = (I3, (0, float(u[3][0]) * d, float(u[3][1]) * d)) if u[0] == "t" else (rot("x", -math.degrees(d / u[2][2])), (0, 0, 0))
            for i in range(len(self.ruedas)):
                p[f"rueda_{n}{i}"] = (rot("x", -(s + pasos / 2) * 360 / agujeros / pasos * 1. if m else 0.), (0, 0, .045 * math.sin(2 * w + i * 1.9 + f) if m else 0.))


# -- cosas del EFE ---------------------------------------------------------------------------------------------------

def espejado(o, juego, P):
    """Copia derecha e izquierda de un juego que vive en P (la torre), para que los dos lados compartan textura."""
    o.copias[juego] = [(mat(None, P), igual), (mat(None, P) @ ESX, igual)]


def camisa(o, y0, L, n, R, m=("arena", "arena_o"), r2=None):
    """Camisa térmica del cañón en `n` tramos con fleje de bronce entre uno y otro. Hacia +Y."""
    d = L / n; r2 = r2 or R
    for i in range(n):
        a, b = (R + (r2 - R) * k / n for k in (i, i + 1)); o.torno((0, y0 + d * i, 0), [(a * .8, 0), (a, .05), (b, d - .12), (b * .8, d - .07)], m[i % len(m)], "y", 18, tapas=False)
        o.torno((0, y0 + d * i + d - .1, 0), [(b * .8, 0), (b * 1.09, .01), (b * 1.09, .09), (b * .8, .1)], "canto" if i == n - 1 else "grafito", "y", 18, tapas=False)


def labio(o, P, y0, r=.09, m="arena_o", n=5):
    """Cordón del borde de la proa, mitad derecha: sigue la parte más ancha de la piel desde el centro hasta la sección y0."""
    yf = P.ys[0]; ancho = lambda y: max((P(y, b) for b in np.linspace(.2, .8, 60)), key=lambda q: q[0]); a = ancho(yf)
    o.tubo([V([a[0] * k, yf + .02, a[2]]) for k in (0, .5, .92)] + [ancho(yf + (y0 - yf) * (i / n) ** 1.3) for i in range(1, n + 1)], r, m, 8)


def red(o, c, d, g=0, m="lona"):
    """Red de camuflaje doblada y atada."""
    o.mover(mat(rot("z", g), c)); x, y, z = d; n = 5
    for i in range(n):
        o.caja(((i - (n - 1) / 2) * x / n, (.04 if i % 2 else -.03) * y, z / 2), (x / n * .98, y * (.92 + .08 * (i % 2)), z * (.88 + .12 * ((i * 2) % 3) / 2)), m, b=z * .28)
    for k in (-.3, .3):
        o.caja((k * x, 0, z * .5), (.1, y * 1.06, z * 1.04), "grafito", b=.05)
    o.volver()
