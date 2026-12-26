"""Vehículos del Néyed (2026-12-26). El petróleo se terminó y quedaron tres cosas: caños, torres de vidrio vacías y arena. Con eso están hechos:

- Caños de oleoducto (`caneria`): colgados en hilera a un palmo del costado, hacen estallar un cohete antes de que toque la chapa. También son paragolpes y barandas.
- El vidrio negro de las torres (`vidrios`): techo solar. Da sombra, carga las baterías y tapa el calor visto de arriba. Siempre falta algún paño.
- El respiradero de triángulos (`furjat`): el de las casas de barro del Néyed. Deja salir el aire caliente y no deja entrar la luz ni las balas.
- La torre de viento (`barjil`): la toma de aire va alta, porque la arena viaja abajo.

Camuflaje del uniforme de su infantería, el nombre en árabe (`arabe`) y la luna con la gota de la bandera (`luna_p`). Sin adornos y sin nadie a la vista. Frente +Y, 3 unidades por metro."""
import json
from pathlib import Path

from zwi_tierra import *
import zwi_tierra as _i

ARENA = (170, 146, 110)
_k = lambda c, c2=None, **k: dict(c=c, r=.8, me=.04, g=.7, s=.95, ba=.7, bc=ARENA, ox=.12, fi=(150, 136, 114)) | (dict(c2=c2, cm=.35, cu=.5, cb=.2) if c2 else {}) | k
CAMO = dict(cm=.3, cu=.6, cb=.03)
MATS = _i.MATS | {
    "arena": _k((156, 136, 104), (102, 82, 62), **CAMO), "arena_c": _k((166, 150, 120), (152, 136, 107)), "arena_o": _k((88, 78, 65), (76, 67, 56)), "rosa2": _k((144, 124, 94), (130, 111, 83)), "escama": _k((98, 78, 60), (86, 68, 52)),
    "violeta": _k((58, 82, 78), (50, 71, 68)), "negro2": _k((38, 36, 34), r=.82, g=.4, ox=.06), "grafito": _k((62, 60, 57), r=.52, me=.42, g=.5, fi=(140, 134, 124)), "acero": _k((112, 108, 100), r=.42, me=.6, g=.5, ox=.18, fi=(170, 164, 152)), "tubo": _k((62, 61, 60), r=.42, me=.55, g=.6, ox=.06, fi=(132, 128, 120)),
    "cano": _k((104, 82, 64), (84, 62, 47), r=.6, me=.35, g=.7, ox=.35, cm=.9, fi=(150, 130, 108)), "cano_a": _k((150, 130, 98), (134, 114, 84), r=.65, me=.2, ox=.3), "cano_v": _k((62, 86, 80), (52, 72, 68), r=.65, me=.2, ox=.35),
    "goma": _k((42, 39, 36), r=.93, ox=0., fi=(84, 76, 66), ba=1.), "oruga": _k((76, 69, 60), r=.6, me=.45, g=.7, ox=.25, ba=1., fi=(146, 136, 120)), "faldon": _k((36, 34, 33), (44, 42, 40), r=.88, me=0., ox=0., g=.4, ba=1., fi=(80, 74, 66)),
    "bronce": _k((92, 84, 70), (78, 71, 59), r=.5, me=.45, fi=(150, 140, 120)), "canto": _k((104, 94, 78), r=.5, me=.4, fi=(156, 146, 126)),
    "torre_v": dict(c=(22, 32, 38), c2=(30, 44, 50), cm=.5, cu=.5, cb=.3, r=.16, me=.35, g=.2, s=.3, ba=.25, bc=ARENA), "vidrio": dict(c=(20, 26, 28), r=.14, me=.35, g=0., s=.3, ba=.1), "lente": dict(c=(92, 60, 36), r=.1, me=.3, g=0., s=.1, ba=0.),
    "cal_p": pintura((190, 176, 146)), "negro_p": pintura((40, 35, 32)), "noche_p": pintura((44, 40, 47)), "duna_p": pintura((108, 74, 56)), "ocre_p": pintura((156, 112, 72)), "luna_c": pintura((194, 160, 104)), "rotulo": pintura((190, 176, 146)), "rotulo_o": pintura((52, 45, 38)),
    "lona": _k((118, 104, 78), (102, 89, 66), g=0., r=.96, ox=0.), "saco": tela((152, 136, 104), (134, 118, 88)), "bulto": tela((74, 84, 76), (62, 72, 65)), "bulto2": tela((116, 84, 60), (100, 71, 50)), "bidon": _k((84, 78, 60), (72, 66, 50), me=.3, r=.55),
    "tela_t": tela((156, 112, 72)), "tela_n": tela((46, 42, 49)), "cana": _k((96, 90, 80), r=.5, me=.4),
}
ANIMS = FASES
_A = json.loads((Path(__file__).parent / "zwm_letras.json").read_text())   # palabras en árabe sacadas de Noto Sans Arabic (licencia OFL), en triángulos de alto 1


# -- pintura ---------------------------------------------------------------------------------------------------------

def arabe(o, q, t, h, m="cal_p", k=0.):
    """Una palabra de `zwm_letras.json` (o un número, cifra por cifra), de alto h y centrada en q. Nunca en un juego espejado."""
    if t in _A:
        L = [(_A[t], 0.)]
    else:
        W = [max(p[0] for p in _A[c]["p"]) - min(p[0] for p in _A[c]["p"]) + .2 for c in t]; x = -sum(W) / 2; L = []
        for c, w in zip(t, W):
            L.append((_A[c], x + w / 2)); x += w
    for D, x in L:
        o.malla([q((p[0] + x) * h, p[1] * h, k) for p in D["p"]], [tuple(f) for f in D["t"]], m)


def luna_p(o, q, R, m="luna_c", gota="noche_p", k=0.):
    """El emblema: la luna con la gota de petróleo. Es simétrico, se puede espejar."""
    disco(o, q, R, m, k, 24); poli(o, q, [(x * R, y * R) for x, y in ((0, .84), (-.56, -.1), (-.52, -.5), (-.3, -.86), (.3, -.86), (.52, -.5), (.56, -.1))], gota, k + .005)


CAMPOS = [(0, 1, 0, .18, "tela_t"), (0, 1, .18, .82, "tela_n"), (0, 1, .82, 1, "tela_t")]


def bandera_n(o, q, w, h, n=18):
    """Lo que va pintado sobre las franjas de `CAMPOS`: las dunas, la luna y la raya. Las dunas van en tiras finas para que sigan la onda del paño."""
    D = lambda x: max(.32 * (1 - abs(x - .23) / (.23 if x < .23 else .2)), .42 * (1 - abs(x - .65) / (.22 if x < .65 else .35)), 0.); P = lambda x, y: ((x - .5) * w, (y - .5) * h)
    for a, b in zip(np.linspace(0, 1, n + 1), np.linspace(0, 1, n + 1)[1:]):
        if D(a) + D(b) > 0:
            poli(o, q, [P(a, .18), P(b, .18), P(b, .18 + D(b) + 1e-3), P(a, .18 + D(a) + 1e-3)], "duna_p", .012)
        if a > .24 and b < .76:
            poli(o, q, [P(a, .07), P(b, .07), P(b, .12), P(a, .12)], "luna_c", .012)
    luna_p(o, lambda x, y, k=0.: q(x + .01 * w, y + .12 * h, k), h * .2, k=.03)


def pabellon(o, p, h, L=3., a=1.9):
    """Asta y bandera (hueso "bandera"). p: pie; devuelve la punta, que es el origen del paño."""
    f = (p[0], p[1], p[2] + h); j, hz = o.juego, o.hueso; o.tubo([p, (p[0], p[1], f[2] + .25)], .055, "cana", 6); panio(o, "bandera", "bandera", L, a, CAMPOS, lambda E: bandera_n(o, E, L, a)); o.copias["bandera"] = [(mat(None, f), igual)]; o.en(j, hz); return f


# -- fierro ----------------------------------------------------------------------------------------------------------

def caneria(F, u, v, w, h, n, k=.34, m=("cano", "cano_a", "cano"), cabo=True):
    """Hilera de caños de oleoducto acostados, con bridas, colgada de dos o más montantes a k de la chapa."""
    d = h / n; r = d * .4; t = max(2, int(round(w / 3.2)))
    for i in range(t):
        x = u + w * ((i + .5) / t - .5); F.caja(x, v, .22, h, k - r * .2, "grafito", 0, .03)
    for j in range(n):
        y = v - h / 2 + d * (j + .5); F.cil(u, y, r, w, m[j % len(m)], k, 10, eje="x"); B = [(-w / 2 + .1), (w / 2 - .1)] + ([w * (.16 if j % 2 else -.2)] if w > 3.5 else [])
        for x in B:
            F.cil(u + x, y, r * 1.34, .16, "arena_o", k, 10, eje="x")
        if cabo:
            [F.cil(u + s * (w / 2 + .01), y, r * .7, .03, "hueco", k, 8, eje="x") for s in (1, -1)]


def tuberia(o, P, r, m="cano", bridas=()):
    """Un caño que sigue los puntos P. bridas: tramos (índice, fracción) donde va una brida."""
    o.tubo(P, r, m, 9)
    for i, t in bridas:
        a, b = V(P[i], dtype=float), V(P[i + 1], dtype=float); o.mover(mat(base_z(unir(b - a)), a + (b - a) * t)); o.cil((0, 0, 0), r * 1.45, .16, "arena_o", "z", 10); o.volver()


def furjat(F, u, v, w, h, k=0., paso=.42, m="arena_o", placa=True):
    """Respiradero de triángulos: filas corridas media medida, como en los muros de barro."""
    if placa:
        F.placa(u, v, w, h, m, .08, .05, k); k += .08
    nx, ny = max(1, int((w - .2) / paso)), max(1, int((h - .16) / (paso * .8))); a, b = (w - .2) / nx, (h - .16) / ny
    for j in range(ny):
        for i in range(nx - j % 2):
            x, y = u - w / 2 + .1 + a * (i + .5 + .5 * (j % 2)), v - h / 2 + .08 + b * j; q = F.q(0, 0, k + .012); poli(F.o, q, [(x - a * .34, y + b * .12), (x + a * .34, y + b * .12), (x, y + b * .86)], "hueco"); F.caja(x, y + b * .09, a * .74, b * .1, .05, "canto", k)


def vidrios(F, u, v, w, h, nx, ny, k=0., falta=(), marco="grafito", e=.1):
    """Paños del vidrio de las torres montados como panel solar. falta: lugares (i, j) remendados con chapa."""
    F.placa(u, v, w, h, marco, e, .06, k); a, b = (w - .16) / nx, (h - .16) / ny
    for i in range(nx):
        for j in range(ny):
            f = (i, j) in falta; F.placa(u - w / 2 + .08 + a * (i + .5), v - h / 2 + .08 + b * (j + .5), a - .1, b - .1, "escama" if f else "torre_v", .06 if f else .04, .0, k + e, .012)


def techo_solar(o, c, w, l, h, nx, ny, falta=(), incl=0., patas=True, m="grafito"):
    """Techo de vidrio parado sobre cuatro patas. c: centro del piso donde apoya; h: alto de las patas; incl: grados que baja hacia adelante."""
    o.mover(mat(rot("x", -incl), V(c, dtype=float) + Z * h)); T = Cara(o, (0, 0, .02), X, Y); vidrios(T, 0, 0, w, l, nx, ny, 0., falta); o.caja((0, 0, -.03), (w - .1, l - .1, .08), "negro2"); [o.caja((0, y, -.12), (w - .3, .12, .14), m) for y in (-l * .3, l * .3)]; o.volver()
    if patas:
        for sx in (1, -1):
            for sy in (1, -1):
                y = sy * l * .3; z = h - .1 - y * math.tan(math.radians(incl)); o.tubo([(c[0] + sx * (w / 2 - .5), c[1] + y, c[2] - .05), (c[0] + sx * (w / 2 - .3), c[1] + y, c[2] + z)], .08, m, 6)


def barjil(o, p, a, h, m="rosa2"):
    """Torre de viento: la toma de aire de los motores, con lamas en las cuatro caras. p: centro de la base; a: lado."""
    p = V(p, dtype=float); o.caja(tuple(p + Z * h / 2), (a, a, h), m, b=.06, afina=(.94, .94)); t = h * .52
    for g in range(4):
        R = rot("z", 90 * g); F = Cara(o, p + R @ V([0, a * .482, 0]) + Z * (h - t / 2 - .16), R @ -X, Z); F.placa(0, 0, a * .8, t, "arena_o", .05, .04); F.franja(0, 0, a * .7, t - .12, "hueco", .05); [F.caja(0, -t / 2 + t * (i + .5) / 4, a * .7, t * .1, .1, "canto", .03) for i in range(4)]
    o.caja(tuple(p + Z * (h + .04)), (a * 1.12, a * 1.12, .16), "arena_o", b=.04)


def ametralladora(o, c, L=3.4, m="arena"):
    """Estación chica de techo con una pesada: base, cuna, caja y mira. Se dibuja con el origen en el aro."""
    o.mover(mat(None, c)); o.cil((0, 0, .1), .8, .2, "grafito", "z", 18, b=.04); o.caja((0, 0, .5), (.6, .7, .7), "arena_o", b=.06); o.caja((0, .1, 1.0), (.46, 1.6, .46), "grafito", b=.05); o.caja((-.55, 0, .9), (.5, .9, .6), m, b=.05); o.cil((0, L * .42, 1.03), .14, L * .4, "tubo", "y", 9); o.cil((0, L * .72, 1.03), .075, L * .5, "tubo", "y", 8); o.cil((0, L * .98, 1.03), .13, .32, "grafito", "y", 8); visor(o, (.58, .1, .7), .55, "arena_o", False); o.volver()


def llanta_arena(o, juego, hueso, R, W, tacos=14):
    """Rueda globo para arena, de taco bajo."""
    ruedota(o, juego, hueso, R, W, llanta="rosa2", cubo="grafito", tacos=tacos, lados=22)
