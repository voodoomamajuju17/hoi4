"""Portaaviones del Liberculto, el Arca: el que suelta la paloma y espera. Vista desde arriba, la cubierta es una cruz latina: una pista larga y, en el tercio de proa, un crucero (el del
templo) donde esperan los drones. No es un capricho: el travesaño se apoya en dos patines y hace del barco un trimarán que no se mueve ni con mar gruesa. Abajo, las riostras son arcos
ojivales. Nadie a bordo: ni isla, solo el mástil de la familia en un brazo."""
from lib_mar import *

N = Casco([(32, .05, .25, 3.0, .35, 6.0), (28.5, .8, 1.5, 3.0, 1.9, 5.8), (22, 2.4, 3.2, 2.9, 3.4, 5.5), (12, 3.5, 4.2, 2.8, 4.0, 5.4), (-8, 3.7, 4.3, 2.8, 4.1, 5.4), (-24, 3.4, 4.0, 2.8, 3.9, 5.4), (-31, 2.8, 3.5, 2.8, 3.5, 5.4)], 2.8, 44, lanza=2.4, tramo=9)
P_ = Casco([(18.5, .04, .1, 1.3, .1, 2.5), (15, .55, .8, 1.35, .7, 2.5), (8, .95, 1.2, 1.3, 1.1, 2.5), (-6, .95, 1.2, 1.3, 1.1, 2.5), (-12.5, .6, .9, 1.3, .85, 2.5)], 1.7, 24, lanza=-1.6, tramo=5)
XP = 9.6
ZB, ZD = 7.2, 7.8                                                     # vientre y tapa de la cubierta
W, L0, L1 = 5.0, 33.5, -33.5                                          # pista: media manga, proa y popa
TX, T0, T1 = 12.6, 13.6, -1.4                                         # travesaño: media luz, canto de proa y de popa
YC = (T0 + T1) / 2
BAT = Bateria("chica", "chica", "chica_canon", [("A", 5.0, 25.4, 6.7, -58, 1.1), ("B", -5.0, 25.4, 6.7, 58, 1.1), ("C", 5.2, -25.0, 6.7, -125, 1.1), ("D", -5.2, -25.0, 6.7, 125, 1.1), ("E", 12.9, YC + 4.4, 6.7, -80, 1.0), ("F", -12.9, YC + 4.4, 6.7, 80, 1.0)], CIW["eje"], CIW["boca"], amp=30)
SALEN = {"P": (0., 15.6, 6), "Q": (2.2, -6.0, 40), "R": (-2.2, -6.0, 66)}
ELEV = (-8.9, YC - 1.6)
EC = 1.15


def casco(o):
    modelar(o, N, ambar=(1.0,)); blindaje(o, N, [23.0 - 3.1 * k for k in range(18)], 1.06, 1.9, ("casco", "casco", "malva", "casco", "casco2"), e=.07, junta=.035); ancla(o, N, 28.4, 1.5)
    # galería de bocas ojivales bajo la pista: ventilación del hangar
    for k in range(17):
        y = 20.6 - 2.9 * k
        if T1 - 1. < y < T0 + 1.:
            continue
        x = 4.06; o.caja((x - .35, y, 6.3), (.7, 2.86, 1.84), "torre" if k % 4 else "malva"); q = boca(o, (x, y, 5.5), Y, Z, 1.5, 1.5); reja_boca(o, q, 1.5, 1.5, 5)
        o.tubo([(4.1, y + 1.44, 5.6), (W - .1, y + 1.44, ZB - .02)], .1, "gris2", 5)
    for y, x in ((26.0, 2.3), (29.0, 1.5), (-29.6, 3.2)):         # puntales de las puntas
        o.tubo([(x, y, N.cubierta(min(y, 31)) - .1), (x, y, ZB)], .17, "torre", 7); o.tubo([(x, y, N.cubierta(min(y, 31)) + .1), (x * .2, y, ZB)], .08, "gris2", 5)


def patines(o):
    modelar(o, P_, "patin", ambar=(1.0, 1.99)); o.copias["patin"] = [(mat(None, (s * XP, 0, 0)) @ E, igual) for s in (1, -1) for E in (np.eye(4), ESX)]


def arcos(o):
    """Riostras del travesaño: del casco al patín, un arco ojival por cuaderna, y las patas del patín al brazo."""
    o.en("puente", "hull"); k = len(o.partes)
    x0, x1 = 3.9, 8.6; n = 7
    U = np.linspace(0, 1, 2 * n + 1); M = (x0 + x1) / 2; R = (x1 - x0) / 2; O = ojiva(R, 3.0, n + 1)     # (w -> 0, 0 -> h)
    B = [(M + a, 3.4 + b) for a, b in O[::1]] + [(M - a, 3.4 + b) for a, b in O[-2::-1]]                   # de afuera hacia el casco
    for y in (T0 - 1.2, YC + 1.9, YC - 2.2, T1 + 1.2):
        for g, s in ((.34, 1), (-.34, -1)):
            for (xa, za), (xb, zb) in zip(B, B[1:]):
                P = [V([xa, y + g, za]), V([xa, y + g, ZB]), V([xb, y + g, ZB]), V([xb, y + g, zb])]; o.malla(P, [(0, 1, 2, 3)[::-s] if s > 0 else (0, 1, 2, 3)], "torre")
        o.loft([[V([x, y - .34, z]), V([x, y + .34, z])] for x, z in B], "casco2", tapas=False)
        for g in (.35, -.35):
            o.tubo([(x, y + g, z) for x, z in B], .05, "ambar", 4)
        o.caja((XP, y, (2.4 + ZB) / 2), (2.0, .7, ZB - 2.4), "torre"); o.caja((XP + 1.01, y, 4.7), (.05, .4, 3.0), "malva"); o.tubo([(XP + .9, y, 4.6), (TX - .5, y, ZB)], .13, "gris2", 6)
    o.caja((XP, YC, 2.62), (1.5, T0 - T1 - 3.4, .3), "casco2"); 
    for y in np.linspace(T0 - 3, T1 + 3, 4):
        o.cil((XP, y, 2.9), .28, .4, "gris2", "z", 10)
    espejar(o, k)


def losa_c(o, P, juego=None):
    """Tramo convexo de cubierta: canto con chapas y vientre."""
    b = Bloque(o, P, ZB, ZD, 0., "casco2", "vuelo"); n = len(P); o.malla([(x, y, ZB) for x, y in P], [tuple(range(n - 1, -1, -1))], "grafito"); return b


def cubierta(o):
    o.en("puente", "hull"); z = ZD + .012
    A = sim([(3.0, L0), (4.3, 26.0), (W, 18.0), (W, -26.0), (4.2, L1)]); d = losa_c(o, A)
    for i in range(d.n):
        n = max(1, int(d.ancho(i) / 3.2))
        for j in range(n):
            u = (j + .5) / n; p = d.pared(i, u, .5)[0]
            if abs(p[0]) > W - .1 and T1 < p[1] < T0:
                continue
            d.placa(i, u, .5, d.ancho(i) / n * .95, .46, "malva" if j % 5 == 2 else "torre", e=.06)
    for s in (1, -1):
        Q = [(W, T1), (TX - 1.4, T1), (TX, T1 + 1.8), (TX, T0 - 1.8), (TX - 1.4, T0), (W, T0)]; Q = Q if s > 0 else [(-x, y) for x, y in Q[::-1]]; e = losa_c(o, Q)
        for i in range(6):
            if e.ancho(i) < 12 and not (abs(e.b[i][0]) < W + .1 and abs(e.b[(i + 1) % 6][0]) < W + .1):
                n = max(1, int(e.ancho(i) / 2.6)); [e.placa(i, (j + .5) / n, .5, e.ancho(i) / n * .95, .46, "malva" if (i + j) % 4 == 1 else "torre", e=.06) for j in range(n)]
    ribete(o, [(x, y, ZD + .02) for x, y in [*A[:3], (-W, T0), (-TX + 1.4, T0), (-TX, T0 - 1.8), (-TX, T1 + 1.8), (-TX + 1.4, T1), (-W, T1), *A[3:7], (W, T1), (TX - 1.4, T1), (TX, T1 + 1.8), (TX, T0 - 1.8), (TX - 1.4, T0), (W, T0), *A[7:]]], .07, "ambar", True)
    # pintura: la pista, el sol en el cruce y los avisos
    for x in (-3.9, 3.9):
        raya(o, x, -17.0, z, .14, 30.0); raya(o, x, 21.5, z, .14, 13.0)
    for k in range(18):
        y = -31.0 + 3.6 * k
        if not (T1 - .5 < y < T0 + .5 or 25. < y < 30. or -23. < y < -18.):
            raya(o, 0, y, z, .2, 1.9)
    q = piso_q(0, YC, ZD); sol_piso(o, q, 3.1, C=[(x, y) for x, y in ((-11.6, -5.4), (-10.6, -6.6), (10.6, -6.6), (11.6, -5.4), (11.6, 5.4), (10.6, 6.6), (-10.6, 6.6), (-11.6, 5.4))], n=20)
    leyenda(o, piso_q(0, -20.6, ZD), "DIOS PROVEE", .92); leyenda(o, piso_q(0, 27.4, ZD), "§8", 2.0); peligro(o, (0, 32.6, ZD), X, Y, 5.6, .5); peligro(o, (0, -32.6, ZD), X, Y, 7.6, .5)
    no_pisar(o, piso_q(9.0, YC - 4.6, ZD), .55)
    for k in range(4):                                            # cables de frenado
        y = -30.4 + 1.6 * k; o.tubo([(-3.6, y, ZD + .06), (3.6, y, ZD + .06)], .03, "acero", 4)
        for x in (-3.75, 3.75):
            o.caja((x, y, ZD + .06), (.34, .44, .12), "grafito")
    for x, y0, _ in SALEN.values():                               # deflectores de chorro
        o.chapa([(x - 1.15, y0 - 2.0, ZD + .02), (x + 1.15, y0 - 2.0, ZD + .02), (x + 1.15, y0 - 2.5, ZD + .85), (x - 1.15, y0 - 2.5, ZD + .85)], "torre", e=.05, junta=0, ch=.02); raya(o, x, y0 + 5.5, z + .002, .1, 9.0, "aviso")
    for y in (30, 22, 16, -4, -12, -20, -28):
        for s in (1, -1):
            o.caja((s * (W - .22 if y < 20 else 3.5), y, ZD + .05), (.18, .18, .1), "neon" if y in (30, -28) else "luz")
    # balcones de las rotativas
    for n, x, y, zz, g, e in BAT.lista:
        s = 1 if x > 0 else -1; o.cil((x, y, zz - .14), .95, .3, "casco2", "z", 14); o.tubo([(x - s * .3, y, zz - .3), (x - s * 1.5, y, zz - 1.6 if abs(x) < 8 else zz + .4)], .13, "gris2", 6)
    # mástil en el brazo de estribor
    caseta(o, 1.15, YC + 5.4, YC + 1.6, ZD, 1.5, .4, .08, 3, x=10.7); piramide(o, 10.7, YC + 3.5, ZD + 1.5, .95, 1.35, 5.6)
    for s in (1, -1):
        antena(o, 10.7 + s * .8, YC + 1.9, ZD + 1.5, 2.2, "acero", "ambar")
    domo(o, 10.7, YC + 5.0, ZD + 1.5, .3, "torre")
    leyenda_banda(o, N, 25.6, 1.42, "§8", 1.6, g=.13); leyenda_banda(o, N, -20.0, 1.46, "DIOS PROVEE", 1.0, g=.13); emblema_banda(o, N, 18.4, 1.46, 1.0, g=.13)
    p, a, b = V([0, -31.02, 2.2]), -X, Z; q = boca(o, (0, -31.05, .9), -X, Z, 3.6, 4.0); [o.malla([q(-1.4, .5 + .5 * k, .05), q(1.4, .5 + .5 * k, .05), q(1.4, .72 + .5 * k, .08), q(-1.4, .72 + .5 * k, .08)], [(0, 1, 2, 3)], "grafito") for k in range(4)]
    o.tubo([(0, -33.4, ZD), (0, -33.9, ZD + 2.2)], .05, "acero", 5)


def plataforma(o):
    o.en("elevador", "elevador"); x, y = ELEV; o.caja((x, y, ZD - .02), (3.5, 3.8, .12), "casco2"); o.caja((x, y, ZD + .045), (3.3, 3.6, .02), "vuelo"); peligro(o, (x, y - 1.62, ZD + .056), X, Y, 3.2, .26, g=.01); peligro(o, (x, y + 1.62, ZD + .056), X, Y, 3.2, .26, g=.01)


def construir():
    o = Obra(); casco(o); patines(o); arcos(o); cubierta(o); plataforma(o); milei(o); rotativa_naval(o); bandera_lib(o, (0, -33.9, ZD + 2.2), 1.6, .95)
    L = [(s * (6.6 + 2.4 * (k % 2)) , T1 + 2.3 + 2.9 * (k // 2), 0) for s in (1,) for k in range(4)] + [(-6.7, T0 - 2.2, 0), (-9.1, T0 - 2.2, 0), (-11.2, T0 - 4.2, 0), (-6.7, T0 - 5.2, 0), (6.7, T0 - 2.2, 0)] + [(4.0, -10.4 - 2.5 * k, 70) for k in range(4)]
    L = [q for q in L if not (q[0] > 8 and q[1] < T1 + 4)]
    o.copias["avion"] = [(mat(rot("z", g) * EC, (x, y, ZD + .02)), igual) for x, y, g in L] + [(mat(np.eye(3) * EC, (*ELEV, ZD + .07)), lambda h: "elevador")] + [(mat(np.eye(3) * EC, (x, y, ZD + .02)), lambda h, n=n: f"vuelo_{n}") for n, (x, y, _) in SALEN.items()]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = tuple((c, f"muzzle_chica_{n}") for n, c0 in (("A", 8), ("E", 30), ("D", 52), ("B", 72)) for c in range(c0, c0 + 26, 3)) + tuple((c, f"muzzle_sale_{n}") for n, (_, _, c) in SALEN.items())


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, -33.9, ZD + 2.2)), "elevador": ("hull", (*ELEV, ZD)), "radar": ("hull", (10.7, YC + 3.5, ZD + 1.5 + 5.6 * .66))}
    for n, (x, y, _) in SALEN.items():
        H[f"vuelo_{n}"] = ("hull", (x, y, ZD)); H[f"muzzle_sale_{n}"] = ("hull", (x, y - 1.5, ZD + .5))
    BAT.huesos(H)
    return H


def despegue(t, y0):
    """Carrera por la pista, salto y trepada. t en cuadros desde el disparo."""
    if t < 0 or t >= 48:
        return I3, (0, 0, 0), 1.
    if t < 36:
        d = .075 * t * t if t < 18 else 24.3 + 2.7 * (t - 18); u = max(0., y0 + d - L0); k = min(1., u / 14)
        return rot("x", 14 * k), (0, d, .27 * u * k), 1. if t < 34 else .02
    return I3, (0, 0, 0), .02 if t < 39 else min(1., (t - 38) / 7)


def pose(a, f):
    p, t, w = pose_nave(a, f, BAT.torres(), (), ["radar"], ["bandera"], peso=.22)
    u = .5 - .5 * math.cos(w); p["elevador"] = (I3, (0, 0, -2.9 * u * u * (3 - 2 * u)))
    for n, (_, y0, f0) in SALEN.items():
        p[f"vuelo_{n}"] = despegue(f - f0, y0) if a == "attack" else (I3, (0, 0, 0), 1.)
    girar(p, a, f, BAT)
    return p
