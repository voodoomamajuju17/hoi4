"""El Gliptodonte, la unidad única del EFE: un tanque de batalla pesado, bajo y ancho. El casco tapa las orugas y la torre le sigue la curva, así que los dos juntos cierran
un solo caparazón. Lo que lo hace gliptodonte y no tortuga es el oficio, sacado del animal de verdad:

- El blindaje es un mosaico de rosetas de hueso, ninguna igual a otra (`Mosaico`), y se cría: del lado izquierdo de la torre hay placas nuevas, todavía a medio crecer y sin pintar.
- El borde lleva una fila de escudetes en punta (`escudete`): son los faldones.
- La camisa del cañón va en anillos de placas, como la cola, y la porra de la punta es el freno de boca.
- Abajo de la proa, una hoja para cavar el pozo de tirador: los gliptodontes y los armadillos gigantes dejaron la Pampa llena de cuevas.
- En la popa, dos cubas con el cultivo que alimenta al bioacero."""
from efe_tierra import *

MATS = MATS | {"cria": dict(c=(150, 138, 104), c2=(116, 108, 80), cm=.6, cu=.5, cb=.25, r=.55, me=.1, g=.2, s=.6, ba=.4, fi=(190, 160, 104)), "savia": dict(c=(176, 128, 44), r=.2, me=0., g=0., s=.2, ba=0.), "marca": pintura((214, 206, 180)),
               "panza": MATS["arena_o"], "bajo": MATS["arena_o"], "hojalata": dict(c=(70, 72, 70), c2=(32, 32, 31), cm=.6, cu=.5, cb=.3, r=.5, me=.6, g=.3, s=.8, ba=.6, fi=(150, 152, 148))}
LETRAS.update({"L": [(0, 1, 0, 0), (0, 0, 1, 0)]})
ANIMS = FASES
TEXTURAS = (2048, 2048, 1024)
VISTAS = {"tres_cuartos": ((-38, 54, 19), (0, 2.2, 3.4), 92), "arriba": ((-26, 34, 50), (0, 0, 2.6), 76), "costado": ((66, 6, 9), (0, 2.4, 3.6), 88), "atras": ((38, -48, 24), (0, -.6, 3.2), 88), "frente": ((-13, 62, 7), (0, 2, 3.4), 92)}
R = 1.06
RUEDAS = tuple(7.55 - 2.5 * i for i in range(7))
OR = Cadena([(-10.1, 2.2, .95), (10.0, 2.15, .92), (RUEDAS[0], R + .28, R + .09), (RUEDAS[-1], R + .28, R + .09)], n=74, ancho=1.95, ruedas=RUEDAS, R=R, XO=4.4)
TORRE, CANON = (0, -1.0, 5.22), (0, 3.55, 1.4)
ARMA, EARMA, LARGO = (-1.95, -2.1, 3.06), .8, 16.4


# -- el mosaico ------------------------------------------------------------------------------------------------------

class Mosaico:
    """Placas de hueso repartidas sobre una `Piel` (mitad derecha y las del centro). Se siembran puntos, se acomodan solos hasta quedar a la misma distancia y cada uno se lleva
    el terreno que le toca: casi todas salen de seis lados, ninguna igual. `d`: distancia entre centros."""

    def __init__(s, P, d, semilla=7, vueltas=45, bmin=.2, M=16000):
        s.d = d; rng = np.random.default_rng(semilla); G = P.G
        a, b, c, e = G[:-1, :-1], G[1:, :-1], G[1:, 1:], G[:-1, 1:]; n = np.cross(c - a, e - b).reshape(-1, 3); A = np.linalg.norm(n, axis=1) / 2; ok = A > 1e-9
        a, b, c, e = (x.reshape(-1, 3)[ok] for x in (a, b, c, e)); n = n[ok] / (2 * A[ok])[:, None]; A = A[ok]
        k = rng.choice(len(A), M, p=A / A.sum()); u, v = rng.random((2, M, 1)); s.p = (a[k] * (1 - u) + b[k] * u) * (1 - v) + (e[k] * (1 - u) + c[k] * u) * v; s.n = n[k]
        if (s.n * (s.p - V([0, s.p[:, 1].mean(), s.p[:, 2].min()]))).sum() < 0:
            s.n = -s.n
        lomo = G[:, -1]; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(lomo, axis=0), axis=1))]); m = max(2, round(L[-1] / d)); centro = np.stack([np.interp((np.arange(m) + .5) * L[-1] / m, L, lomo[:, i]) for i in range(3)], 1); centro[:, 0] = 0
        N = int(A.sum() / (d * d * .866) - m / 2); S = np.concatenate([centro, s.p[rng.choice(M, N, False)]])
        for _ in range(vueltas):
            j = ((s.p[:, None] - S[None]) ** 2).sum(2).argmin(1)
            for i in range(len(S)):
                q = s.p[j == i]
                if len(q):
                    S[i] = q.mean(0); S[i, 0] *= i >= m
            S[m:] = s.p[((S[m:, None] - s.p[None]) ** 2).sum(2).argmin(1)]
        s.S, s.m = S, m; s.pp, s.nn = np.concatenate([s.p, s.p * [-1, 1, 1]]), np.concatenate([s.n, s.n * [-1, 1, 1]])
        s.N = V([s._norm(x) for x in S]); s.T = np.concatenate([S, S[m:] * [-1, 1, 1]])

    def _cerca(s, x, k=8):
        d = ((s.pp - x) ** 2).sum(1); return np.argpartition(d, k)[:k]

    def _norm(s, x):
        n = s.nn[s._cerca(x, 14)].mean(0); return n / np.linalg.norm(n)

    def _baja(s, x):
        """Punto apoyado en la superficie, con su normal."""
        i = s._cerca(x); n = s.nn[i].mean(0); n = n / np.linalg.norm(n); return x - n * float(((x - s.pp[i]) @ n).mean()), n

    def placa(s, i, junta=.045, cortes=()):
        """Contorno de la placa i sobre la superficie: (puntos, normales, centro, normal). cortes: [(punto, normal)], se queda el lado contrario a la normal."""
        c, n = s.S[i], s.N[i]; ux = unir(np.cross(Y if abs(n[1]) < .9 else X, n)); uy = np.cross(n, ux); Q = [V(q, dtype=float) * s.d * 1.4 for q in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        planos = []
        for t in s.T:
            w = t - c; L = np.linalg.norm(w)
            if 1e-6 < L < 2.4 * s.d:
                q = V([w @ ux, w @ uy]); h = np.linalg.norm(q)
                if h > .3 * L:
                    planos.append((q / h, L / 2 - junta))
        for p, m in cortes:
            q = V([V(m) @ ux, V(m) @ uy]); h = np.linalg.norm(q)
            if h > .2:
                planos.append((q / h, float((V(p) - c) @ V(m)) / h - junta))
        for m, k in planos:
            F = []
            for a, b in zip(Q, Q[1:] + Q[:1]):
                da, db = a @ m - k, b @ m - k
                if da <= 0:
                    F.append(a)
                if da * db < 0:
                    F.append(a + (b - a) * da / (da - db))
            Q = F
            if len(Q) < 3:
                return None
        F = []                                                       # sin aristas mínimas
        for q in Q:
            if not F or np.linalg.norm(q - F[-1]) > .16 * s.d:
                F.append(q)
        if len(F) > 3 and np.linalg.norm(F[0] - F[-1]) < .16 * s.d:
            F.pop()
        B = [s._baja(c + ux * q[0] + uy * q[1]) for q in F]; return V([b[0] for b in B]), V([b[1] for b in B]), *s._baja(c)


def roseta(o, placa, m, h=.17, espejo=False, crece=1.):
    """Una placa: base biselada y la figura del medio en relieve, como los osteodermos del animal."""
    P, N, c, n = placa
    if espejo:
        E = V([-1, 1, 1]); P, N, c, n = (P * E)[::-1], (N * E)[::-1], c * E, n * E
    c = P.mean(0) * .35 + c * .65; r = float(np.linalg.norm(P - c, axis=1).mean()); k = len(P)
    f = lambda e, g: c + (P - c) * e + (n + (N - n) * e) * g
    A = [f(crece, -.08), f(crece, h - .05), f(crece - .055 / r, h), f(.62 * crece, h), f(.54 * crece, h + .055)]
    if crece < 1:
        A = [f(crece, -.08), f(crece * .96, h * .6), f(crece * .6, h)]
    F = [(a * k + i, a * k + (i + 1) % k, (a + 1) * k + (i + 1) % k, (a + 1) * k + i) for a in range(len(A) - 1) for i in range(k)] + [tuple((len(A) - 1) * k + i for i in range(k))]
    o.malla(np.concatenate(A), F, m)


def tono(p, k=0.):
    """Qué verde le toca a cada placa: manchones grandes de camuflaje que agarran varias a la vez."""
    a = math.sin(p[1] * .62 + p[2] * .9 + k) + math.sin(p[0] * .8 - p[1] * .37 + 1.3 * k + 1.) + .5 * math.sin(p[1] * 1.9 + p[0] * 2.3); return "escama_o" if a < -.35 else "arena_c" if a > 1.05 else "escama"


def escudete(o, p, t, abajo, w, h, m, gira=.14):
    """Placa del borde, en punta y con lomo. t: hacia adelante; la de adelante tapa a la de atrás."""
    t, abajo = unir(V(t)), V(abajo, dtype=float); n = unir(np.cross(t, -abajo)); f = lambda u, v, k=0.: V(p) + t * u * w + abajo * v * h + n * (k + gira * (.5 - u))
    Q = [(-.5, .52), (-.3, .82), (-.04, 1), (.2, .86), (.5, .44), (.5, 0), (-.5, 0)]; c = V([0, .4]); e = lambda k: [tuple(c + (V(q) - c) * k) for q in Q]
    o.chapa([f(*q) for q in Q], "canto", e=.08, junta=0, ch=.02); o.malla([f(*q) for q in Q], [tuple(range(7))[::-1]], "arena_o")
    A = [f(*q, .06) for q in e(.95)] + [f(*q, .13) for q in e(.9)] + [f(0, .16, .27), f(-.03, .7, .27)]
    F = [(i, (i + 1) % 7, 7 + (i + 1) % 7, 7 + i) for i in range(7)] + [(7, 8, 15), (8, 9, 15), (9, 10, 15), (10, 11, 15), (11, 12, 14, 15), (12, 13, 14), (13, 7, 15, 14)]
    o.malla(A, F, m)


def borde(P, y0, y1, paso, z=None):
    """Puntos a la misma distancia sobre el canto más ancho de la piel, con su tangente hacia adelante."""
    C = V([max((P(y, b) for b in np.linspace(.15, .7, 70)), key=lambda q: q[0]) for y in np.linspace(y0, y1, 120)]); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); n = round(L[-1] / paso)
    g = lambda s: V([np.interp(s, L, C[:, i]) for i in range(3)]); d = L[-1] / n
    return [(g((i + .5) * d), unir(g(i * d) - g((i + 1) * d)), d) for i in range(n)]


# -- cáscaras --------------------------------------------------------------------------------------------------------

def _casco(w, z0, zr, z1):
    return [(0, z0), (w * .7, z0), (w - .2, z0 + .02), (w, zr), (w - .42, zr + .42 * (z1 - zr)), (w - 1.35, z1 - .16 * (z1 - zr)), (w * .5, z1), (0, z1 + .05)]


SEC = [(12.3, _casco(2.7, 2.95, 3.12, 3.35)), (11.6, _casco(4.5, 2.95, 3.25, 3.75)), (9.6, _casco(5.75, 3.05, 3.42, 4.45)), (6.4, _casco(6.35, 3.1, 3.55, 5.02)), (1.5, _casco(6.55, 3.1, 3.6, 5.2)), (-6, _casco(6.5, 3.1, 3.6, 5.2)), (-10, _casco(6.05, 3.1, 3.6, 5.08)), (-11.7, _casco(5.45, 3.15, 3.6, 4.85)), (-12.2, _casco(5.0, 3.25, 3.65, 4.6))]


def _torre(w, z0, z1):
    z1 = z0 + (z1 - z0) * 1.13; h = z1 - z0; return [(0, z0), (w * .6, z0), (w * .94, z0 + .04 * h), (w, z0 + .17 * h), (w * .93, z0 + .43 * h), (w * .74, z0 + .74 * h), (w * .42, z0 + .95 * h), (w * .14, z1), (0, z1)]


STO = [(5.0, _torre(1.7, .5, 1.75)), (4.4, _torre(2.8, .25, 2.05)), (3.0, _torre(4.0, .1, 2.5)), (1.0, _torre(4.8, .06, 2.92)), (-1.4, _torre(5.0, .06, 3.08)), (-3.8, _torre(4.65, .08, 2.98)), (-5.6, _torre(3.7, .3, 2.65)), (-6.6, _torre(2.6, .6, 2.2)), (-6.9, _torre(2.1, .75, 1.95))]
_cache = {}


def mosaicos():
    """Los dos sembrados tardan unos segundos: se hacen una vez."""
    if not _cache:
        o = Obra(); _cache["casco"] = Mosaico(Piel(o, SEC, (2, 2)), 1.42, 11); _cache["torre"] = Mosaico(Piel(o, STO, (2, 2)), 1.2, 5)
    return _cache["casco"], _cache["torre"]


CONDUCTOR = (6.9, -1.75)                      # (y, x)


def _va_casco(c, n):
    x, y, z = c
    if n[2] < .12 or z < (3.55 if y < 7.5 else 3.38) or (math.hypot(x, y - TORRE[1]) < 4.7 and z > 4.7):
        return False
    return not (y < -7.0 and x < 4.35 + .1 * (y + 7)) and not math.hypot(x - abs(CONDUCTOR[1]), y - CONDUCTOR[0]) < 1.62 and not (y > 9.5 and (x < 1.45 or abs(x - 3.55) < 1.25)) and -11.35 < y < 11.7


LISAS = [(1.75, -1.0, 1.3), (1.95, -2.1, 1.15), (1.2, 1.75, .95), (0, -4.6, 1.2)]       # torre: (|x|, y, radio) sin placas en el techo


def _va_torre(c, n):
    x, y, z = c
    if z < .55 or n[2] < -.05 or (y > 3.2 and x < 1.35 and .5 < z < 2.3) or y < -6.75:
        return False
    if (-5.35 < y < -2.75 and 1.0 < z < 2.35 and x > 2.5) or math.hypot(y - 3.0, z - 1.75) < .75 and x > 1.4 or math.hypot(y + 5.75, x - 2.35) < .8:       # laurel, radar y botes de humo
        return False
    return not (n[2] > .6 and any(math.hypot(x - a, y - b) < r for a, b, r in LISAS))


def mosaico(o, M, va, juego, centro, hueso, cortes, k, curadas=()):
    """Siembra las placas: las de la derecha en `juego` (se copia espejado) y las del medio y las curadas en `centro`."""
    for i in range(len(M.S)):
        c, n = M.S[i], M.N[i]
        if not va(c, n):
            continue
        q = M.placa(i, cortes=cortes)
        if q is None or len(q[0]) < 4 or np.linalg.norm(q[0] - q[2], axis=1).max() > 1.08 * M.d or (q[1] @ q[3]).min() < .3:
            continue
        m = tono(c, k)
        if i < M.m:
            o.en(centro, hueso); roseta(o, q, m)
        elif i in curadas:
            o.en(centro, hueso); roseta(o, q, m); roseta(o, q, "cria", .17 * curadas[i], True, curadas[i])
        else:
            o.en(juego, hueso); roseta(o, q, m)


# -- casco -----------------------------------------------------------------------------------------------------------

def casco(o):
    o.en("casco", "hull"); P = Piel(o, SEC, (2, 2)); P.modelar([(P.b(0, 6.3, 3.1), "panza"), (1.01, "bajo")]); labio(o, P, 9.4, .1)
    for i, (p, t, d) in enumerate(borde(P, 10.9, -11.3, 1.62)):
        n = unir(np.cross(t, Z)); escudete(o, p + V([0, 0, .12]) - n * .03, t, unir(V([0, 0, -1]) + n * .1), d * 1.1, (1.3, 1.62, 1.78, 1.6, 1.74)[0 if i == 0 else 1 + (i * 3) % 4], ("escama", "escama_o", "arena_c", "escama_o", "escama")[i % 5])
    faro(o, (3.55, 11.15, 4.02), .8); o.tubo([(3.0, 11.0, 3.9), (3.0, 11.5, 4.34), (4.1, 11.5, 4.34), (4.1, 10.95, 3.8)], .05, "grafito", 5)
    ancla_remolque(o, (2.6, 11.75, 2.72), 1.)
    # cubierta del motor y popa
    F = P.techo(-9.35, 2.35); F.rejilla(0, 0, 3.0, 2.3, 9); F.manija(1.85, 0, .6, 90)
    # equipo: cable de remolque enrollado, cajón y eslabones de repuesto
    F = P.techo(-7.75, 4.0, .02); F.placa(0, 0, 1.5, .95, "arena", .3, .12); F.cierre(-.4, -.3, .3); F.cierre(.4, -.3, .3); F.manija(0, .1, .5)
    F = Cara(o, (3.7, -12.15, 4.0), X, Z); F.placa(0, 0, 1.5, .7, "arena", .08, .12); F.caja(.35, .02, .5, .2, .1, "roja", .08, .02); F.caja(-.3, .02, .4, .2, .1, "ambar", .08, .02); o.caja((4.4, -11.7, 2.55), (1.9, .06, 1.1), "goma"); ancla_remolque(o, (2.7, -11.4, 2.2), 1.)
    cuba(o)


def cuba(o):
    """Cuba de cultivo atravesada en la popa, mitad derecha."""
    y, z, r = -13.0, 4.35, .86; x0, x1 = .35, 4.0
    o.torno((x0, y, z), [(r * .55, -.16), (r * .86, -.12), (r, .05), (r, x1 - x0 - .05), (r * .86, x1 - x0 + .12), (r * .5, x1 - x0 + .18)], "arena", "x", 22)
    for x in (.75, 2.15, 3.6):
        o.torno((x, y, z), [(r, 0), (r + .07, .02), (r + .07, .18), (r, .2)], "grafito", "x", 22, tapas=False); o.tubo([(x + .1, y + .55, z - .72), (x + .1, -12.0, 3.75)], .1, "grafito", 6)
    F = Cara(o, (1.45, y - r * .99, z + .05), X, Z); F.placa(0, 0, .5, .95, "grafito", .07, .1); F.placa(0, 0, .26, .7, "savia", .03, .05, .07)       # el visor del nivel
    F = Cara(o, (2.9, y - r * .985, z + .1), X, Z); F.placa(0, 0, .95, .6, "arena_c", .05, .08); F.aviso(0, .1, .06, .3, .7)
    o.cil((2.85, y, z + r + .05), .26, .22, "canto", "z", 12, b=.04); o.cil((1.45, y, z + r + .1), .13, .3, "grafito", "z", 10); o.cil((1.45, y, z + r + .28), .22, .06, "grafito", "z", 10)
    o.tubo([(2.85, y, z + r + .1), (2.85, y + .1, z + r + .42), (2.85, y + .75, z + r + .45), (2.95, -11.5, 5.2), (3.05, -11.15, 5.0)], .12, "goma", 8); o.cil((3.05, -11.12, 5.0), .24, .24, "canto", "z", 10, b=.03)


def medio(o):
    o.en("medio", "hull"); P = Piel(o, SEC, (2, 2))
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (2.7, z0), (3.3, z0 + .55), (3.3, 3.3), (-3.3, 3.3), (-3.3, z0 + .55), (-2.7, z0), (0, z0))] for y, z0 in ((11.2, 2.85), (9.7, 1.4), (-10.2, 1.3), (-11.6, 2.2))], "panza")
    F = P.techo(*CONDUCTOR); F.escotilla(0, 0, .84, "arena_c", 3)
    F = P.techo(CONDUCTOR[0], -CONDUCTOR[1]); F.panel(0, 0, 1.9, 1.7, "arena", .3, .1); F = F.sobre(.1); F.rejilla(0, .28, 1.35, .75, 4); F.manija(0, -.45, .5); F.cierre(.6, -.45, 0); F.cierre(-.6, -.45, 0)
    o.cil((0, TORRE[1], TORRE[2] + .02), 4.0, .2, "panza", "z", 40)
    F = P.techo(-9.35, 0); F.panel(0, 0, 1.2, 2.3, "arena", .12); F.manija(0, .7, .5); F.manija(0, -.7, .5); F.tapa(0, 0, .3)
    antena_l(o, (-3.95, -11.2, 4.72), 5.6); T = P.techo(-11.25, -1.9); o.torno((-1.95, -11.3, 4.98), [(.5, 0), (.62, .07), (.5, .14), (.38, .07)], "acero", "z", 16, cerrado=True, tapas=False); o.torno((-1.95, -11.3, 5.1), [(.46, 0), (.57, .07), (.46, .14), (.35, .07)], "acero", "z", 16, cerrado=True, tapas=False)
    for i in range(3):
        o.caja((1.15 + .62 * i, -11.35, 5.03), (.5, 1.0, .16), "oruga", b=.03); o.caja((1.15 + .62 * i, -11.35, 5.14), (.24, .8, .12), "goma", b=.02)
    F = Cara(o, (0, -12.2, 3.75), X, Z); F.panel(0, -.12, 2.0, .62, "arena", .1); o.caja((0, -12.35, 3.35), (1.0, .4, .3), "grafito", b=.05)
    o.tubo([(.4, -13.0, 5.27), (.1, -12.95, 5.35), (-.1, -12.95, 5.35), (-.4, -13.0, 5.27)], .09, "goma", 6)
    laurel_q(o, lambda u, v, k=0.: P.techo_p(10.55 - v, -u, .03 + k), .66)
    hoja(o)


def hoja(o):
    """La hoja de cavar, plegada contra la proa baja, con el filo gastado y el nombre."""
    C = [(12.05, 2.72), (11.75, 2.3), (11.15, 1.72), (10.35, 1.22)]; D = [(y - .16, z + .12) for y, z in C]; W = 3.18
    o.malla([(s * W, y, z) for y, z in C + D for s in (-1, 1)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(3)][::1] + [(8 + 2 * i, 10 + 2 * i, 11 + 2 * i, 9 + 2 * i) for i in range(3)] + [(0, 8, 9, 1), (6, 7, 15, 14)] + [(2 * i, 2 * i + 2, 10 + 2 * i, 8 + 2 * i) for i in range(3)] + [(1 + 2 * i, 9 + 2 * i, 11 + 2 * i, 3 + 2 * i) for i in range(3)], "arena")
    F = Cara.entre(o, (-W, *C[3]), (W, *C[3]), (W, *C[2]), (-W, *C[2])); [F.caja(-2.75 + 5.5 * i / 6, -.32, .52, .62, .13, "acero", 0, .03, afina=(.8, .8)) for i in range(7)]
    F = Cara.entre(o, (W, *C[2]), (-W, *C[2]), (-W, *C[1]), (W, *C[1])); F = Cara(o, F.c, -X, F.uy); rotulo(o, F.q(0, .02, .015), "GLIPTODONTE", .46)
    for s in (1, -1):
        for x in (1.1, 2.9):
            o.caja((s * x, 11.55, 2.78), (.2, .9, .26), "grafito", b=.04)
        o.tubo([(s * 2.0, 11.9, 2.75), (s * 2.0, 11.2, 2.95)], .12, "piston", 8)


# -- torre -----------------------------------------------------------------------------------------------------------

def torre_lados(o):
    """Media torre: se copia espejada."""
    o.en("torre_l", "torre"); P = Piel(o, STO, (2, 2)); P.modelar([(P.b(-1, 4.6, .1), "panza"), (1.01, "bajo")])
    for i, (p, t, d) in enumerate(borde(P, 3.9, -6.35, 1.18)):
        n = unir(np.cross(t, Z)); escudete(o, p + V([0, 0, .3]) - n * .02, t, unir(V([0, 0, -1]) + n * .42), d * 1.1, .92, ("escama_o", "escama")[i % 2], .1)
    # la chapa lisa del laurel
    b0, b1 = P.alto(-4.05, .98), P.alto(-4.05, 2.32); lamina_curva(o, lambda u, v, g: P(-2.85 - 2.4 * v, b0 + (b1 - b0) * (u + 1) / 2, g), "arena", False, 4, 4, .15); laurel_q(o, P.q(-4.05, (b0 + b1) / 2, 1, .165), .66)
    # radar de los interceptores, metido entre las placas
    F = P.cara(3.0, P.alto(3.0, 1.75), .12); F.placa(0, 0, 1.0, .8, "arena", .08, .2); F.placa(0, 0, .74, .54, "antena", .03, .12, .08)
    lanzahumo(o, P.techo_p(-5.75, 2.35, .12) + V([.1, 0, 0]), -64, 4, True, .8)


def torre(o):
    o.en("torre", "torre"); P = Piel(o, STO, (2, 2)); o.cil((0, 0, .02), 3.75, .3, "panza", "z", 36)
    T = P.techo(-1.0, 1.75); T.escotilla(0, 0, .84, "arena", 5)
    # óptica: el panorámico del comandante y la mira del cañón en su nicho
    visor(o, P.techo_p(1.6, 1.2, -.05), 1.08); T = P.techo(2.0, -1.2); T.caja(0, 0, 1.15, 1.15, .5, "arena_o", -.05, .1); T.caja(0, .575, .86, .04, .3, "lente", .08); T.caja(0, .5, 1.25, .5, .07, "arena", .45, .02)
    T = P.techo(-4.6, 0); T.panel(0, 0, 1.75, 1.45, "arena", .2); rotulo(o, T.q(0, 0, .14), "07", .78)
    for s in (1, -1):
        p = P.techo_p(-4.75, s * 2.35, 0); o.mover(mat(rot("z", -s * 60) @ rot("x", 16), p + V([0, 0, .12]))); o.cil((0, 0, 0), .56, .3, "grafito", "z", 14); tubos(o, (0, 0, .34), .16, 1.1, 3, 2, "arena_o", tapa="negro2"); o.volver()
    canasto(o, (0, -7.35, .85), (4.3, 1.15, 1.0)); rollo(o, (0, -7.3, 2.0), 3.5, .27); antena_l(o, P.techo_p(-5.6, -1.3, -.05), 4.8)
    pava(o, (1.75, -8.02, 1.2))


def pava(o, p):
    """La pava del mate, tiznada, colgada del canasto."""
    o.mover(mat(None, p)); o.torno((0, 0, 0), [(.2, -.24), (.27, -.18), (.27, .02), (.16, .16), (.07, .18), (.05, .25)], "hojalata", "z", 12); o.tubo([(.22, 0, -.08), (.36, 0, .02), (.42, 0, .14)], .035, "hojalata", 5); o.tubo([(-.2, 0, .08), (-.16, 0, .4), (0, 0, .47), (.16, 0, .4), (.2, 0, .08)], .022, "negro2", 4); o.volver()


def anillos(o, y0, L, n, r0, r1, k=8):
    """Camisa térmica en anillos de placas encimadas, como la cola del animal."""
    d = L / n
    for i in range(n):
        a, b = (r0 + (r1 - r0) * (i + j) / n for j in (0, 1)); y = y0 + d * i; o.torno((0, y, 0), [(a * .93, 0), (b * .93, d)], "arena_o", "y", 2 * k, tapas=False)
        f = lambda w, v, g: V([(a + (b - a) * v + g) * math.sin(w), y + d * v * 1.12, (a + (b - a) * v + g) * math.cos(w)]); h = math.pi / k
        for j in range(k):
            w = 2 * h * (j + .5 * (i % 2)); Q = [(-.94, .02), (.94, .02), (.96, .62), (.42, .9), (0, 1), (-.42, .9), (-.96, .62)]; g = .05
            A = [f(w + h * u, v, -.05) for u, v in Q] + [f(w + h * u, v, .05 + g * v * .5) for u, v in Q] + [f(w + h * u * .86, .05 + v * .9, .09 + g * v * .5) for u, v in Q] + [f(w, .5, .15)]
            F = [(q * 7 + e, q * 7 + (e + 1) % 7, (q + 1) * 7 + (e + 1) % 7, (q + 1) * 7 + e) for q in (0, 1) for e in range(7)] + [(14 + e, 14 + (e + 1) % 7, 21) for e in range(7)]
            o.malla(A, F, ("escama", "arena_c", "escama_o")[(i * 2 + j) % 3])


def canon_(o):
    """Origen en los muñones, hacia +Y."""
    o.en("canon", "canon"); c = [(0, -.82), (.62, -.82), (1.15, -.5), (1.32, 0), (1.15, .5), (.62, .82), (0, .82)]; e = lambda k, q=1.: [(x * k * q, z * k) for x, z in c]
    Q = Piel(o, [(1.9, e(.62, .8)), (1.5, e(.86, .92)), (.5, e(1.08)), (-.6, e(1.12)), (-1.6, e(1.0))], (1, 2)); k0 = len(o.partes); Q.modelar("arena"); espejar(o, k0)
    o.torno((0, 1.75, 0), [(.5, 0), (.78, .05), (.78, .24), (.5, .3)], "canto", "y", 24, tapas=False)
    o.cil((.82, 1.5, .2), .12, .6, "grafito", "y", 10); o.cil((.82, 1.95, .2), .065, .6, "tubo", "y", 8); o.cil((-.82, 1.5, .24), .15, .4, "grafito", "y", 10); o.cil((-.82, 1.71, .24), .11, .03, "lente", "y", 10)
    anillos(o, 2.0, 7.6, 7, .72, .5); o.torno((0, 9.55, 0), [(.36, 0), (.6, .06), (.6, .3), (.36, .4)], "canto", "y", 20, tapas=False)
    o.torno((0, 9.3, 0), [(.37, 0), (.34, LARGO - 11.3)], "tubo", "y", 18, tapas=False)
    [o.torno((0, 10.6 + .24 * i, 0), [(.364, 0), (.364, .11)], "marca", "y", 18, tapas=False) for i in range(5)]
    # la porra: freno de boca de tres cámaras
    y = LARGO - 2.2; o.torno((0, y, 0), [(.33, 0), (.5, .22), (.5, .42), (.38, .5), (.38, 1.98), (.5, 2.05), (.5, 2.2), (.21, 2.2), (.21, 1.4)], "tubo", "y", 18, tapas=False)
    for i in range(3):
        o.torno((0, y + .52 + .52 * i, 0), [(.36, 0), (.58, .1), (.66 - .03 * i, .2), (.66 - .03 * i, .3), (.36, .34)], "tubo", "y", 18, tapas=False)
    o.torno((0, y + .1, 0), [(.4, 0), (.56, .06), (.56, .24), (.4, .3)], "canto", "y", 18, tapas=False); o.cil((0, LARGO - .75, 0), .205, .04, "hueco", "y", 14); o.caja((0, y + 1.9, .56), (.2, .36, .2), "grafito", b=.03)


def construir():
    o = Obra(); MC, MT = mosaicos(); o.uv_chico = {"panza": .22, "bajo": .55}
    casco(o); medio(o); torre_lados(o); torre(o); canon_(o); OR.modelar(o); estacion(o, "arma", "arma", L=3.4, r=.11, humo=False)
    mosaico(o, MC, _va_casco, "casco", "medio", "hull", [], .4)
    D = V([3.6, .5, 2.0]); cerca = np.argsort(((MT.S[MT.m:] - D) ** 2).sum(1))[:3] + MT.m; mosaico(o, MT, _va_torre, "torre_l", "torre", "torre", [], 2.1, dict(zip(cerca.tolist(), (.62, .9, .8))))
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; espejado(o, "torre_l", TORRE)
    o.copias["torre"] = [(mat(None, TORRE), igual)]; o.copias["canon"] = [(mat(None, V(TORRE) + V(CANON)), igual)]; o.copias["arma"] = [(mat(I3 * EARMA, V(TORRE) + V(ARMA)), igual)]
    return o


ESCAPES = ()
TIROS = (16, 48)
TIROS_A = (25, 28, 31, 34, 55, 58, 61)
DISPAROS = tuple(sorted([(c, "muzzle_canon") for c in TIROS] + [(c, "muzzle_arma") for c in TIROS_A]))


def huesos():
    c, a = V(TORRE) + V(CANON), V(TORRE) + V(ARMA)
    H = {"hull": (None, (0, 0, 3)), "torre": ("hull", TORRE), "canon": ("torre", tuple(c)), "muzzle_canon": ("canon", tuple(c + V([0, LARGO + .1, 0]))), "arma": ("torre", tuple(a)), "muzzle_arma": ("arma", tuple(a + V([0, 3.7, 1.0]) * EARMA))}
    OR.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], 1., tiros=TIROS if a == "attack" else (), empuje=.18)
    s = math.sin; p["canon"] = (rot("x", -.5 * s(w)) if a == "move" else I3, (0, 0, 0)); p["torre"] = (rot("z", 9 * s(w)) if a == "idle" else I3, (0, 0, 0)); p["arma"] = (rot("z", 26 * s(w + .8) - 26 * s(.8)) if a == "idle" else I3, (0, 0, 0))
    if a == "attack":
        p["torre"] = (rot("z", 12 * suave(f, 0, 10) - 24 * suave(f, 28, 40) + 12 * suave(f, 60, 71)), (0, 0, 0)); p["canon"] = (rot("x", 1.6 * (suave(f, 0, 10) - suave(f, 60, 71))), (0, -1.15 * max(golpe(f, c, 1.1, 10) for c in TIROS), 0))
        G = rot("z", -20 * suave(f, 17, 24) + 45 * suave(f, 38, 52) - 25 * suave(f, 62, 71)); p["arma"] = (G, tuple(G @ V([0, rafaga(f, TIROS_A, .08), 0])))
    OR.pose(p, a, t)
    return p
