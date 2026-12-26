"""Vehículos del Amazonas (2026-12-26). Manda un coronel desde una cañonera y el ejército es lo que había en los aserraderos y en los puertos:

- Maquinaria forestal repintada: abajo del verde aparece el amarillo de fábrica (`amarillo`), sobre todo en rodados, brazos y tapas.
- Troncos de madera dura (`troncos`): el ipê se hunde en el agua de lo pesado que es. Colgados del costado frenan esquirlas y hacen estallar un cohete antes de la chapa.
- Planchas de caucho (`borracha`): cuelgan sueltas y tapan las orugas.
- Tomas de aire altas (`esnorquel`): todo lo que anda por acá tarde o temprano cruza un río.
- Defensa de ramas (`tumbarramas`): los caños que llevan las máquinas de talar, del capot al techo.

Barro rojo, nombres en portugués (`nombre`) y el hacha de la bandera (`hacha_p`). Sin adornos y sin nadie a la vista. Frente +Y, 3 unidades por metro."""
from zwm_tierra import *
import zwm_tierra as _n

BARRO = (118, 70, 45)
_k = lambda c, c2=None, **k: dict(c=c, r=.82, me=.04, g=.7, s=1., ba=.9, bc=BARRO, ox=.16, fi=(128, 128, 98)) | (dict(c2=c2, cm=.35, cu=.5, cb=.2) if c2 else {}) | k
CAMO = dict(cm=.3, cu=.58, cb=.03)
MATS = _n.MATS | {
    "arena": _k((86, 94, 68), (88, 70, 52), **CAMO), "arena_c": _k((100, 107, 80), (90, 97, 71)), "arena_o": _k((62, 66, 52), (53, 57, 45)), "rosa2": _k((78, 85, 62), (69, 76, 55)), "escama": _k((92, 68, 48), (80, 59, 42)),
    "amarillo": _k((146, 112, 56), (128, 97, 48), r=.76, ox=.72, g=1., s=1.15, fi=(140, 112, 74)), "vivo": _k((132, 138, 138), (116, 124, 124), r=.36, me=.7, g=.35, ox=0., ba=.6, fi=(186, 190, 188)), "violeta": _k((58, 76, 62), (50, 66, 54)),
    "negro2": _k((36, 37, 33), g=.4, ox=.08), "grafito": _k((60, 60, 55), r=.55, me=.42, g=.5, fi=(136, 130, 116)), "acero": _k((108, 106, 98), r=.42, me=.6, g=.5, ox=.25, fi=(166, 160, 146)), "tubo": _k((58, 59, 57), r=.42, me=.55, g=.6, ox=.08, fi=(128, 126, 116)),
    "cano": _k((92, 72, 54), (76, 58, 44), r=.62, me=.35, g=.7, ox=.4), "cano_a": _k((138, 106, 56), (122, 93, 48), r=.72, me=.15, ox=.65), "cano_v": _k((66, 80, 56), (58, 70, 49), ox=.3),
    "goma": _k((40, 37, 34), r=.93, ox=0., fi=(84, 68, 56), ba=1.), "oruga": _k((74, 64, 55), r=.6, me=.45, g=.7, ox=.3, ba=1., fi=(144, 130, 114)), "faldon": _k((46, 41, 36), (56, 49, 42), r=.9, me=0., ox=0., g=.4, ba=1., fi=(88, 76, 64)),
    "canto": _k((86, 90, 70), r=.5, me=.35, fi=(140, 140, 116)), "bronce": _k((80, 82, 64), r=.5, me=.4),
    "ipe": _k((104, 72, 50), (80, 55, 39), r=.94, me=0., ox=0., g=.5, s=1.1, cm=1.1, cu=.5, cb=.25, fi=(136, 102, 74)), "ipe2": _k((84, 64, 48), (66, 51, 39), r=.94, me=0., ox=0., g=.5, s=1.1, cm=1.1, cu=.5, cb=.25, fi=(120, 96, 74)), "corte": _k((170, 130, 88), (148, 108, 72), r=.9, me=0., ox=0., g=.3, cm=1.6, ba=.6),
    "vidrio": dict(c=(20, 27, 26), r=.14, me=.35, g=0., s=.3, ba=.1), "lente": dict(c=(96, 62, 34), r=.1, me=.3, g=0., s=.1, ba=0.),
    "cal_p": pintura((196, 186, 152)), "rotulo": pintura((196, 186, 152)), "negro_p": pintura((38, 40, 34)), "crema_p": pintura((214, 196, 146)), "oro_b": pintura((196, 142, 64)), "verde_b": pintura((34, 62, 48)),
    "lona": _k((84, 88, 62), (72, 76, 53), g=0., r=.96, ox=0.), "saco": tela((126, 112, 84), (110, 97, 72)), "bulto": tela((70, 84, 64), (59, 72, 54)), "bulto2": tela((112, 76, 52), (96, 65, 45)), "bidon": _k((70, 78, 56), (60, 67, 48), me=.3, r=.55),
    "tela_v": tela((38, 68, 52)), "tela_l": tela((150, 74, 48)), "cana": _k((94, 92, 80), r=.5, me=.4),
}
ANIMS = FASES


# -- pintura ---------------------------------------------------------------------------------------------------------

_O = [(0, .2, 0, .8), (0, .8, .2, 1), (.2, 1, .8, 1), (.8, 1, 1, .8), (1, .8, 1, .2), (1, .2, .8, 0), (.8, 0, .2, 0), (.2, 0, 0, .2)]
_P = [(0, 0, 0, 1), (0, 1, .8, 1), (.8, 1, 1, .8), (1, .8, 1, .65), (1, .65, .8, .47), (.8, .47, 0, .47)]
_L = {"A": [(0, 0, 0, .75), (0, .75, .25, 1), (.25, 1, .75, 1), (.75, 1, 1, .75), (1, .75, 1, 0), (0, .42, 1, .42)], "B": _P + [(.8, .47, 1, .3), (1, .3, 1, .15), (1, .15, .8, 0), (.8, 0, 0, 0)], "C": [(1, .85, .8, 1), (.8, 1, .2, 1), (.2, 1, 0, .8), (0, .8, 0, .2), (0, .2, .2, 0), (.2, 0, .8, 0), (.8, 0, 1, .15)],
      "D": [(0, 0, 0, 1), (0, 1, .75, 1), (.75, 1, 1, .75), (1, .75, 1, .25), (1, .25, .75, 0), (.75, 0, 0, 0)], "E": [(1, 1, 0, 1), (0, 1, 0, 0), (0, 0, 1, 0), (0, .5, .8, .5)], "G": [(1, .85, .8, 1), (.8, 1, .2, 1), (.2, 1, 0, .8), (0, .8, 0, .2), (0, .2, .2, 0), (.2, 0, .8, 0), (.8, 0, 1, .2), (1, .2, 1, .45), (1, .45, .55, .45)],
      "I": [(.5, 0, .5, 1)], "J": [(1, 1, 1, .2), (1, .2, .8, 0), (.8, 0, .2, 0), (.2, 0, 0, .2)], "M": [(0, 0, 0, 1), (0, 1, .5, .45), (.5, .45, 1, 1), (1, 1, 1, 0)], "N": [(0, 0, 0, 1), (0, 1, 1, 0), (1, 0, 1, 1)], "O": _O, "P": _P, "Q": _O + [(.6, .35, 1.0, .0)], "R": _P + [(.5, .47, 1, 0)],
      "S": [(1, .85, .8, 1), (.8, 1, .2, 1), (.2, 1, 0, .8), (0, .8, .2, .53), (.2, .53, .8, .47), (.8, .47, 1, .2), (1, .2, .8, 0), (.8, 0, .2, 0), (.2, 0, 0, .15)], "T": [(0, 1, 1, 1), (.5, 1, .5, 0)], "U": [(0, 1, 0, .2), (0, .2, .2, 0), (.2, 0, .8, 0), (.8, 0, 1, .2), (1, .2, 1, 1)], "X": [(0, 0, 1, 1), (0, 1, 1, 0)]}
_L |= {"É": _L["E"] + [(.4, 1.18, .7, 1.36)], "Ú": _L["U"] + [(.4, 1.18, .7, 1.36)]} | {c: LETRAS[c] for c in "0123456789- "}


def nombre(o, q, t, h, m="cal_p", g=.17):
    """Un nombre a plantilla, centrado en q. Nunca en un juego espejado."""
    a, e = h * .6, h * g / 2; an = [a * (.3 if c == "I" else 1) for c in t]; L = sum(an) + a * .45 * (len(t) - 1); x = -L / 2; n = 0
    for c, w in zip(t, an):
        for x1, y1, x2, y2 in _L[c]:
            p, r = V([x + (.5 * w if c == "I" else x1 * a), (y1 - .5) * h]), V([x + (.5 * w if c == "I" else x2 * a), (y2 - .5) * h]); d = (r - p) / np.linalg.norm(r - p); u = V([-d[1], d[0]]) * e; p, r = p - d * e * .9, r + d * e * .9; n += 1
            poli(o, q, [tuple(p - u), tuple(r - u), tuple(r + u), tuple(p + u)], m, .0008 * n)
        x += w + a * .45


HACHA = [((.07, .84), (.18, .58), (.52, .10), (.03, .42)), ((-.20, .28), (.21, -.20), (.10, -.30), (-.46, -.64), (-.36, -.06)), ((.10, -.12), (.46, -.62), (.40, -.66), (.02, -.24))]


def hacha_p(o, q, R, m="crema_p", k=0.):
    """El hacha partida de la bandera."""
    [poli(o, q, [(x * R, y * R) for x, y in P], m, k + .002 * i) for i, P in enumerate(HACHA)]


def _tira(P, a, b):
    """Recorta el polígono convexo P a la franja a <= x <= b."""
    for s, l in ((1, a), (-1, -b)):
        R = []
        for p, q in zip(P, [*P[1:], P[0]]):
            dp, dq = s * p[0] - l, s * q[0] - l
            if dp >= 0:
                R.append(p)
            if dp * dq < 0:
                t = dp / (dp - dq); R.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
        P = R
        if len(P) < 3:
            return []
    return P


def bandera_b(o, q, w, h, n=14):
    """Lo que va pintado sobre el paño ladrillo: los campos verdes, la franja del río y el hacha. En tiras, para que siga la onda."""
    V1 = [(0, 0), (.33, 0), (.33, .15), (.37, .55), (0, 1)]; V2 = [(.33, 0), (.78, 0), (.68, .15), (.33, .15)]; R = [(0, 0), (.02, 0), (1, .84), (1, .97), (0, .13)]
    for P, m, k in ((V1, "verde_b", .012), (V2, "verde_b", .012), (R, "oro_b", .022)):
        for a, b in zip(np.linspace(0, 1, n + 1), np.linspace(0, 1, n + 1)[1:]):
            T = _tira(P, a, b)
            if T:
                poli(o, q, [((x - .5) * w, (y - .5) * h) for x, y in T], m, k)
    hacha_p(o, lambda x, y, k=0.: q(x - .03 * w, y + .06 * h, k), h * .46, k=.034)


def pabellon(o, p, h, L=3., a=1.9):
    """Asta y bandera (hueso "bandera"). p: pie; devuelve la punta, que es el origen del paño."""
    f = (p[0], p[1], p[2] + h); j, hz = o.juego, o.hueso; o.tubo([p, (p[0], p[1], f[2] + .25)], .055, "cana", 6); panio(o, "bandera", "bandera", L, a, [(0, 1, 0, 1, "tela_l")], lambda E: bandera_b(o, E, L, a)); o.copias["bandera"] = [(mat(None, f), igual)]; o.en(j, hz); return f


# -- fierro y madera -------------------------------------------------------------------------------------------------

def leno(o, a, b, r, m="ipe", n=10):
    """Un tronco de a hasta b, con las puntas cortadas a la vista y algo torcido."""
    a, b = V(a, dtype=float), V(b, dtype=float); L = np.linalg.norm(b - a); o.mover(mat(base_z(unir(b - a)), a)); o.torno((0, 0, 0), [(r * .96, 0), (r * 1.03, L * .3), (r * .97, L * .7), (r * .92, L)], m, "z", n, tapas=False); o.torno((0, 0, -.015), [(r * .95, 0), (r * .95, .02)], "corte", "z", n); o.torno((0, 0, L - .005), [(r * .91, 0), (r * .91, .02)], "corte", "z", n); o.volver()


def troncos(F, u, v, w, h, n, k=.1, zunchos=None, semilla=1):
    """Hilera de troncos acostados y zunchados contra la chapa. k: separación."""
    rd = random.Random(semilla); d = h / n; t = zunchos or max(2, int(round(w / 3.4)))
    for j in range(n):
        y = v - h / 2 + d * (j + .5); r = d * rd.uniform(.45, .51); a, b = rd.uniform(0, .35), rd.uniform(0, .35); leno(F.o, F(u - w / 2 + a, y, k + d * .5), F(u + w / 2 - b, y, k + d * .5), r, ("ipe", "ipe2")[rd.random() < .4])
    for i in range(t):
        x = u + w * ((i + .5) / t - .5); F.caja(x, v, .3, h + .1, .08, "amarillo", k + d * .98, .02); [F.caja(x, v + s * (h / 2 + .06), .3, .1, k + d * 1.0, "amarillo", 0., .02) for s in (1, -1)]; F.cil(x, v + h * .28, .1, .1, "acero", k + d + .06, 6)


def borracha(F, u, v, w, h, n, k=0., semilla=2, e=.13):
    """Planchas de caucho colgadas de un riel, encimadas y con el borde de abajo desparejo."""
    rd = random.Random(semilla); a = w / n; F.caja(u, v + h / 2 - .1, w, .2, .16, "amarillo", k, .02)
    for i in range(n):
        x = u - w / 2 + a * (i + .5); b = rd.uniform(0, .22); H = h - .12 - b; F.caja(x, v + h / 2 - .08 - H / 2, a * 1.03, H, e, "faldon", k + (.05 if i % 2 else 0), .03); [F.bul([(x + s * a * .3, v + h / 2 - .1)], k + .17, .06) for s in (1, -1)]


def esnorquel(o, p, h, r=.26, m="arena_o", tapa="grafito"):
    """Toma de aire o escape alto, con sombrerete."""
    p = V(p, dtype=float); o.cil(tuple(p + Z * h * .5), r, h, m, "z", 12, tapas=False); [o.cil(tuple(p + Z * h * t), r * 1.18, .12, "grafito", "z", 12) for t in (.12, .55)]; o.torno(tuple(p + Z * h), [(r * .8, -.05), (r * .8, .1), (r * 1.32, .1), (r * 1.32, .3), (r * 1.1, .38)], tapa, "z", 12); [o.cil(tuple(p + Z * (h - .3 - .16 * i)), r * 1.12, .07, "canto", "z", 12) for i in range(3)]


def cuchilla(o, y, W, z0, z1, atras=2.4, m="amarillo"):
    """La cuña de abrir picada: dos vertederas en V con borde dentado, gastadas hasta el acero."""
    for s in (1, -1):
        c, f = V([0, y, 0]), V([s * W, y - atras, 0]); a, b = (f, c) if s > 0 else (c, f); Q = [a + Z * z0, b + Z * z0, b + Z * z1, a + Z * z1]; F = Cara.entre(o, *Q, 0); F.placa(0, 0, F.w, F.h, m, .14, .0); F.placa(0, -F.h / 2 + .22, F.w, .46, "acero", .22, 0.); F.caja(0, F.h / 2 - .06, F.w, .2, .3, m, 0, .04)
        o.chapa([Q[1], Q[0], Q[3], Q[2]], "arena_o", e=.08, ch=0, junta=0); n = max(3, int(F.w / .62))
        for i in range(n):
            x = F.w * ((i + .5) / n - .5); F.caja(x, -F.h / 2 - .1, F.w / n * .62, .36, .16, "acero", .06, .02)
        for t in (.32, .74):
            p = c + (f - c) * t; o.tubo([tuple(p + Z * (z0 + .5) - Y * .1), (p[0] * .85, y - atras - 1.4, z0 + .9)], .2, "arena_o", 8)


def tumbarramas(o, P, r=.1, m="cano_a"):
    """El caño que levanta las ramas, de cada lado (sigue los puntos de la derecha)."""
    for s in (1, -1):
        o.tubo([(s * x, y, z) for x, y, z in P], r, m, 8)


def malacate(o, c, w=1.4, r=.34):
    c = V(c, dtype=float); o.cil(tuple(c), r, w, "acero", "x", 14); [o.cil(tuple(c + X * s * w / 2), r * 1.5, .14, "amarillo", "x", 14) for s in (1, -1)]; [o.torno(tuple(c), [(r * 1.08, w * (i / 9 - .5) * .86 - .05), (r * 1.18, w * (i / 9 - .5) * .86), (r * 1.08, w * (i / 9 - .5) * .86 + .05)], "grafito", "x", 10, tapas=False) for i in range(1, 9)]


def costado(o, y0, y1, p0, p1, n, mats=("arena", "rosa2", "arena"), rejas=(), ventanas=(), e=.14):
    """Chapas del costado derecho entre las alturas p0=(x, z) y p1=(x, z)."""
    up = V([p1[0] - p0[0], 0, p1[1] - p0[1]]); h = np.linalg.norm(up); w = (y0 - y1) / n
    for i in range(n):
        F = Cara(o, V([p0[0], y0 - w * (i + .5), p0[1]]) + up * .5, Y, up); F.panel(0, 0, w - .1, h - .2, mats[i % len(mats)], .14, e)
        if i in rejas:
            F.rejilla(0, 0, w - .8, h * .5, 5, "arena_o")
        if i in ventanas:
            F.ventana(0, h * .16, min(1.2, w * .5), .5, .12, "arena_o"); F.cil(0, -h * .2, .28, .12, "arena_o", e + .02, 12); F.cil(0, -h * .2, .15, .04, "hueco", e + .14, 10)


def cuadruple(o, L=4.2):
    """Afuste antiaéreo: cuatro ametralladoras pesadas y escudo. Bocas en (±.42, L, 1.0/1.5)."""
    o.cil((0, 0, .1), .95, .2, "grafito", "z", 20, b=.04); o.caja((0, -.2, .75), (1.0, 1.5, 1.2), "arena_o", b=.08); o.caja((0, .1, 1.25), (1.3, 1.5, .9), "grafito", b=.06)
    for s in (1, -1):
        o.caja((s * 1.0, -.15, 1.25), (.6, 1.3, 1.0), "amarillo" if s > 0 else "rosa2", b=.06); P = [V(p) for p in ((s * .75, 1.05, .35), (s * 1.75, .55, .4), (s * 1.6, .45, 2.1), (s * .75, .85, 2.3))][::-s]; o.chapa(P, "arena", e=.1, ch=.03, junta=0); o.chapa(P[::-1], "arena_o", e=.04, ch=0, junta=0)
        for z in (1.0, 1.5):
            o.cil((s * .42, L * .36, z), .13, L * .4, "grafito", "y", 9); o.cil((s * .42, L * .74, z), .065, L * .44, "tubo", "y", 8); o.torno((s * .42, L * .92, z), [(.07, 0), (.13, .1), (.13, .3), (.06, .34)], "grafito", "y", 8, tapas=False)
    o.caja((0, .9, 2.05), (1.4, .1, .5), "arena", b=.03); visor(o, (0, -.3, 1.7), .6, "arena_o", False)


def rodado(o, R, W, hueso="eje", tacos=12):
    """Rueda forestal: taco alto y llanta amarilla."""
    ruedota(o, "rueda", hueso, R, W, llanta="amarillo", cubo="grafito", tacos=tacos, lados=22)
