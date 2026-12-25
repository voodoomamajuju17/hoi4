"""Tanques del Liberculto (2026-12-26): lo que quedó de las fábricas de blindados de Ucrania, rehecho por los talleres de drones de Kiev. Primero son tanques: casco bajo y de
chapa plana, ladrillos de blindaje reactivo, tambores de combustible y un tronco para salir del barro. Lo fanático va encima y tiene uso: la jaula antidrón es una bóveda ojival,
el sol de la bandera marca la escotilla y el número de cada tanque es un artículo del Evangelio del Contrato (§ 33). Usa los herrajes de `zsl_estilo.Cara` y la `Cadena` del EFE:
acá "arena" es negro mate, "arena_c" carbón, "arena_o" negro hondo y "canto" ámbar gastado."""
from efe_tierra import *
import efe_tierra as _e
import lib_estilo as _l

_L = _l.MATS
_b = lambda c, c2=None, **k: dict(c=c, r=.62, me=.12, g=.7, s=.9, ba=.7, fi=(116, 114, 120)) | (dict(c2=c2, cm=.5, cu=.5, cb=.08) if c2 else {}) | k
MATS = _e.MATS | {k: _L[k] for k in ("violeta", "ambar", "amb_p", "tinta", "neon", "neon_p", "papel", "acero", "tubo", "bronce", "oro", "luz", "tela_n", "tela_a", "hueco", "caja_m", "goma", "oruga", "negro", "negro_m")} | {
    "arena": _b((58, 57, 65), (45, 44, 52)), "arena_c": _b((80, 78, 88), (66, 65, 74)), "arena_o": _b((38, 37, 43)), "violeta": _L["violeta"] | dict(c=(104, 66, 116), c2=(84, 54, 95)), "oliva": _b((88, 92, 64), (72, 77, 54)), "negro2": _b((26, 25, 30), r=.7, g=.4, fi=(84, 82, 90)), "grafito": _b((74, 74, 82), r=.5, me=.45, g=.4, fi=(138, 138, 146)),
    "canto": _L["ambar"] | dict(g=.9), "escama": _b((70, 69, 78)), "escama_o": _b((48, 47, 54)), "lona": _b((74, 62, 70), (60, 50, 58), r=.95, g=0., me=0., cm=1.1), "vidrio": dict(c=(20, 26, 34), r=.14, me=.35, g=0., s=.25, ba=.1), "lente": dict(c=(150, 46, 120), r=.12, me=.3, g=0., s=.1, ba=0.),
    "antena": dict(c=(26, 26, 32), r=.45, me=.15, g=.05, s=.2, ba=0., pan=.18, pl=.3), "rotulo": pintura((216, 206, 176)), "rotulo_o": pintura((18, 17, 21)), "madera": dict(c=(112, 86, 60), c2=(90, 68, 46), cm=1.6, cu=.5, cb=.2, r=.9, g=.4, s=1., ba=.6),
}
LETRAS.update({"П": LETRAS["Π"], "С": LETRAS["C"], "А": LETRAS["A"], "Л": LETRAS["Λ"], "О": LETRAS["Ο"], "М": LETRAS["Μ"], "Г": [(0, 0, 0, 1), (0, 1, 1, 1)], "Д": [(-.1, -.12, -.1, .08), (-.1, .08, 1.1, .08), (1.1, .08, 1.1, -.12), (.15, .08, .3, 1), (.3, 1, .85, 1), (.85, 1, .85, .08)],
               "§": [(.95, 1.04, .25, 1.04), (.25, 1.04, .25, .78), (.25, .78, .95, .5), (.95, .5, .75, .22), (.25, .78, .05, .5), (.05, .5, .75, .22), (.75, .22, .75, -.04), (.75, -.04, .05, -.04)]})


def ladrillos(F, a, b, nu, nv, mats, e=.24, k=0., corrido=False, sesgo=0.):
    """Blindaje reactivo: nu x nv cajas abulonadas sobre la cara. mats(i, j) -> material o None."""
    w, h = a / nu, b / nv
    for j in range(nv):
        for i in range(nu - (1 if corrido and j % 2 else 0)):
            m = mats(i, j) if callable(mats) else mats
            if m:
                u, v = (i - (nu - 1 - (1 if corrido and j % 2 else 0)) / 2) * w, (j - (nv - 1) / 2) * h
                F.caja(u + sesgo * v, v, w * .93, h * .91, e, m, k, min(.05, e * .3)); F.bul([(u + sesgo * v + s * w * .33, v) for s in (1, -1)], k + e, .045)


def mezcla(i, j, k=0):
    """Color de cada ladrillo: los que hay. La mayoría negros, algunos ámbar de fábrica y otros verdes, sacados de tanques viejos."""
    n = (i * 7 + j * 13 + k * 5 + (i * j) % 3) % 11
    return "ambar" if n in (2, 9) else "oliva" if n in (5,) else "escama_o" if n % 3 == 0 else "escama"


def tambor(o, p, L, R, m="ambar"):
    """Tambor de combustible acostado de lado a lado, con sus flejes y su soporte."""
    p = V(p, dtype=float); o.torno(tuple(p - X * L / 2), [(R * .86, .06), (R * .9, 0), (R, .05), (R, L - .05), (R * .9, L), (R * .86, L - .06)], m, "x", 18)
    for d in (-.3, 0, .3):
        o.cil(tuple(p + X * d * L), R + .03, .1, "grafito", "x", 18)
    for s in (1, -1):
        o.cil(tuple(p + X * s * (L / 2 + .0)), R * .3, .1, "grafito", "x", 8)
    for d in (-.3, .3):
        o.tubo([p + X * d * L + V([0, R * .2, -R]), p + X * d * L + V([0, R + .55, -R * .55])], .08, "grafito", 5)


def boveda(o, ys, W, z0, H, zb, n=6, r=.07, m="grafito", lomo="ambar"):
    """Jaula antidrón en bóveda ojival: un arco por cada y de `ys`, con barrotes de punta a punta. W(y): media luz; zb(y): dónde apoya cada pie."""
    arco = lambda w: [(w * u, H * (.62 * (1 - u) + .38 * math.sqrt(1 - u * u))) for u in (1 - (i / (n - 1)) for i in range(n))]        # arco rebajado, con la punta marcada
    A = [[V([x, y, z0 + z]) for x, z in arco(W(y))] for y in ys]
    for i, (y, P) in enumerate(zip(ys, A)):
        punta = i in (0, len(ys) - 1)
        for s in (1, -1):
            q = V([s, 1, 1]); o.tubo([V([W(y) * .97, y, zb(y)]) * q] + [p * q for p in P], r * (1.5 if punta else 1.15), "negro2" if punta else m, 7 if punta else 5)
            if punta:
                o.cil(tuple(V([W(y) * .97, y, zb(y) + .06]) * q), .2, .12, "grafito", "z", 8)
    for j in range(n - 1):
        for s in (1, -1):
            o.tubo([P[j] * V([s, 1, 1]) for P in A], r * (.95 if j else 1.2), m, 4)
    for t in (.33, .66):                                                              # dos barrotes más entre el arranque y el piso
        for s in (1, -1):
            o.tubo([V([s * W(y) * .98, y, zb(y) + (z0 - zb(y)) * t]) for y in ys], r * .85, m, 4)
    o.tubo([P[-1] + Z * .04 for P in A], r * 1.6, lomo, 6)
    return A


def sol_en(F, u, v, R, poligono, n=24, ancho=.5, g=.02, dib=True):
    """El sol de la bandera pintado sobre una `Cara`, con la cruz y la serpiente en el medio."""
    q = lambda x, y, k=0.: F(x, y, g + k)
    rayos(F.o, q, poligono, (u, v), n, R, ancho=ancho)
    if dib:
        emblema(F.o, lambda x, y, k=0.: F(u + x, v + y, g + .004 + k), R * .94)


def tronco(o, p, L, r=.3):
    """El tronco de salir del barro, atado atrás."""
    o.cil(p, r, L, "madera", "x", 9, b=.05); o.cil((p[0] - L / 2, p[1], p[2]), r * .8, .04, "papel", "x", 9); o.cil((p[0] + L / 2, p[1], p[2]), r * .8, .04, "papel", "x", 9)
    for d in (-.28, .28):
        o.cil((p[0] + d * L, p[1], p[2]), r + .03, .12, "grafito", "x", 9)


def vuelo(p, a, f, t, w, ida=3., alto=4.2):
    """El dron despega de su plataforma, mira y vuelve; en marcha viaja posado."""
    s = math.sin; k = 0. if a == "move" else (suave(t, .08, .3) - suave(t, .72, .95))
    p["dron"] = (rot("x", -6 * k) @ rot("y", 5 * s(2 * w) * k), (k * (ida + .7 * s(2 * w)), k * .8 * math.cos(2 * w), alto * k + .25 * k * s(3 * w)))
    for i in range(4):
        p[f"dron_h_{i}"] = (rot("z", (1 if i in (0, 3) else -1) * (0 if a == "move" else 90 * 24 * suave(t, .02, .98))), (0, 0, 0))
