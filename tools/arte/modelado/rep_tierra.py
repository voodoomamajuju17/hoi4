"""Vehículos de la República Última (2026-12-26, estilo elegido por el usuario entre cuatro: la Muralla con chapa de silo y amarillo trigo, más "Tesla coil weapons"). La República
no conquista: aguanta. Sus máquinas son búnkeres con orugas, de hormigón de fibra colado en losas, con contrafuertes, troneras y camuflaje de cuadraditos. La chapa acanalada es
de los silos y la corriente, de los molinos: cada pueblo que alambró su campo con alta tensión terminó poniendo la bobina arriba de un tanque. Kit: `pixeles`, `tronera`,
`contrafuerte`, `aislador`, `bobina`, `rayo`, `alambrado`, `ondas`. Los rayos son piezas con hueso propio que la pose agranda y achica (`chispas`)."""
import random

from lib_tierra import *
from fac_estilo import BASE as _F, columna, estrella, panio, persona
import lib_tierra as _t

_b = lambda c, c2=None, **k: dict(c=c, r=.68, me=.08, g=.8, s=1., ba=.8) | (dict(c2=c2, cm=.6, cu=.5, cb=.12) if c2 else {}) | k
TRIGO = dict(c=(206, 158, 52), c2=(184, 138, 44), cm=1.1, cu=.45, cb=.16, r=.65, g=1.2, s=1.15, ba=.6, ox=.1, fi=(90, 80, 60))
MATS = _t.MATS | {k: _F[k] for k in ("blanco_p", "madera", "bota", "cuero", "piel", "rojo")} | {
    "trigo": TRIGO, "galva": dict(c=(158, 162, 160), c2=(138, 143, 143), cm=1.3, cu=.5, cb=.25, r=.42, me=.55, g=.6, s=1.2, ba=0., ox=.14, fi=(206, 208, 206)), "trigo_p": pintura((214, 164, 50)), "verde_p": pintura((26, 74, 42)),
    "saco": tela((186, 166, 118), (166, 146, 100)), "tela_t": tela((218, 168, 40)),
    "arena": _b((150, 147, 138), (133, 130, 122), r=.92, g=.45, fi=(196, 192, 182)), "arena_c": _b((170, 167, 157), (155, 152, 143), r=.92, g=.4, fi=(208, 204, 194)), "arena_o": _b((82, 87, 78), (71, 76, 68), fi=(150, 152, 142)),
    "negro2": _b((50, 53, 48), r=.8, g=.3), "grafito": _b((70, 72, 70), r=.5, me=.4, g=.4, fi=(150, 150, 142)), "canto": TRIGO | dict(g=.9), "violeta": _b((82, 87, 78)), "escama": _b((160, 157, 147)),
    "px1": pintura((106, 110, 103)), "px2": pintura((190, 187, 176)), "px3": pintura((72, 81, 66)), "rotulo": dict(c=(52, 60, 46), r=.8, g=0., s=.6, ba=0., pin=True), "lente": dict(c=(96, 124, 112), r=.12, me=.3, g=0., s=.1, ba=0.), "neon": dict(c=(186, 214, 255), r=.4, g=0., s=.1, ba=0.),
    "cobre": dict(c=(186, 98, 48), c2=(160, 80, 38), cm=1.4, cu=.4, cb=.2, r=.32, me=.7, g=.3, s=.9, ba=0., fi=(228, 150, 96)), "loza": dict(c=(122, 62, 40), r=.25, me=.05, g=.2, s=.6, ba=0.), "toro": dict(c=(186, 190, 192), r=.22, me=.75, g=.3, s=.5, ba=0., fi=(226, 228, 230)),
    "arco": dict(c=(214, 232, 255), r=1., g=0., s=0., ba=0.), "arco2": dict(c=(146, 176, 255), r=1., g=0., s=0., ba=0.), "uniforme": tela((118, 120, 112), (92, 97, 86)), "pantalon": tela((104, 106, 98), (82, 86, 76)), "casco_s": _b((112, 114, 106), r=.75, g=.3),
}
ANIMS = FASES


def pixeles(o, F, n, rd, c=.24):
    """Camuflaje de cuadraditos del uniforme de la milicia, en manchas sueltas sobre la cara."""
    w, h, j = F.w * .94, F.h * .94, 0
    for _ in range(n):
        m = rd.choice(("px1", "px1", "px2", "px3")); u, v = round(rd.uniform(-w / 2 + .8, w / 2 - .8) / c) * c, round(rd.uniform(-h / 2 + .3, h / 2 - .3) / c) * c
        for _ in range(5):
            a = min(rd.choice((1, 2, 3)) * c, w * .5); x, y = u + rd.randint(-2, 2) * c, v + rd.randint(-1, 1) * c; x, y = max(-w / 2 + a / 2, min(w / 2 - a / 2, x)), max(-h / 2 + c / 2, min(h / 2 - c / 2, y))
            poli(o, F.q(x, y, .008 + .0016 * (j := j + 1)), [(-a / 2, -c / 2), (a / 2, -c / 2), (a / 2, c / 2), (-a / 2, c / 2)], m)


def losa_en(F, u, v, a, b, m="arena", e=.2, rd=None, n=2, gancho=True, corte=.12):
    """Losa de hormigón colgada, con sus orejas de izaje."""
    F.placa(u, v, a, b, m, e, corte, 0, .06)
    if rd:
        G = Cara(F.o, F(u, v, e), F.ux, F.uy); G.w, G.h = a - .2, b - .2; pixeles(F.o, G, n, rd)
    if gancho:
        [F.manija(u + s * a * .28, v + b * .36, .32) for s in (1, -1)]


def tronera(F, u, v, k=0.):
    """Tronera con su visera."""
    F.placa(u, v, 1.5, .74, "arena_o", .12, .12, k); F.caja(u, v, 1.1, .26, .05, "hueco", k + .12); F.caja(u, v + .27, 1.36, .12, .3, "arena_c", k + .1, .03); F.caja(u, v, .3, .1, .16, "grafito", k + .12)


def contrafuerte(o, y, P, e=.38):
    """Costilla de muralla: perfil P [(x, z)] extruido a lo largo de y."""
    o.loft([[V([x, yy, z]) for x, z in P] for yy in (y + e, y - e)], "arena_c")


def ondas(R, z0, z1, n, e=.07):
    return [(R + e * math.sin(i * math.pi / 2), z0 + (z1 - z0) * i / (n * 4)) for i in range(n * 4 + 1)]


def aislador(o, p, h, r=.16, n=3, eje=Z):
    """Aislador de loza marrón, de poste."""
    p, e = V(p, dtype=float), unir(eje); o.mover(mat(base_z(e), p)); P = [(r * .5, 0)]
    for i in range(n):
        a, d = h * (.08 + .84 * i / n), h * .84 / n; P += [(r * .55, a), (r, a + d * .2), (r * .92, a + d * .45), (r * .55, a + d * .6)]
    o.torno((0, 0, 0), P + [(r * .4, h)], "loza", "z", 10); o.volver()


def base_z(e):
    """Rotación que lleva Z a e."""
    a = V([1, 0, 0]) if abs(e[0]) < .9 else V([0, 1, 0]); x = unir(np.cross(a, e)); return np.column_stack([x, np.cross(e, x), e])


def aro(o, R, r, z, m, n=20, k=8):
    o.torno((0, 0, 0), [(R + r * math.cos(2 * math.pi * i / k), z + r * math.sin(2 * math.pi * i / k)) for i in range(k)], m, "z", n, cerrado=True)


def bobina(o, p, H, R, eje=Z, toro=2.0, r=None, punta=.6, primario=True):
    """Bobina de Tesla: zócalo sobre aisladores, primario en espiral cónica, secundario de cobre y el toro de aluminio arriba. Devuelve la punta."""
    p, e = V(p, dtype=float), unir(eje); o.mover(mat(base_z(e), p)); r = r or R * .55
    o.cil((0, 0, .08), R * 1.9, .16, "grafito", "z", 16, b=.03)
    for g in range(4):
        w = math.pi / 4 + g * math.pi / 2; aislador(o, (R * 1.45 * math.cos(w), R * 1.45 * math.sin(w), .14), .42, R * .32, 2)
    o.cil((0, 0, .6), R * 1.75, .12, "arena_o", "z", 16, b=.03)
    if primario:
        for i in range(4):
            aro(o, R * (1.3 + .17 * i), .05, .76 + .13 * i, "cobre", 20, 5)
        for g in range(3):
            w = g * 2.094 + .5; o.tubo([(R * 1.2 * math.cos(w), R * 1.2 * math.sin(w), .66), (R * 1.9 * math.cos(w), R * 1.9 * math.sin(w), 1.24)], .07, "negro2", 5)
    n = max(6, int((H - 1.0) / .17)); P = [(R * .98, .66)]
    for i in range(n):
        z = .75 + (H - 1.0) * i / n; d = (H - 1.0) / n; P += [(R * .93, z), (R, z + d * .5)]
    o.torno((0, 0, 0), P + [(R * .93, H - .25)], "cobre", "z", 14, tapas=False); [o.torno((0, 0, 0), [(R * .9, z - .07), (R * 1.08, z - .07), (R * 1.08, z + .07), (R * .9, z + .07)], "negro2", "z", 14, cerrado=True) for z in (.75, H - .22)]
    o.cil((0, 0, H - .05), R * .45, .4, "grafito", "z", 10); aro(o, R * toro, r, H + r * .9, "toro", 24, 10); o.cil((0, 0, H + r * .7), R * toro - r * .6, .1, "arena_o", "z", 20); o.cil((0, 0, H + r * 1.2), R * .3, r * 1.4, "grafito", "z", 10)
    if punta:
        z = H + r * 1.8; o.cil((0, 0, z + punta / 2), .06, punta, "cobre", "z", 6); o.torno((0, 0, z + punta), [(.03, -.13), (.13, -.05), (.13, .05), (.03, .13)], "cobre", "z", 8)
    o.volver()
    return p + e * (H + r * 1.8 + punta)


def zigzag(rd, a, b, n, k):
    a, b = V(a, dtype=float), V(b, dtype=float); L = np.linalg.norm(b - a); e = (b - a) / L; B = base_z(e); P = [a]
    for i in range(1, n):
        t = i / n; w = rd.uniform(0, 6.28); P.append(a + (b - a) * (t + rd.uniform(-.25, .25) / n) + (B[:, 0] * math.cos(w) + B[:, 1] * math.sin(w)) * k * L * math.sin(math.pi * min(1, t + .15)))
    return P + [b]


def rayo(o, juego, hueso, golpes, semilla=1, r=.075, ramas=2):
    """Un haz de descargas en su propio juego y hueso, desde el origen: golpes [(desde, hasta)]."""
    rd = random.Random(semilla); o.en(juego, hueso)
    for a, b in golpes:
        L = float(np.linalg.norm(V(b, dtype=float) - V(a, dtype=float))); P = zigzag(rd, a, b, max(5, int(L / .5)), .055); o.tubo(P, r, "arco", 4)
        for _ in range(ramas):
            q = P[rd.randint(1, len(P) - 2)]; d = unir(V(b, dtype=float) - V(a, dtype=float) + V([rd.uniform(-1, 1), rd.uniform(-1, 1), rd.uniform(-1, 1)]) * L * .8); o.tubo(zigzag(rd, q, q + d * L * rd.uniform(.22, .4), 3, .1), r * .6, "arco2", 4)


def corona(R, L, n, semilla, alto=.4):
    """Descargas en abanico desde el toro de una bobina de pie."""
    rd = random.Random(semilla); G = []
    for i in range(n):
        w = 2 * math.pi * (i + rd.uniform(-.25, .25)) / n; a = V([R * math.cos(w), R * math.sin(w), 0]); G.append((a, a + V([math.cos(w + rd.uniform(-.4, .4)), math.sin(w), rd.uniform(alto - .5, alto + .5)]) * L * rd.uniform(.7, 1.1)))
    return G


def chispas(p, f, H, eje="z", giro=137):
    """H: {hueso: cuadros en que salta}. Un cuadro sí y uno no, y girado cada vez (giro=0 si el rayo va a un lugar fijo)."""
    for h, C in H.items():
        si = f in C; p[h] = (rot(eje, giro * f if si else 0), (0, 0, 0), 1. if si else .01)


def alambrado(o, P, h, hilos=3, m="acero", tira=True):
    """Alambrado electrificado: postes con aisladores en los puntos P y los hilos entre uno y otro."""
    P = [V(q, dtype=float) for q in P]
    for q in P:
        o.tubo([q, q + Z * h], .085, "galva", 6); o.cil(tuple(q + Z * .04), .17, .08, "grafito", "z", 8)
        for i in range(hilos):
            aislador(o, q + Z * (h * (.35 + .6 * i / max(1, hilos - 1))) - X * .16, .32, .1, 2, X)
    for i in range(hilos):
        o.tubo([q + Z * (h * (.35 + .6 * i / max(1, hilos - 1))) + X * .13 for q in P], .03, m, 4)


def farol(o, p, k=.8):
    faro(o, p, k)
