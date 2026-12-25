"""Móvil del Liberculto, los Apóstoles: tres motos eléctricas de los talleres de Kiev, con pantalla ojival y dos rotativas chicas cada una. La primera lleva un sidecar, y en el
sidecar va el púlpito: alguien predica por la bocina mientras las otras dos abren camino. Un dron de la Fe vuela adelante y elige a quién convertir."""
from lib_tierra import *
import lib_estilo as _le

MATS = MATS | {k: _le.MATS[k] for k in ("tunica", "traje", "piel")}
ANIMS = FASES
VISTAS = {"tres_cuartos": ((-34, 52, 24), (0, .4, 2.6), 78), "arriba": ((-26, 34, 50), (0, 0, 2), 74), "costado": ((62, 8, 12), (0, .4, 2.8), 80), "atras": ((34, -48, 26), (0, 0, 2.6), 78), "cerca": ((-20, 34, 12), (0, 5, 2.8), 95)}
SITIO = {"1": (-1.0, 5.4), "2": (-5.6, -3.0), "3": (4.9, -4.6)}
RW, WW, YD, YT = 1.32, .84, 3.15, -2.75
ARMA = (1.12, 1.35, 2.62)
LG = 2.5
SC = 2.75                                                             # sidecar: corrido a la derecha
DRON = (.8, 9.6, 7.6)
KD = .85
FLAG = (SC + .75, -2.6, 9.0)


def pantalla(o):
    """El escudo ojival: chapa inclinada con filete de neón, y el sol con la cruz."""
    C = V([0, 2.55, 2.0]); a = -X; b = unir(V([0, -.42, 1.])); w, h = 1.22, 3.1
    M = [(x, 1.0 + z) for x, z in ojiva(w, h - 1.0, 6)]; P = [(-w * .72, 0), (w * .72, 0), *M, *[(-x, z) for x, z in M[-2::-1]]]
    q = lambda u, v, k=0.: C + a * u + b * v + np.cross(a, b) * k
    lamina(o, [q(*p) for p in P], np.cross(a, b), "negro_m", e=.12, ch=.03, dorso="negro2"); o.tubo([q(x, y, .1) for x, y in P[1:]] + [q(*P[0], .1)], .045, "neon", 5)
    f = lambda x, y, k=0.: q(x, 1.18 + y, .13 + k); S = [(x * .86, (y - 1.18) * .9) for x, y in P]; rayos(o, f, S, (0, 0), 20, .62, ancho=.5); emblema(o, f, .6)
    o.chapa([q(-.52, 2.12, .1), q(.52, 2.12, .1), q(.3, 2.66, .1), q(-.3, 2.66, .1)], "vidrio", e=.05, junta=0, ch=.01)


def moto(o):
    """Mitad derecha del cuerpo."""
    o.en("moto", "hull")
    o.losa([(-1.35, .95), (1.35, .95), (1.95, 1.8), (1.45, 2.85), (-1.1, 2.7), (-1.75, 1.75)], 0, .5, "negro_m", ch=.1); o.losa([(-1.05, 1.15), (1.1, 1.15), (1.5, 1.8), (1.1, 2.45), (-.9, 2.35), (-1.3, 1.75)], .48, .66, "violeta", ch=.06)
    F = Cara(o, (.66, .1, 1.78), Y, Z); F.rejilla(-.45, 0, .8, .7, 5); peligro(o, F(.55, -.38, .01), Y, Z, .9, .16); F.tapa(.62, .12, .2)
    # tanque y colín
    o.losa([(-.35, 2.65), (1.6, 2.8), (1.7, 3.15), (.7, 3.35), (-.3, 2.95)], 0, .42, "ambar", ch=.12); o.losa([(-3.7, 3.35), (-2.0, 2.75), (-1.2, 2.75), (-1.5, 3.1), (-2.3, 3.3), (-3.6, 3.75)], 0, .36, "ambar", ch=.08)
    o.caja((.14, -3.72, 3.52), (.26, .06, .12), "neon")
    # horquilla y basculante
    o.tubo([(.6, YD, RW), (.6, 2.75, 2.4), (.45, 2.05, 3.5)], .11, "acero", 7); o.tubo([(.6, YD - .12, RW + .5), (.6, 2.72, 2.45)], .18, "negro2", 8); o.tubo([(.62, YT, RW), (.6, -1.2, 1.7)], .16, "grafito", 7); o.tubo([(.5, YT + .7, 1.8), (.4, -1.5, 2.8)], .1, "ambar", 7)
    o.tubo([(.45, 1.95, 3.5), (.75, 1.2, 3.62), (1.02, .8, 3.55)], .055, "negro2", 6); o.caja((.62, -.2, 1.12), (.6, .5, .1), "grafito", b=.03)
    # pierna de quien maneja
    o.tubo([(.3, -.75, 2.72), (.72, .45, 2.62), (.74, .2, 1.3)], .23, "traje", 8); o.caja((.74, .32, 1.28), (.34, .74, .3), "negro2", b=.06); o.caja((.74, .56, 2.55), (.36, .2, .42), "ambar", b=.05)
    # tiras del Evangelio, atrás, y alforja
    contrato(o, (.44, -2.9, 3.2), .5, 1.55, X, viento=.22); o.caja((.62, -1.85, 2.35), (.5, 1.0, .8), "negro2", b=.07); o.caja((.89, -1.85, 2.4), (.05, .5, .3), "ambar", b=.02)
    o.tubo([(.5, 1.5, 2.4), (ARMA[0], ARMA[1] - .4, ARMA[2] - .2)], .09, "grafito", 6)


def fijo(o):
    o.en("fijo", "hull"); pantalla(o)
    P = [(RW + .3) * V([math.cos(t), math.sin(t)]) for t in np.radians((38, 68, 98, 128))]
    for (ya, za), (yb, zb) in zip(P, P[1:]):
        lamina(o, [(-.5, YD + ya, RW + za), (.5, YD + ya, RW + za), (.5, YD + yb, RW + zb), (-.5, YD + yb, RW + zb)], V([0, ya + yb, za + zb]), "ambar", e=.07, ch=.02)
    P = [(RW + .3) * V([math.cos(t), math.sin(t)]) for t in np.radians((62, 94, 126, 158))]
    for (ya, za), (yb, zb) in zip(P, P[1:]):
        lamina(o, [(-.5, YT + ya, RW + za), (.5, YT + ya, RW + za), (.5, YT + yb, RW + zb), (-.5, YT + yb, RW + zb)], V([0, ya + yb, za + zb]), "negro_m", e=.07, ch=.02)
    o.caja((0, 3.0, 2.78), (.9, .4, .5), "negro2", b=.08); o.cil((0, 3.22, 2.8), .2, .06, "luz", "y", 12); o.torno((0, 3.2, 2.8), [(.21, 0), (.27, .02), (.27, .08), (.21, .1)], "neon", "y", 14, tapas=False)
    o.caja((0, -.95, 2.92), (.8, 1.5, .26), "negro2", b=.09); o.caja((0, -3.1, 3.72), (1.1, 1.1, .08), "grafito", b=.02)
    jinete(o, (0, -.9, .2))


def jinete(o, p):
    """Quien maneja: túnica con capucha, echado sobre el manubrio, el sol en la espalda y los faldones al viento."""
    o.mover(mat(None, p))
    anillos(o, [(2.62, .56, .5, -.05), (3.0, .5, .42, .05), (3.5, .56, .42, .3), (3.95, .7, .42, .55), (4.2, .62, .38, .7), (4.4, .3, .28, .86)], "tunica", 12)
    o.torno((0, .92, 4.18), [(.3, 0), (.46, .28), (.49, .58), (.41, .88), (.2, 1.06), (.02, 1.12)], "tunica", "z", 12); o.torno((0, 1.3, 4.68), [(.29, 0), (.35, .1)], "neon", "y", 10, tapas=False); o.cil((0, 1.33, 4.67), .28, .06, "hueco", "y", 10)
    o.caja((0, 1.42, 4.76), (.44, .1, .13), "vidrio", b=.03); [o.caja((s * .11, 1.48, 4.77), (.13, .04, .06), "neon") for s in (1, -1)]; o.torno((0, 1.34, 4.52), [(.17, 0), (.15, .2), (.1, .24)], "negro2", "y", 9)
    o.caja((0, .0, 2.72), (1.14, 1.0, .16), "negro2", b=.04); o.losa([(-.32, 3.1), (.2, 4.05), (.05, 4.2), (-.55, 3.25)], -.4, .4, "negro2", ch=.05)
    n = unir(V([0, -.95, .6])); f = lambda x, y, k=0.: V([0, -.2, 3.7]) + X * x + unir(V([0, .6, .95])) * y + n * k; o.chapa([f(-.34, -.42), f(.34, -.42), f(.34, .42), f(-.34, .42)], "ambar", e=.07, ch=.03, junta=0); emblema(o, lambda x, y, k=0.: f(x, y, .075 + k), .3, disco=False)
    for s in (1, -1):
        h, m = V([s * .68, .58, 4.02]), V([s * 1.0, 1.72, 3.38]); c = (h + m) / 2 + V([s * .3, -.28, -.42]); o.tubo([h, c, m], .18, "tunica", 7); o.caja(tuple(m), (.26, .3, .26), "negro2", b=.06); o.caja((s * .74, .56, 4.12), (.44, .58, .3), "ambar", b=.09); o.tubo([m - unir(m - c) * .3, m - unir(m - c) * .2], .22, "neon", 7)
        a, b, d = V([s * .1, -.5, 2.95]), V([s * .62, -.35, 2.8]), V([s * .95, -1.75, 2.45]); e = V([s * .32, -1.95, 2.95]); nn = V([0, .3, 1.])
        lamina(o, [a, b, d, e] if s < 0 else [b, a, e, d], nn, "tunica", e=.05, ch=.01, dorso="tunica"); o.tubo([d + Z * .05, e + Z * .05], .035, "neon", 4)
    o.volver()


def llanta_doble(o, juego, hueso, R, W):
    """La otra cara de la llanta: en una moto se ven las dos."""
    o.en(juego, hueso); w = W / 2; P = [(R * .56, .7), (R * .56, .82), (R * .48, .84), (R * .44, .5), (R * .3, .42), (R * .28, .62), (R * .2, .66), (.01, .66)]
    o.torno((0, 0, 0), [(a, -b * w) for a, b in P][::-1], "negro2", "x", 20, tapas=False); o.cil((-.7 * w, 0, 0), R * .19, .12, "ambar", "x", 10, b=.03)
    for k in range(6):
        t = math.pi * k / 3; o.cil((-.62 * w, R * .37 * math.cos(t), R * .37 * math.sin(t)), R * .05, w * .4, "ambar", "x", 6)


def bulto(o):
    """Lo que llevan atrás las dos de los costados: munición y bocina."""
    o.en("bulto", "hull"); o.caja((0, -3.1, 4.05), (1.0, .95, .6), "caja_m", b=.06); [o.caja((s * .28, -3.1, 4.05), (.1, 1.0, .65), "grafito", b=.02) for s in (1, -1)]; bocina(o, (0, -3.0, 4.75), (0, 1, .1), .7); o.tubo([(0, -3.05, 4.3), (0, -3.05, 4.7)], .06, "grafito", 5); antena_l(o, (.4, -3.45, 3.75), 3.2)


def sidecar(o):
    o.en("sidecar", "hull"); x = SC
    E = [(3.3, .25, .5, 1.6, 1.9), (2.4, .8, .95, 1.15, 2.5), (.9, 1.05, 1.15, .95, 2.75), (-1.4, 1.05, 1.15, .95, 2.75), (-2.5, .8, .9, 1.25, 2.6)]
    k0 = len(o.partes)
    for (ya, a0, a1, z0, z1), (yb, b0, b1, w0, w1), m in zip(E, E[1:], ("ambar", "negro_m", "violeta", "negro_m")):
        A = [V([x + s, y, z]) for s, y, z in ((a0, ya, z0), (a1, ya, (z0 + z1) / 2), (a0, ya, z1))]; B = [V([x + s, y, z]) for s, y, z in ((b0, yb, w0), (b1, yb, (w0 + w1) / 2), (b0, yb, w1))]
        for i, mm in ((0, "negro2"), (1, m)):
            o.chapa([B[i], A[i], A[i + 1], B[i + 1]], mm, e=.08, ch=.025, junta=.01)
        for i, mm in ((1, m), (0, "negro2")):
            q = lambda p: V([2 * x - p[0], p[1], p[2]]); o.chapa([q(A[i]), q(B[i]), q(B[i + 1]), q(A[i + 1])], mm, e=.08, ch=.025, junta=.01)
    o.loft([[V([x + s * a, y, z]) for s, a, z in ((0, 0, z0), (1, a0, z0), (1, a1, (z0 + z1) / 2), (1, a0, z1), (-1, a0, z1), (-1, a1, (z0 + z1) / 2), (-1, a0, z0), (0, 0, z0))] for y, a0, a1, z0, z1 in E], "negro2")
    T = Cara(o, (x, 1.7, 2.68), X, V([0, 1, -.17])); T.panel(0, 0, 1.3, 1.1, "ambar", .2, .06)
    for a, b in (((.6, .9, 1.6), (x - 1.0, .9, 1.5)), ((.6, -1.2, 1.6), (x - 1.0, -1.2, 1.5)), ((.45, 1.6, 2.9), (x - .9, 1.5, 2.5))):
        o.tubo([a, b], .11, "grafito", 7)
    # guardabarros de la tercera rueda, el arco ojival y el predicador
    P = [(RW * .86 + .28) * V([math.cos(t), math.sin(t)]) for t in np.radians((25, 60, 95, 130, 160))]
    for (ya, za), (yb, zb) in zip(P, P[1:]):
        lamina(o, [(x + 1.35, -.9 + ya, 1.14 + za), (x + 2.25, -.9 + ya, 1.14 + za), (x + 2.25, -.9 + yb, 1.14 + zb), (x + 1.35, -.9 + yb, 1.14 + zb)], V([0, ya + yb, za + zb]), "ambar", e=.07, ch=.02)
    o.tubo([(x + 1.0, -.9, 1.3), (x + 1.8, -.9, 1.14)], .12, "grafito", 7)
    A = [(sx * a, z) for sx in (1,) for a, z in ojiva(1.0, 2.4, 7)]; A = [(1.0, -2.6), *A, *[(-a, z) for a, z in A[-2::-1]], (-1.0, -2.6)]; o.tubo([(x + a, -1.75, 5.4 + z) for a, z in A], .1, "grafito", 7); o.tubo([(x + a * .9, -1.68, 5.4 + z * .93) for a, z in A[1:-1]], .04, "neon", 5)
    for s in (1, -1):
        bocina(o, (x + s * 1.0, -1.7, 5.6), (s * .5, 1, .05), .72); contrato(o, (x + s * 1.02, -1.75, 4.9), .5, 1.7, X * s, viento=.14)
    o.caja((x, .55, 3.35), (1.7, .16, 1.1), "negro_m", b=.04); F = Cara(o, (x, .64, 3.35), -X, Z); rayos(o, lambda u, v, k=0.: F(u, v, .02 + k), [(-.8, -.5), (.8, -.5), (.8, .5), (-.8, .5)], (0, -.5), 18, .0, ancho=.5)
    o.cil((FLAG[0], FLAG[1], 5.6), .05, 6.9, "acero", "z", 6); o.torno((FLAG[0], FLAG[1], FLAG[2] + .05), [(.08, 0), (.12, .12), (.02, .36)], "bronce", "z", 7)
    o.en("predica", "predica"); creyente(o, "predicador", ((1.0, 1.05, 4.75), (-.62, 1.0, 4.35)), piernas=False, p=(x, -.75, .55)); bocina(o, (x + 1.0, .35, 5.35), (.12, 1, .12), .55)
    campana(o, "campana", "campana", .62)


def construir():
    o = Obra(); moto(o); fijo(o); bulto(o); sidecar(o)
    ruedota(o, "rueda", "eje", RW, WW, llanta="negro2", cubo="ambar", tacos=12, lados=22); ruedota(o, "rueda3", "eje3", RW * .86, .66, llanta="negro2", cubo="ambar", tacos=12, lados=20)
    llanta_doble(o, "rueda", "eje", RW, WW); llanta_doble(o, "rueda3", "eje3", RW * .86, .66)
    rotativa(o, "mini", "hull", "rotor", "rotor", L=LG, R=.2, r=.068); A = dron(o, e=KD); estandarte(o, "bandera", "bandera", 2.4, 1.6, n=14)
    M = {n: mat(None, (*S, 0)) for n, S in SITIO.items()}
    o.copias["moto"] = [(M[n] @ E, suf(n)) for n in SITIO for E in (np.eye(4), ESX)]; o.copias["fijo"] = [(M[n], suf(n)) for n in SITIO]; o.copias["bulto"] = [(M[n], suf(n)) for n in "23"]
    o.copias["sidecar"] = [(M["1"], suf("1"))]; o.copias["predica"] = [(M["1"], igual)]; o.copias["campana"] = [(M["1"] @ mat(None, (SC, -1.75, 7.72)), igual)]; o.copias["bandera"] = [(M["1"] @ mat(None, FLAG), igual)]
    o.copias["rueda"] = [(M[n] @ E @ mat(None, (0, y, RW)), suf(f"{n}{k}")) for n in SITIO for k, y in (("d", YD), ("t", YT)) for E in (np.eye(4),)]; o.copias["rueda3"] = [(M["1"] @ mat(None, (SC + 1.8, -.9, RW * .86)), igual)]
    P = [(n, l, M[n] @ mat(None, (s * ARMA[0], ARMA[1], ARMA[2]))) for n in SITIO for l, s in (("D", 1), ("I", -1)) if not (n == "1" and l == "D")]
    o.copias["mini"] = [(Q, suf(n)) for n, l, Q in P]; o.copias["rotor"] = [(Q, suf(n + l)) for n, l, Q in P]
    o.copias["dron"] = [(mat(None, DRON), igual)]; o.copias["aspa"] = [(mat(None, V(DRON) + V(q)), suf(str(i))) for i, q in enumerate(A)]
    o.libres = {"dron", "aspa"}
    return o


ESCAPES = ()
RAF = {"1": tuple(range(8, 24)) + tuple(range(48, 58)), "2": tuple(range(2, 18)) + tuple(range(36, 50)), "3": tuple(range(20, 36)) + tuple(range(56, 68))}
DISPAROS = tuple(sorted((c, f"boca_{n}{l}") for n, L in RAF.items() for i, l in enumerate("DI") if not (n == "1" and l == "D") for c in L[i::3]))


def huesos():
    H = {}
    for n, S in SITIO.items():
        s = V([*S, 0]); H[f"hull_{n}"] = (None, tuple(s + Z * 2))
        for k, y in (("d", YD), ("t", YT)):
            H[f"eje_{n}{k}"] = (f"hull_{n}", tuple(s + V([0, y, RW])))
        for l, x in (("D", ARMA[0]), ("I", -ARMA[0])):
            if n != "1" or l == "I":
                H[f"rotor_{n}{l}"] = (f"hull_{n}", tuple(s + V([x, *ARMA[1:]]))); H[f"boca_{n}{l}"] = (f"hull_{n}", tuple(s + V([x, ARMA[1] + LG + .4, ARMA[2]])))
    s = V([*SITIO["1"], 0]); H["eje3"] = ("hull_1", tuple(s + V([SC + 1.8, -.9, RW * .86]))); H["predica"] = ("hull_1", tuple(s + V([SC, -.75, 3.2]))); H["campana"] = ("hull_1", tuple(s + V([SC, -1.75, 7.72]))); H["bandera"] = ("hull_1", tuple(s + V(FLAG)))
    H["dron"] = (None, DRON)
    for i, (a, b) in enumerate([(s * KD, t * KD) for s in (1, -1) for t in (1, -1)]):
        H[f"dron_h_{i}"] = ("dron", (DRON[0] + a, DRON[1] + b, DRON[2] + .24 * KD))
    return H


def pose(a, f):
    N = ANIMS[a]; p = {}; u = f / N; W = 2 * math.pi * u; s = math.sin
    for k, n in enumerate(SITIO):
        q, t, w = pose_fac(a, (f + k * N // 3) % N, ANIMS, [], 1.5); G, d = q["hull"][:2]; tira = a == "attack" and f in RAF[n]
        p[f"hull_{n}"] = (G, (d[0], d[1] - .05 * (f % 2) * tira, d[2]))
        for e in ("d", "t"):
            p[f"eje_{n}{e}"] = (rot("x", -120 * u if a == "move" else 0), (0, 0, 0))
        for l in "DI":
            if n != "1" or l == "I":
                p[f"rotor_{n}{l}"] = (rot("y", (900 if l == "D" else -900) * suave(f, RAF[n][0] - 2, RAF[n][-1] + 2) if a == "attack" else 0), (0, 0, 0))
    p["eje3"] = (rot("x", -120 * u if a == "move" else 0), (0, 0, 0)); p["predica"] = (rot("z", 14 * s(W)) @ rot("x", 3 * s(2 * W)), (0, 0, 0)); p["campana"] = (rot("x", {"idle": 5, "move": 12, "attack": 16}[a] * s({"idle": 2, "move": 1, "attack": 3}[a] * W)), (0, 0, 0))
    p["bandera"] = (rot("z", 9 * s(W) + 4 * s(2 * W + 1)) @ rot("x", 3 * s(W)), (0, 0, 0)); p["dron"] = (rot("x", -7 if a == "move" else 2 * s(W)) @ rot("y", 5 * s(W)), (.7 * s(W), .5 * s(2 * W), .35 * s(W + 1)))
    for i in range(4):
        p[f"dron_h_{i}"] = (rot("z", (1 if i in (0, 3) else -1) * 75 * f), (0, 0, 0))
    return p
