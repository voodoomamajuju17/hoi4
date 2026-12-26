"""Vehículos de los Señores de la Guerra del Indostán (2026-12-26; pasados a sobrio el 27, "demasiado caricatura"). Cada señor arma lo suyo en los talleres de Jaipur. Son máquinas de guerra:

- Rosa del desierto gastado con herrajes gris azulado, la misma pintura que la flota y los aviones.
- La celosía (`jali`): la pantalla calada de los palacios, acá de fleje de acero y parada a un palmo del blindaje. Frena un cohete igual que una reja y deja pasar el aire.
- Ladrillos de blindaje reactivo (`ladrillos`), arcos solo en las troneras (`arco_p`), y el nombre en hindi (`hindi`).
- Ni flores, ni borlas, ni guardas, ni colmillos: lo indio no va en adornos.

Nadie a la vista. "arena" y compañía son del kit de `zsl_estilo`: acá valen rosa, cal y gris azulado. Frente +Y, 3 unidades por metro."""
import json
import random
from pathlib import Path

from naval import Bloque, sim
from kgo_tierra import *
from rep_tierra import Trenes
from nre_tierra import banda, freno, partir
import kgo_tierra as _g

BARRO = (112, 84, 62)
_k = lambda c, c2=None, **k: dict(c=c, r=.72, me=.05, g=.75, s=1., ba=.7, bc=BARRO, ox=.14, fi=(120, 108, 96)) | (dict(c2=c2, cm=.35, cu=.5, cb=.2) if c2 else {}) | k
MATS = _g.MATS | {
    "arena": _k((138, 113, 99), (122, 100, 88)), "arena_c": _k((148, 138, 120), (132, 123, 107)), "arena_o": _k((64, 68, 75), (55, 59, 66)), "escama": _k((98, 62, 53), (85, 54, 47)), "violeta": _k((74, 84, 82), (64, 73, 72)), "rosa2": _k((118, 98, 86), (104, 87, 77)),
    "negro2": _k((38, 37, 38), r=.8, g=.4, ox=.08), "grafito": _k((62, 62, 64), r=.5, me=.45, g=.5, fi=(140, 136, 130)), "acero": _k((108, 106, 102), r=.45, me=.6, g=.6, ox=.2, fi=(168, 164, 156)), "tubo": _k((62, 63, 67), r=.42, me=.55, g=.6, ox=.08, fi=(130, 128, 122)),
    "goma": _k((40, 38, 37), r=.92, ox=0., fi=(72, 66, 60), ba=1.), "oruga": _k((72, 66, 60), r=.6, me=.5, g=.7, ox=.3, ba=1., fi=(142, 134, 122)), "celosia": _k((92, 94, 96), (76, 78, 81), r=.6, me=.3, g=.8, ox=.25, fi=(150, 146, 138)),
    "bronce": dict(c=(86, 80, 70), c2=(70, 66, 59), cm=1.3, cu=.45, cb=.3, r=.5, me=.5, g=.7, s=1., ba=.4, bc=BARRO, fi=(146, 136, 116)), "canto": dict(c=(96, 90, 80), r=.5, me=.5, g=.6, s=1., ba=.3, bc=BARRO, fi=(150, 142, 126)), "oro": dict(c=(92, 80, 58), c2=(76, 66, 49), cm=1.4, cu=.4, cb=.3, r=.48, me=.5, g=.6, s=1., ba=.3, bc=BARRO, fi=(150, 132, 98)),
    "cal_p": pintura((180, 170, 148)), "rubia_p": pintura((104, 52, 46)), "petroleo_p": pintura((52, 74, 72)), "azafran_p": pintura((158, 106, 60)), "indigo_p": pintura((46, 48, 62)), "rosa_p": pintura((138, 102, 86)), "negro_p": pintura((34, 32, 36)), "rotulo": pintura((180, 170, 148)), "rotulo_o": pintura((44, 42, 50)),
    "tela_a": tela((96, 90, 74), (84, 78, 64)), "tela_r": tela((92, 54, 48), (80, 47, 42)), "tela_t": tela((136, 100, 86), (122, 90, 77)), "lona": _k((92, 86, 72), (78, 73, 61), g=0., r=.96, me=0., ox=0.),
    "ladrillo": _k((116, 84, 70)), "azufre": _k((134, 116, 84), (118, 102, 74), fi=(112, 100, 84)), "vidrio": dict(c=(20, 24, 28), r=.14, me=.35, g=0., s=.3, ba=.1), "lente": dict(c=(96, 58, 40), r=.1, me=.3, g=0., s=.1, ba=0.),
    "peligro_a": pintura((160, 126, 60)), "saco": tela((140, 128, 104), (122, 111, 90)), "bulto": tela((70, 82, 78), (60, 70, 67)), "bulto2": tela((112, 82, 62), (97, 71, 54)), "bidon": _k((98, 88, 66), (85, 76, 57), me=.3, r=.55), "cana": dict(c=(84, 82, 78), r=.5, me=.4, g=.5, s=1., ba=.3, bc=BARRO, fi=(140, 136, 128)),
}
ANIMS = FASES
_H = json.loads((Path(__file__).parent / "zwi_letras.json").read_text())   # palabras en devanagari sacadas de Noto Sans (licencia OFL), ya en triángulos de alto 1


# -- pintura --------------------------------------------------------------------------------------------------

def hindi(o, q, t, h, m="cal_p", sombra=None, k=0.):
    """Una palabra de `zwi_letras.json` (o un número, cifra por cifra), de alto h y centrada en q. sombra: material del reborde corrido, como se pinta con plantilla."""
    if t in _H:
        L = [(_H[t], 0.)]
    else:
        W = [max(p[0] for p in _H[c]["p"]) - min(p[0] for p in _H[c]["p"]) + .18 for c in t]; x = -sum(W) / 2; L = []
        for c, w in zip(t, W):
            L.append((_H[c], x + w / 2)); x += w
    for mm, d, kk in ([(sombra, h * .06, k)] if sombra else []) + [(m, 0., k + .006)]:
        for D, x in L:
            o.malla([q((p[0] + x) * h + d, p[1] * h - d, kk) for p in D["p"]], [tuple(f) for f in D["t"]], mm)


def filete(F, u, v, w, h, k=0., g=.07, m="cal_p"):
    """El recuadro de cal de las fachadas."""
    for s in (1, -1):
        F.franja(u, v + s * (h / 2 - g / 2), w, g, m, k); F.franja(u + s * (w / 2 - g / 2), v, g, h - 2 * g, m, k)


def cuspide(w, h, n=5, corona=.3):
    """Contorno del arco de lóbulos de los palacios mogoles: base abajo, desde (-w/2, 0)."""
    a = w / 2; z = h * (1 - corona) - a * .35; P = [(-a, 0), (a, 0), (a, z)]; T = np.linspace(0, 1, n * 3 + 1)
    for i in range(n):                                                  # media hoja derecha, lóbulo a lóbulo, hasta la punta
        t0, t1 = i / n, (i + 1) / n; f = lambda t: V([a * math.cos(t * math.pi / 2) ** .8, z + (h - z) * math.sin(t * math.pi / 2) ** 1.15]); A, B = f(t0), f(t1); d = B - A; nn = V([d[1], -d[0]]); nn = nn if nn @ V([1, .4]) < 0 else -nn
        P += [tuple(A + d * s + nn * -.22 * math.sin(math.pi * s)) for s in (.33, .67)] + [tuple(B)]
    return P + [(-x, y) for x, y in P[3:-1][::-1]] + [(-a, z)]


def arco_p(F, u, v, w, h, m, k=0., borde="cal_p", g=.09):
    """Arco de lóbulos pintado, con su filete."""
    q = F.q(u, v, k + .012); C = cuspide(w, h); c = V([0, h * .4]); f = lambda P, e: [tuple(c + (V(p) - c) * e) for p in P]; i = 1 - 2 * g / w
    for P, mm, z in ((C, borde, 0.), (f(C, i), m, .005)):
        n = len(P); F.o.malla([q(*c, z), *[q(*a, z) for a in P]], [(0, i + 1, (i + 1) % n + 1) for i in range(n)], mm)


def bandera_i(o, q, w, h):
    """La bandera: campo de tierra, la cuña índigo y la rueda de ocho aspas."""
    P = lambda L, m, k: poli(o, q, [((x - .5) * w, (y - .5) * h) for x, y in L], m, k); P([(0, 0), (1, 0), (1, 1), (0, 1)], "rosa_p", 0); P([(0, .5), (1, .22), (1, .78)], "indigo_p", .004); rueda_p(o, q, h * .4, k=.008)


def rueda_p(o, q, R, m="cal_p", k=0.):
    """El emblema de la bandera."""
    for i in range(8):
        t = math.pi / 4 * i; c, s = math.cos(t), math.sin(t); f = lambda x, y: (R * (x * c - y * s), R * (x * s + y * c)); poli(o, q, [f(.3, -.09), f(1., -.19), f(1., .19), f(.3, .09)], m, k)
    poli(o, q, [(-R * .09, -R * .16), (R * .09, -R * .16), (R * .09, R * .16), (-R * .09, R * .16)], m, k)


# -- fierro ------------------------------------------------------------------------------------------------------------------

def jali(F, u, v, w, h, k=.35, paso=.62, m="celosia", marco="arena_o", e=.07, patas=True, arco=False, fondo=None):
    """Celosía de fleje: dos familias de diagonales a 60 grados y una horizontal, que juntas dibujan estrellas. Separada k de la chapa por cuatro patas. arco: el paño se recorta en arco de lóbulos."""
    o = F.o; G = F.sobre(k); a, b = w / 2, h / 2; g = .085
    if fondo:
        G.placa(u, v, w, h, fondo, .03, 0, -.06)
    def seg(p, d):                                                       # recorta la recta p + t d contra el rectángulo
        t0, t1 = -1e9, 1e9
        for x, dx, l in ((p[0], d[0], a), (p[1], d[1], b)):
            if abs(dx) < 1e-9:
                if abs(x) > l:
                    return None
                continue
            s0, s1 = sorted(((-l - x) / dx, (l - x) / dx)); t0, t1 = max(t0, s0), min(t1, s1)
        return (t0, t1) if t1 - t0 > .08 else None
    for n, ang in enumerate((60, -60, 0)):
        d = V([math.cos(math.radians(ang)), math.sin(math.radians(ang))]); nn = V([-d[1], d[0]]); L = (a + b) * 1.2; j = -int(L / paso) - 1
        while j * paso < L:
            p = nn * (j + (.5 if ang == 0 else 0)) * paso; r = seg(p, d); j += 1
            if r:
                c = p + d * (r[0] + r[1]) / 2; G.caja(u + c[0], v + c[1], r[1] - r[0], g, e, m, .012 * n, 0, ang)
    for s in (1, -1):
        G.caja(u, v + s * b, w + .16, .14, e + .07, marco, -.02, .02); G.caja(u + s * a, v, .14, h, e + .07, marco, -.02, .02)
        if patas and k > .1:
            [F.caja(u + s * a * .86, v + t * b * .86, .16, .16, k, "grafito") for t in (1, -1)]


def ladrillos(F, u, v, L, h, n, k=0., e=.3, m=("arena", "rosa2")):
    """Hilera de blindaje reactivo: cajas sueltas, todas iguales, con dos bulones. A lo largo de u, con la base en v."""
    a = L / n
    for i in range(n):
        x = u - L / 2 + a * (i + .5); F.caja(x, v + h / 2, a * .9, h, e, m[(i * 7 // 3) % len(m)], k, .05); F.bul([(x + s * a * .3, v + h * .5) for s in (1, -1)], k + e, .05)


def arco_rueda(o, x0, x1, y, R, t0, t1, m="arena_o", n=8, e=.07, borde="bronce", aro=None):
    """Guardabarros: chapa curva con espesor alrededor de una rueda de centro (y, aro) y radio R, del ángulo t0 al t1. m: material o lista para alternar."""
    z = R if aro is None else aro; L = [m] if isinstance(m, str) else m; g = lambda t, x, r: V([x, y + r * math.cos(t), z + r * math.sin(t)]); T = np.linspace(t0, t1, n)
    for i, (a, b) in enumerate(zip(T, T[1:])):
        mm = L[i % len(L)]; f = lambda r, s: o.malla([g(a, x0, r), g(a, x1, r), g(b, x1, r), g(b, x0, r)], [(0, 1, 2, 3)[::s]], mm if s > 0 else "negro2"); f(R, 1); f(R - e, -1)
    [o.tubo([g(t, x, R - e / 2) for t in T], e * .8, borde, 5) for x in (x0, x1)]


def cola(p, w, h, k=1.):
    p[h] = (rot("z", k * (8 * math.sin(w) + 4 * math.sin(2 * w + 1))) @ rot("x", k * 3 * math.sin(w)), (0, 0, 0))


ondear = lambda p, w, n="bandera": cola(p, w, n)
