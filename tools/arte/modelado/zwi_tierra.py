"""Vehículos de los Señores de la Guerra del Indostán (2026-12-26, "seguí con indostan"). Cada señor arma lo suyo en los talleres de Jaipur, donde un camión no sale a la ruta sin que lo
pinten. Son máquinas de guerra comunes y corrientes, con la pintura encima. Lo que se repite:

- El rosa de Jaipur, gastado, con el filete blanco de cal de las fachadas de la ciudad (`filete`), y el índigo de la bandera en los herrajes.
- La celosía (`jali`): la pantalla calada de los palacios, acá de fleje de acero y parada a un palmo del blindaje. Frena un cohete igual que una reja y deja pasar el aire.
- La pintura de camión: paneles de rubia, verde petróleo y cal con lotos (`panel_p`, `loto`), guardas de pétalos (`guarda`) y el nombre en hindi (`hindi`).
- Los colgantes: cadenas con cascabeles de bronce y borlas negras contra el mal de ojo (`cadenas`), limón y ajíes en el paragolpes (`limon`) y el HORN OK PLEASE en la cola.
- El dhal, el escudo redondo de cuatro clavos, como tapa y blindaje suelto (`dhal`).

Nadie a la vista. "arena" y compañía son del kit de `zsl_estilo`: acá valen rosa, cal e índigo. Frente +Y, 3 unidades por metro."""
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
    "arena": _k((160, 98, 78), (142, 84, 68)), "arena_c": _k((196, 180, 152), (176, 160, 132)), "arena_o": _k((50, 52, 68), (42, 44, 58)), "escama": _k((124, 42, 38), (106, 36, 34)), "violeta": _k((42, 88, 84), (36, 74, 72)), "rosa2": _k((138, 78, 64), (122, 68, 56)),
    "negro2": _k((38, 37, 38), r=.8, g=.4, ox=.08), "grafito": _k((68, 66, 66), r=.5, me=.45, g=.5, fi=(146, 140, 132)), "acero": _k((116, 112, 106), r=.45, me=.6, g=.6, ox=.2, fi=(176, 170, 160)), "tubo": _k((66, 66, 70), r=.42, me=.55, g=.6, ox=.08, fi=(136, 132, 126)),
    "goma": _k((40, 38, 37), r=.92, ox=0., fi=(72, 66, 60), ba=1.), "oruga": _k((72, 66, 60), r=.6, me=.5, g=.7, ox=.3, ba=1., fi=(142, 134, 122)), "celosia": _k((186, 170, 142), (150, 130, 104), r=.7, g=.9, ox=.3, fi=(110, 96, 82)),
    "bronce": dict(c=(146, 108, 54), c2=(112, 82, 44), cm=1.3, cu=.45, cb=.3, r=.42, me=.7, g=.6, s=1., ba=.3, bc=BARRO, fi=(214, 178, 110)), "canto": dict(c=(142, 104, 54), r=.45, me=.65, g=.6, s=1., ba=.3, bc=BARRO, fi=(210, 176, 110)), "oro": dict(c=(168, 124, 58), c2=(134, 98, 48), cm=1.4, cu=.4, cb=.3, r=.38, me=.7, g=.5, s=1., ba=.2, bc=BARRO, fi=(226, 192, 120)),
    "cal_p": pintura((206, 192, 164)), "rubia_p": pintura((132, 42, 38)), "petroleo_p": pintura((38, 92, 88)), "azafran_p": pintura((204, 116, 40)), "indigo_p": pintura((44, 40, 70)), "rosa_p": pintura((168, 104, 84)), "negro_p": pintura((34, 32, 36)), "rotulo": pintura((206, 192, 164)), "rotulo_o": pintura((44, 40, 54)),
    "tela_a": tela((198, 108, 40), (176, 90, 34)), "tela_r": tela((126, 38, 36), (106, 32, 32)), "tela_t": tela((168, 98, 78), (152, 86, 70)), "lona": _k((104, 92, 74), (88, 78, 62), g=0., r=.96, me=0., ox=0.), "borla": dict(c=(28, 26, 30), r=.95, g=0., s=.3, ba=0.),
    "ladrillo": _k((150, 82, 62)), "azufre": _k((186, 134, 48), (166, 116, 42), fi=(120, 100, 76)), "lima": dict(c=(168, 170, 62), r=.6, g=0., s=.3, ba=0.), "aji": dict(c=(70, 116, 46), r=.5, g=0., s=.3, ba=0.), "vidrio": dict(c=(24, 34, 42), r=.14, me=.35, g=0., s=.3, ba=.1), "lente": dict(c=(128, 58, 30), r=.1, me=.3, g=0., s=.1, ba=0.),
    "peligro_a": pintura((206, 154, 54)), "saco": tela((178, 160, 126), (156, 138, 106)), "bulto": tela((44, 84, 86), (36, 70, 74)), "bulto2": tela((150, 72, 40), (128, 58, 34)), "bidon": _k((150, 112, 54), (130, 96, 46), me=.4, r=.5), "cana": dict(c=(146, 112, 70), c2=(118, 86, 54), cm=1.6, cu=.5, cb=.25, r=.8, me=0., g=.4, s=1., ba=.4, bc=BARRO, fi=(186, 156, 110)),
}
ANIMS = FASES
LETRAS.update({"H": [(0, 0, 0, 1), (1, 0, 1, 1), (0, .5, 1, .5)], "O": LETRAS["Ο"], "R": [(0, 0, 0, 1), (0, 1, 1, 1), (1, 1, 1, .5), (1, .5, 0, .5), (.4, .5, 1, 0)], "N": LETRAS["Ν"], "K": LETRAS["Κ"], "P": [(0, 0, 0, 1), (0, 1, 1, 1), (1, 1, 1, .5), (1, .5, 0, .5)], "L": [(0, 1, 0, 0), (0, 0, 1, 0)], "E": LETRAS["Ε"], "A": LETRAS["Α"], "S": LETRAS["5"]})
_H = json.loads((Path(__file__).parent / "zwi_letras.json").read_text())   # palabras en devanagari sacadas de Noto Sans (licencia OFL), ya en triángulos de alto 1


# -- pintura de camión --------------------------------------------------------------------------------------------------

def hindi(o, q, t, h, m="cal_p", sombra=None, k=0.):
    """Una palabra de `zwi_letras.json` (o un número, cifra por cifra), de alto h y centrada en q. sombra: material del reborde corrido, como lo pintan en los camiones."""
    if t in _H:
        L = [(_H[t], 0.)]
    else:
        W = [max(p[0] for p in _H[c]["p"]) - min(p[0] for p in _H[c]["p"]) + .18 for c in t]; x = -sum(W) / 2; L = []
        for c, w in zip(t, W):
            L.append((_H[c], x + w / 2)); x += w
    for mm, d, kk in ([(sombra, h * .06, k)] if sombra else []) + [(m, 0., k + .006)]:
        for D, x in L:
            o.malla([q((p[0] + x) * h + d, p[1] * h - d, kk) for p in D["p"]], [tuple(f) for f in D["t"]], mm)


def loto(o, q, R, m1="rubia_p", m2="azafran_p", c="cal_p", k=0.):
    """El loto de frente: ocho pétalos y otros ocho atrás."""
    for n, (m, f, r, a) in enumerate(((m1, .5, 1., .3), (m2, 0., .74, .34), (c, .5, .42, .36))):
        for i in range(8):
            t = math.pi / 4 * (i + f); d = lambda s, g: (s * r * R * math.cos(t + g), s * r * R * math.sin(t + g)); poli(o, q, [d(.0, 0), d(.55, -a), d(.86, -a * .42), d(1., 0), d(.86, a * .42), d(.55, a)], m, k + .004 * n)
    disco(o, q, R * .13, m1, k + .014, 10)


def guarda(F, u, v, w, h, k=0., fondo="rubia_p", m="cal_p", m2="azafran_p", paso=None):
    """Tira de pétalos: medias flores de los dos lados y un punto en el hueco."""
    o, q = F.o, F.q(u, v, k + .012); R = lambda P, mm, z: poli(o, q, P, mm, z); R([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], fondo, 0.); p = paso or h * 1.05; n = max(1, round(w / p)); a = w / n
    for i in range(n):
        x = -w / 2 + (i + .5) * a; R([(x - a * .44, -h * .42), (x + a * .44, -h * .42), (x + a * .3, h * .08), (x, h * .4), (x - a * .3, h * .08)], m, .004); R([(x - a * .2, -h * .42), (x + a * .2, -h * .42), (x + a * .14, -h * .1), (x, h * .1), (x - a * .14, -h * .1)], m2, .008)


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


def panel_p(F, u, v, w, h, fondo="violeta", motivo="loto", k=0., e=.09, txt=None, corte=.0):
    """Chapa pintada por un pintor de camiones: marco índigo, filete, guarda abajo y arriba, y el motivo en el medio. Con F del lado izquierdo o derecho por separado: nunca en un juego espejado si lleva `txt`."""
    F.placa(u, v, w + .14, h + .14, "arena_o", .05, corte, k); F.placa(u, v, w, h, fondo, e, corte, k + .03); z = k + .03 + e; g = min(.34, h * .17); filete(F, u, v, w - .1, h - .1, z, .05)
    if h > 1.1:
        guarda(F, u, v - h / 2 + .2 + g / 2, w - .34, g, z); H = h - g - .4; vv = v + g / 2 + .05
    else:
        H, vv = h - .3, v
    if txt:
        hindi(F.o, F.q(u, vv, z + .012), txt, H * .62, "cal_p", "negro_p")
    elif motivo == "loto":
        R = min(H * .46, w * .4); loto(F.o, F.q(u, vv, z + .012), R)
        for s in ((1, -1) if w > H * 1.7 else ()):
            loto(F.o, F.q(u + s * min(w * .33, R * 1.75), vv, z + .012), R * .52, "azafran_p", "rubia_p")
    elif motivo == "arcos":
        n = max(1, round(w / (H * .66))); a = (w - .3) / n; [arco_p(F, u - (w - .3) / 2 + a * (i + .5), vv - H * .48, a * .84, H * .94, "rubia_p" if i % 2 else "indigo_p", z) for i in range(n)]
    F.bul([(u + i * (w / 2 - .12), v + j * (h / 2 - .12)) for i in (1, -1) for j in (1, -1)], z, .05); return z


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


def dhal(F, u, v, R, k=0., m="escama", aro="bronce"):
    """El escudo redondo: cuero endurecido, aro y cuatro clavos."""
    o = F.o; o.mover(mat(F.R, F(u, v, k))); o.torno((0, 0, 0), [(R, 0), (R * 1.02, .07), (R * .93, .12)], aro, "z", 20, tapas=False); o.torno((0, 0, 0), [(R * .94, .1), (R * .7, R * .2), (R * .36, R * .28), (.004, R * .3)], m, "z", 20, tapas=False)
    for i in range(4):
        t = math.pi / 4 + math.pi / 2 * i; o.torno((R * .46 * math.cos(t), R * .46 * math.sin(t), R * .23), [(R * .17, 0), (R * .14, R * .07), (.004, R * .13)], aro, "z", 10, tapas=False)
    o.volver()


def borla(o, p, L=.62, r=.12):
    p = V(p, dtype=float); o.torno(tuple(p), [(.02, .06), (r * .75, -.02), (r * .62, -.13), (r * .9, -.2), (r * 1.05, -L * .7), (r * .8, -L)], "borla", "z", 7); o.torno(tuple(p + V([0, 0, -.16])), [(r * .72, .05), (r * .78, 0), (r * .72, -.05)], "tela_r", "z", 7, tapas=False)


def cascabel(o, p, r=.15):
    o.torno(tuple(p), [(.02, .05), (r * .35, .02), (r * .62, -r * .5), (r * .75, -r * 1.3), (r * 1.1, -r * 1.75), (r * .9, -r * 1.75)], "bronce", "z", 9)


def cadenas(o, a, b, n, cae=.35, L=.6):
    """Guirnalda de cadena de a a b en n tramos; de cada punta cuelga, alternando, una borla o una campana."""
    a, b = V(a, dtype=float), V(b, dtype=float)
    for i in range(n):
        p, q = a + (b - a) * i / n, a + (b - a) * (i + 1) / n; o.tubo([p + (q - p) * t - Z * cae * 4 * t * (1 - t) for t in (0, .25, .5, .75, 1)], .035, "acero", 4)
    for i in range(n + 1):
        p = a + (b - a) * i / n; borla(o, p, L) if i % 2 == 0 else cascabel(o, p - Z * .04, .17)


def limon(o, p):
    """Siete ajíes y un limón, contra la mala suerte. Se cambia los sábados."""
    p = V(p, dtype=float); o.tubo([p, p - Z * 1.0], .02, "negro2", 3); o.torno(tuple(p - Z * .75), [(.03, .16), (.12, .1), (.15, 0), (.12, -.1), (.03, -.16)], "lima", "z", 8)
    for i in range(6):
        t = i * 2.4; o.tubo([p + V([0, 0, -.12 - .08 * i]), p + V([.16 * math.cos(t), .16 * math.sin(t), -.2 - .08 * i]), p + V([.24 * math.cos(t), .24 * math.sin(t), -.42 - .08 * i])], .035, "aji", 4)


def bocinas(o, p, e=1.):
    """Tres trompetas de camión: la ruta es del que hace más ruido."""
    o.mover(mat(I3 * e, p)); o.caja((0, -.1, .1), (1.3, .3, .2), "grafito", b=.03)
    for x, L in ((-.42, 1.0), (0, 1.35), (.42, .8)):
        o.torno((x, -.1, .34), [(.06, -.25), (.07, 0), (.08, L * .6), (.13, L * .86), (.24, L), (.2, L), (.1, L * .82)], "bronce", "y", 10, tapas=False); o.cil((x, -.35, .34), .13, .16, "grafito", "y", 8)
    o.volver()


def merlones(F, u, v, L, h, n, k=0., e=.34, m="arena", m2="rosa2", dibujo=True):
    """Almenas en punta de los fuertes de Rajputana: acá son ladrillos de blindaje reactivo, sueltos y todos iguales. A lo largo de u, con la base en v."""
    a = L / n; w = a * .9
    for i in range(n):
        x = u - L / 2 + a * (i + .5); P = [(-w / 2, 0), (w / 2, 0), (w / 2, h * .55), (w * .34, h * .8), (0, h), (-w * .34, h * .8), (-w / 2, h * .55)]
        F.o.chapa([F(x + px, v + py, k) for px, py in P], m if i % 2 == 0 else m2, e=e, ch=.05, junta=0); F.o.chapa([F(x + px, v + py, k) for px, py in P][::-1], "negro2", e=.02, ch=0, junta=0)
        if dibujo:
            arco_p(F, x, v + h * .16, w * .5, h * .6, "rosa_p", k + e, g=.05)


def toldo(o, juego, x, y0, y1, z, alto=.5, m="tela_a", flecos=True):
    """Toldo de lona tensado entre cuatro parantes, vencido en el medio, con fleco en punta. Media manga x."""
    nx, ny = 6, 4; f = lambda u, v, d=0.: V([x * u, y0 + (y1 - y0) * v, z + alto * (1 - u * u) - .16 * math.sin(math.pi * v) + d]); G = [[f(-1 + 2 * i / nx, j / ny) for i in range(nx + 1)] for j in range(ny + 1)]
    A = [p for r in G for p in r]; c = lambda i, j: j * (nx + 1) + i; S = 1 if y1 > y0 else -1; Q = [(c(i, j), c(i + 1, j), c(i + 1, j + 1), c(i, j + 1))[::S] for j in range(ny) for i in range(nx)]; o.malla(A, Q, m); o.malla([p - Z * .05 for p in A], [q[::-1] for q in Q], m)
    if flecos:
        B = [f(-1 + 2 * i / nx, 0) for i in range(nx + 1)] + [f(1, j / ny) for j in range(1, ny + 1)] + [f(1 - 2 * i / nx, 1) for i in range(1, nx + 1)] + [f(-1, 1 - j / ny) for j in range(1, ny + 1)]
        for n, (p, q) in enumerate(zip(B, B[1:])):
            t = (p + q) / 2 - Z * .52; mm = "tela_r" if n % 2 else m; K = [p, q, q - Z * .16, t, p - Z * .16]; c = V([0, (y0 + y1) / 2, 0]); nn = np.cross(q - p, Z); a = 1 if nn @ (p - c) < 0 else -1; o.malla([v * V([1.012, 1, 1]) + Y * .02 * (1 if v[1] > c[1] else -1) for v in K], [(4, 3, 2, 1, 0)[::a]], mm); o.malla([v * V([.985, 1, 1]) - Y * .02 * (1 if v[1] > c[1] else -1) for v in K], [(0, 1, 2, 3, 4)[::a]], mm)
            borla(o, q, .4, .09) if n % 3 == 0 else None


def horn_ok(F, u, v, h=.42, k=0., m="cal_p"):
    """Lo que dice la cola de todo camión de la India."""
    q = lambda d, z=0.: F.q(u + d, v, k + .012 + z); a = h * .9; rotulo(F.o, q(-a * 4.5), "HORN", h, m); rotulo(F.o, q(a * 3.6), "PLEASE", h, m); disco(F.o, q(-a * 1.05), h * .98, "azafran_p", .0, 18); rotulo(F.o, q(-a * 1.05, .006), "OK", h * .85, "indigo_p")


def arco_rueda(o, x0, x1, y, R, t0, t1, m="arena_o", n=8, e=.07, borde="bronce", aro=None):
    """Guardabarros: chapa curva con espesor alrededor de una rueda de centro (y, aro) y radio R, del ángulo t0 al t1. m: material o lista para alternar."""
    z = R if aro is None else aro; L = [m] if isinstance(m, str) else m; g = lambda t, x, r: V([x, y + r * math.cos(t), z + r * math.sin(t)]); T = np.linspace(t0, t1, n)
    for i, (a, b) in enumerate(zip(T, T[1:])):
        mm = L[i % len(L)]; f = lambda r, s: o.malla([g(a, x0, r), g(a, x1, r), g(b, x1, r), g(b, x0, r)], [(0, 1, 2, 3)[::s]], mm if s > 0 else "negro2"); f(R, 1); f(R - e, -1)
    [o.tubo([g(t, x, R - e / 2) for t in T], e * .8, borde, 5) for x in (x0, x1)]


def cola(p, w, h, k=1.):
    p[h] = (rot("z", k * (8 * math.sin(w) + 4 * math.sin(2 * w + 1))) @ rot("x", k * 3 * math.sin(w)), (0, 0, 0))


ondear = lambda p, w, n="bandera": cola(p, w, n)
