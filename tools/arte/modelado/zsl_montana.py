"""Montaña de Nueva Seleucia, los Íbices: tres robots de cuatro patas para los pasos del Zagros, donde no entra una rueda. Uno lleva la ametralladora, otro cuatro tubos
de misiles y el tercero la carga y el enlace. Son hermanos chicos del tanque medio: mismas patas, misma chapa. No tienen cabeza: tienen sensores."""
from zsl_estilo import *

ANIMS = FASES
SITIO = {"1": mat(rot("z", 6), (-3.2, 4.4, 0)), "2": mat(rot("z", -4), (3.6, .6, 0)), "3": mat(rot("z", 3), (-3.0, -5.6, 0))}
CAD, ROD, PIE = (2.55, 4.55), (1.35, 2.75), (2.5, .42)              # (y, z) de la pata delantera; la trasera va corrida
CADT, RODT, PIET = (-2.35, 4.55), (-3.55, 2.75), (-2.4, .42)
XP = 1.42
SEC = [(3.7, ((.5, 4.3), (.8, 4.35), (.9, 4.75), (.8, 5.2), (.6, 5.3))), (2.7, ((.75, 4.0), (1.05, 4.1), (1.15, 4.7), (1.0, 5.5), (.75, 5.65))), (-2.6, ((.75, 4.0), (1.05, 4.1), (1.15, 4.7), (1.0, 5.5), (.75, 5.65))), (-3.5, ((.55, 4.25), (.85, 4.35), (.95, 4.75), (.85, 5.25), (.6, 5.35)))]
CARGA = (0, -.2, 5.72)


def tramo(o, a, b, r0, r1, m, m2="arena_o", R=.36):
    """Tramo de pata entre las articulaciones a y b, en el plano x fijo: disco con tapa, larguero facetado con chapa abulonada por fuera y pistón atrás."""
    a, b = V(a, dtype=float), V(b, dtype=float); d = unir(b - a); L = float(np.linalg.norm(b - a)); n = np.cross(d, X); M = np.column_stack([X, n, d]); M = M if np.linalg.det(M) > 0 else np.column_stack([X, -n, d])
    o.mover(mat(M, a))
    o.cil((0, 0, 0), R, .62, "negro2", "x", 16, b=.04); o.cil((.34, 0, 0), R * .92, .12, m2, "x", 16, b=.04); o.cil((.42, 0, 0), R * .5, .08, "grafito", "x", 8, b=.02); o.cil((-.33, 0, 0), R * .8, .08, m2, "x", 14, b=.03)
    q = lambda k: [V([x * k, y * k, 0]) for x, y in ((.3, -.7), (.42, -.4), (.42, .4), (.3, .7), (-.3, .7), (-.42, .4), (-.42, -.4), (-.3, -.7), (.3, -.7))]
    S = [(R * .55, r0 * .82), (L * .22, r0), (L * .62, (r0 + r1) / 2), (L * .9, r1 * .9)]
    P = [[p * V([.75, 1, 1]) + V([0, 0, z]) for p in q(k)] for z, k in S]
    fuera = np.cross(P[0][1] - P[0][0], P[1][0] - P[0][0]) @ P[0][0] > 0
    o.loft(P if fuera else [r[::-1] for r in P], m)
    F = Cara(o, (.42 * .75 * r0 + .0, 0, L * .45), V([0, 1, 0]), V([0, 0, 1])); F.panel(0, 0, r0 * .66, L * .42, m2, .08, .06, "grafito"); o.tubo([(0, r0 * .75, L * .12), (0, r0 * .78, L * .5)], .1, "negro2", 7); o.tubo([(0, r0 * .78, L * .46), (0, r1 * .62, L * .88)], .06, "piston", 6)
    o.volver()


def pie(o, y, z):
    o.cil((XP, y, z), .24, .56, "negro2", "x", 12, b=.03); o.caja((XP, y + .06, .28), (.62, .9, .36), "arena_o", b=.1, afina=(.7, .62)); o.caja((XP, y + .06, .07), (.74, 1.06, .14), "goma", b=.04); [o.caja((XP, y + .06 + d, .14), (.5, .1, .12), "grafito", b=.02) for d in (-.42, .54)]


def cuerpo(o):
    o.en("cuerpo", "cuerpo")
    pt = carroceria(o, SEC, ["arena_o", "arena_o", "arena", ("arena_c", "arena", "arena_c")], ("arena", "arena_o", "arena"), base="arena_o", e=.05, ch=.022, junta=.013)
    f = lambda i, j: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), .05)
    F = f(1, 3); F.sello(.0, 0, 1.5, .66, .25, .12); F.rejilla(-1.75, 0, 1.2, .56, 4); F.panel(1.7, 0, 1.3, .62, "arena_o", .1); F.cierre(1.7, 0, .12)
    F = f(1, 2); F.caja(0, 0, 2.6, .2, .05, "grafito", 0, .02); F.fila(-2.3, 0, 2.3, 0, 7)
    # caderas: soporte y tapa
    for y, z in (CAD, CADT):
        o.caja((1.1, y, z), (.5, 1.05, .95), "grafito", b=.1); o.tubo([(.95, y - .5, 5.1), (1.3, y - .62, 4.9), (1.5, y - .3, 4.2), (1.5, y - .55, 3.6)], .06, "negro2", 6)
    # riel de carga
    o.caja((.78, -.1, 5.72), (.14, 5.0, .1), "grafito", b=.02); o.tubo([(.55, 3.62, 5.32), (.55, 3.95, 5.6), (0, 3.95, 5.6)], .045, "grafito", 5)


def cuerpo_c(o):
    o.en("centro", "cuerpo")
    # frente: placa de sensores, no una cara
    F = Cara(o, (0, 3.75, 4.8), -X, Z); F.placa(0, 0, 1.3, .82, "arena_o", .14, .18); F.placa(0, .14, 1.16, .2, "negro2", .03, .04, .13); F.cil(-.36, .14, .07, .03, "lente", .16, 10); F.placa(.3, -.2, .42, .3, "grafito", .1, .05, .13); F.cil(.3, -.2, .1, .03, "vidrio", .23, 10); F.caja(-.3, -.22, .5, .06, .03, "grafito", .14, .01); F.caja(-.3, -.12, .5, .06, .03, "grafito", .14, .01); o.cil((.0, 3.55, 5.5), .2, .16, "grafito", "z", 12, b=.03)
    F = Cara(o, (0, -3.55, 4.8), X, Z); F.rejilla(0, 0, 1.2, .8, 5); [F.caja(s * .72, .1, .1, .24, .06, "roja", 0, .01) for s in (1, -1)]; o.caja((0, 0, 3.95), (1.3, 5.6, .3), "negro2", b=.06)
    T = Cara(o, (0, 0, 5.66), X, Y); [T.caja(0, y, 1.7, .16, .1, "grafito", 0, .02) for y in (-2.2, -.9, .7, 2.1)]


def cargas(o):
    # 1: ametralladora a distancia; 2: cuatro tubos; 3: cajas, bidones y antena plana
    estacion(o, "arma", "arma", L=3.0, r=.085, humo=False)
    o.en("lanza", "lanza"); o.cil((0, 0, .1), .8, .2, "grafito", "z", 18, b=.03); [o.losa([(-.45, .2), (.45, .2), (.3, 1.15), (-.3, 1.15)], s * .95 - .07, s * .95 + .07, "arena_o", ch=.02) for s in (1, -1)]
    o.mover(mat(rot("x", 16), (0, 0, 1.0))); tubos(o, (0, .15, .1), .33, 3.6, 2, 2, "arena", .72, "arena_c"); o.volver(); visor(o, (0, -1.0, .2), .6)
    o.en("bulto", "cuerpo")
    o.caja((0, 1.15, 6.2), (1.7, 1.5, .9), "caja_m", b=.07); [o.caja((0, 1.15 + d, 6.2), (1.76, .12, .95), "grafito", b=.02) for d in (-.45, .45)]; F = Cara(o, (.86, 1.15, 6.25), Y, Z); F.cierre(0, .1, .0)
    rollo(o, (0, -.3, 6.05), 1.9, .3); rollo(o, (0, -.3, 6.55), 1.6, .22); [bidon(o, (x, -1.45, 5.78), g=0) for x in (-.55, 0, .55)]
    o.cil((0, -2.5, 6.4), .12, 1.4, "grafito", "z", 8); K = Cara(o, (0, -2.45, 7.2), -X, V([0, -.8, 1])); K.placa(0, 0, 1.5, 1.1, "arena_o", .1, .2); K.placa(0, 0, 1.3, .9, "negro2", .02, .15, .1); antena_l(o, (.7, -2.7, 5.7), 3.6)


def patas(o):
    for n, cad, rod, pi, i in (("d", CAD, ROD, PIE, 0), ("t", CADT, RODT, PIET, 1)):
        o.en("muslo_" + n, "muslo_" + n); tramo(o, (XP, *cad), (XP, *rod), .82, .6, "arena"); o.en("tibia_" + n, "tibia_" + n); tramo(o, (XP, *rod), (XP, *pi), .56, .38, "arena_c", "arena_o", .29); pie(o, *pi)


def construir():
    o = Obra()
    cuerpo(o); cuerpo_c(o); cargas(o); patas(o)
    for j in ("cuerpo", "centro", "muslo_d", "muslo_t", "tibia_d", "tibia_t"):
        o.copias[j] = []
    for n, M in SITIO.items():
        o.copias["cuerpo"] += [(M, suf(n)), (M @ ESX, suf(n))]; o.copias["centro"].append((M, suf(n)))
        for j in ("muslo_d", "muslo_t", "tibia_d", "tibia_t"):
            o.copias[j] += [(M, suf(n + "D")), (M @ ESX, suf(n + "I"))]
    o.copias["arma"] = [(SITIO["1"] @ mat(None, CARGA), igual)]; o.copias["lanza"] = [(SITIO["2"] @ mat(None, CARGA), igual)]; o.copias["bulto"] = [(SITIO["3"], suf("3"))]
    return o


ESCAPES = ()
TIROS = tuple(range(12, 30, 3)) + tuple(range(42, 57, 3))
MISILES = (26, 52)
DISPAROS = tuple(sorted([(c, "muzzle_arma") for c in TIROS] + [(c, "muzzle_lanza") for c in MISILES]))


def huesos():
    H = {}; q = lambda M, p: tuple((M @ V([*p, 1]))[:3])
    for n, M in SITIO.items():
        H[f"cuerpo_{n}"] = (None, q(M, (0, 0, 4.6)))
        for l in "DI":
            for k, cad, rod in (("d", CAD, ROD), ("t", CADT, RODT)):
                H[f"muslo_{k}_{n}{l}"] = (f"cuerpo_{n}", q(M, (lado(l) * XP, *cad))); H[f"tibia_{k}_{n}{l}"] = (f"muslo_{k}_{n}{l}", q(M, (lado(l) * XP, *rod)))
    H["arma"] = ("cuerpo_1", q(SITIO["1"], CARGA)); H["muzzle_arma"] = ("arma", q(SITIO["1"], V(CARGA) + V([0, 3.4, 1.0]))); H["lanza"] = ("cuerpo_2", q(SITIO["2"], CARGA)); H["muzzle_lanza"] = ("lanza", q(SITIO["2"], V(CARGA) + V([0, 2.1, 1.7])))
    return H


def pose(a, f):
    N = ANIMS[a]; p = {}
    for k, (n, M) in enumerate(SITIO.items()):
        B = M[:3, :3]; t = ((f + k * N // 3) % N) / N; w = 2 * math.pi * t; s = math.sin
        if a == "idle":
            ang, dz, dy = .8 * s(w), .05 * s(2 * w) - .05, 0.
        elif a == "move":
            ang, dz, dy = 1.2 * s(2 * w), .07 * s(2 * w + .6) - .1, 0.
        else:
            g = max((golpe(f, c, 1.2, 8) for c in (TIROS if n == "1" else MISILES if n == "2" else ())), default=0); ang, dz, dy = (.5 if n == "1" else 1.8) * g, -.28 * (suave(f, 0, 9) - suave(f, 60, 71)), -(.05 if n == "1" else .16) * g
        p[f"cuerpo_{n}"] = (B @ rot("x", ang) @ B.T, tuple(B @ V([0, dy, dz])))
        for l in "DI":
            for j, cad, rod, pi, fase in (("d", CAD, ROD, PIE, 0.), ("t", CADT, RODT, PIET, .5)):
                y, z = paso(t, fase + (.5 if l == "I" else 0), 1.7, .75) if a == "move" else (0., 0.)
                m, b = doblar(cad, rod, pi, y, z, CODO[j], (0, 4.6), ang, (dy, dz)); p[f"muslo_{j}_{n}{l}"] = (B @ rot("x", m) @ B.T, (0, 0, 0)); p[f"tibia_{j}_{n}{l}"] = (B @ rot("x", b) @ B.T, (0, 0, 0))
    B1, B2 = SITIO["1"][:3, :3], SITIO["2"][:3, :3]; t = f / N; w = 2 * math.pi * t
    p["arma"] = (rot("z", 20 * math.sin(w)) if a == "idle" else I3, (0, 0, 0)); p["lanza"] = (rot("z", -14 * math.sin(w)) if a == "idle" else I3, (0, 0, 0))
    if a == "attack":
        G = rot("z", 26 * suave(f, 0, 9) - 46 * suave(f, 30, 40) + 20 * suave(f, 58, 71)); p["arma"] = (G, tuple(G @ B1 @ V([0, rafaga(f, TIROS, .1), 0]))); G = rot("z", -18 * suave(f, 0, 12) + 18 * suave(f, 60, 71)); p["lanza"] = (G, (0, 0, 0))
    return p


def _codo(cad, rod, pi):
    """Signo con el que `doblar` deja la pata quieta cuando el pie no se mueve."""
    return min((1, -1), key=lambda c: sum(abs(x) for x in doblar(cad, rod, pi, 0, 0, c)))


CODO = {"d": _codo(CAD, ROD, PIE), "t": _codo(CADT, RODT, PIET)}
