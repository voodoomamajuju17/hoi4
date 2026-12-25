"""Fortaleza del Liberculto, la Catedral: el Santo Mercado sobre orugas. Casco negro de crucero terrestre y, encima, una nave gótica de chapa: arbotantes que son jaula contra cohetes,
tejas que son blindaje reactivo, un rosetón encendido y dos campanarios que se oyen a treinta kilómetros. El órgano del fondo son dieciocho tubos de cohetes. Adelante y atrás,
las rotativas más grandes que se fundieron en Kiev. Escala: 1,5 unidades por metro."""
from lib_tierra import *
from comun import Bateria, torreta

ANIMS = FASES
MATS = MATS | {"vela": dict(c=(255, 170, 58), r=.35, g=0., s=0., ba=0.)}   # vidrio con luz de adentro
VISTAS = {"tres_cuartos": ((-66, 84, 34), (0, 1.8, 13.6), 104), "arriba": ((-50, 58, 84), (0, 1, 10), 98), "costado": ((112, 10, 20), (0, 1.8, 14), 100), "atras": ((62, -82, 42), (0, 0, 12.8), 102), "cerca": ((-34, 58, 26), (0, 3, 13.5), 120)}
OR = Oruga(2.0, 5, 8, 4.0)
CARROS = {n: (np.eye(4) if n[1] == "D" else ESX) @ mat(None, (8.1, y, 0)) for n, y in (("FD", 9.2), ("FI", 9.2), ("TD", -7.6), ("TI", -7.6))}
_h = ((6.2, 4.9), (10.8, 5.0), (11.2, 5.9), (10.1, 8.0), (9.1, 8.4))
CAS = [(21.4, ((4.6, 4.3), (6.6, 4.4), (6.9, 5.0), (6.4, 5.7), (5.6, 5.9))), (16.6, ((6.2, 4.9), (10.4, 5.0), (10.8, 5.9), (9.8, 7.8), (8.8, 8.2))), (11.6, _h), (5.8, _h), (0., _h), (-5.8, _h), (-11.6, _h), (-17.6, _h), (-19.4, ((5.8, 4.9), (10.2, 5.0), (10.5, 5.9), (9.6, 7.7), (8.7, 8.1)))]
CUB = 8.45
NAVE = (4.0, -8.0)                                                     # nave: de y a y
XN, XA, ZA, ZN, ZC = 3.9, 7.0, 11.9, 17.2, 20.6                        # muro alto, muro bajo, tope del muro bajo, tope del muro alto, cumbrera
TRAMOS = (-.05, -2.35, -4.65, -6.95)                                   # centro de cada tramo; ancho 2,3
PILAS = (-1.2, -3.5, -5.8, -8.1)
CTO = (5.95, 3.3)                                                      # campanario derecho
ZT, ZB = 18.0, 21.4                                                    # piso y techo de las campanas
GRANDES = {"A": (0, 12.6, CUB, 0, 1.), "C": (0, -15.7, CUB, 180, .88)}
CUNA, SEP, LG = (0, 1.5, 1.75), 1.35, 8.2
CHICAS = Bateria("chica", "chica", "chica_canon", [("1", 7.3, 7.6, CUB, -40, 1.12), ("2", -7.3, 7.6, CUB, 40, 1.12), ("3", 7.2, -10.6, CUB, -120, 1.12), ("4", -7.2, -10.6, CUB, 120, 1.12)], (0, 1.05, .54), (0, 4.6, .54), .35, 16)
ORG = (0, -9.9, CUB)
DRON, KD, FLAG = (7.4, -17.2, 9.35), 1.3, (0, -7.6, 26.6)


def gloria(o, F, u, v, w, h, m="vela", marco="arena_c", e=.12):
    """Ventanal encendido con parteluz y travesaños."""
    ventanal(o, F(u, v - h / 2), F.ux, F.uy, w, h, m, marco, e=e); k = e + .05
    o.tubo([F(u, v - h / 2 + .1, k), F(u, v + h * .42, k)], w * .05, "negro2", 4); [o.tubo([F(u - w * .36, v - h / 2 + h * t, k), F(u + w * .36, v - h / 2 + h * t, k)], w * .035, "negro2", 4) for t in (.24, .46, .66)]


def pinaculo(o, p, r, h, m="bronce"):
    o.torno(p, [(r, 0), (r * 1.15, r * .3), (r * .7, r * .6), (r * .12, h), (.01, h + .05)], m, "z", 6)


def casco(o):
    o.en("casco", "hull")
    pt = carroceria(o, CAS, ["arena_o", "arena_o", ("arena", "arena", "violeta", "arena", "violeta", "arena", "arena", "arena"), "arena"], (None, "arena", *["arena"] * 6), base="negro2", e=.12, ch=.05, junta=.025); f = lambda i, j, k=.12: Cara.entre(o, pt(i + 1, j), pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), k)
    o.tubo([pt(i, 4) + V([.16, 0, .06]) for i in range(1, 8)], .09, "neon", 5); o.tubo([pt(i, 3) + V([.1, 0, 0]) for i in range(8)], .1, "bronce", 5)
    for i in (1, 3, 5, 6):
        F = f(i, 3); ladrillos(F, F.w * .86, 1.7, 5 if i > 1 else 4, 2, lambda a, b, i=i: mezcla(a, b, i), .26)
    for i in (2, 4):                                                   # bocas de fuego ojivales
        F = f(i, 3)
        for u in (-1.75, 0, 1.75):
            ventanal(o, F(u, -.95), F.ux, F.uy, 1.35, 1.95, "hueco", "ambar", e=.14); c = F(u, -.2, .1); o.tubo([c, c + V([2.0, .3 * u, -.1])], .15, "tubo", 8); o.cil(tuple(c + V([1.1, .16 * u, -.05])), .22, .5, "negro2", "x", 9)
    for y0 in (9.2, -7.6):                                             # faldones: la arcada
        for k in range(4):
            F = Cara(o, (10.4, y0 + (k - 1.5) * 3.1, 3.8), Y, Z); F.placa(0, 0, 2.95, 2.5, "arena", .24, .14)
            if k in (0, 3):
                ladrillos(F, 2.6, 2.1, 3, 2, lambda a, b, k=k: mezcla(a, b, k + int(y0)), .2, .24)
            else:
                G = F.sobre(.24); G.placa(0, 0, 2.6, 2.2, "violeta", .06, .12); ventanal(o, G(0, -.95, .06), G.ux, G.uy, 1.7, 1.95, "arena_o", "ambar", e=.08)
        o.tubo([(10.6, y0 - 6.2, 5.0), (10.6, y0 + 6.2, 5.0)], .09, "neon", 5); peligro(o, (10.68, y0, 2.72), Y, Z, 12.2, .34)
    escalera(o, (10.9, .8, 1.4), (11.1, .8, 5.0), (0, 1, 0), "grafito", .9, .45); o.caja((10.4, .8, 1.4), (1.2, 1.6, .12), "grafito", b=.03)
    for a, b in ((16.0, 10.2), (5.2, 1.4), (-13.4, -18.4)):
        baranda(o, [(8.75, a, CUB), (8.75, b, CUB)], "grafito", .75, 1.4, .03)
    [contrato(o, (11.25, y, 5.85), 1.1, 2.6, X, viento=.1) for y in (2.4, -1.0)]
    # nave baja: muro con bocas de fuego y techo a un agua
    y0, y1 = NAVE; ym, L = (1.2 + y1) / 2, 1.2 - y1; o.caja(((XN + XA) / 2, ym, (CUB + ZA) / 2), (XA - XN, L, ZA - CUB), "negro2"); T = Cara.entre(o, (XA + .15, y1, ZA - .05), (XA + .15, 1.2, ZA - .05), (XN, 1.2, ZA + 1.5), (XN, y1, ZA + 1.5), 0.); T.placa(0, 0, T.w, T.h, "arena", .1, .05); ladrillos(T, T.w * .97, T.h * .86, 8, 3, lambda a, b: mezcla(a, b, 1), .2, .1)
    for i, y in enumerate(TRAMOS):
        F = Cara(o, (XA, y, (CUB + ZA) / 2), Y, Z); F.placa(0, 0, 2.26, ZA - CUB, "violeta" if i % 2 else "arena", .08, .06); ventanal(o, F(0, -1.3, .08), F.ux, F.uy, 1.3, 2.6, "hueco", "ambar", e=.14); c = F(0, -.5, .1); o.tubo([c, c + V([1.9, 0, -.05])], .12, "tubo", 8); o.tubo([c + X * .2, c + X * .9], .2, "negro2", 9); o.caja(tuple(c + V([.1, -.3, -.15])), (.5, .3, .5), "caja_m", b=.03)
        G = Cara(o, (XN, y, (ZA + 1.4 + ZN) / 2), Y, Z); G.placa(0, 0, 2.26, ZN - ZA - 1.4, "arena", .08, .05); gloria(o, G.sobre(.08), 0, 0, 1.5, 3.3, marco="ambar")
    # arbotantes: pila, pináculo y dos arcos
    for y in PILAS:
        o.caja((XA + .35, y, 10.9), (.95, .62, 5.0), "arena_c", b=.07); o.caja((XA + .4, y, 13.45), (1.1, .76, .22), "ambar", b=.04); pinaculo(o, (XA + .4, y, 13.55), .4, 1.9); o.caja((XN + .1, y, 14.9), (.34, .5, 4.6), "arena_c", b=.05); pinaculo(o, (XN + .1, y, 17.2), .3, 1.5)
        for za, zb, r in ((12.9, 16.3, .24), (11.9, 14.4, .17)):
            o.tubo([(XA + .3 - (XA + .1 - XN) * t, y, za + (zb - za) * math.sin(t * math.pi / 2)) for t in np.linspace(0, 1, 6)], r, "arena_c" if r > .2 else "grafito", 6)
    # techo de la nave: tejas reactivas
    R = Cara.entre(o, (XN + .5, y1 - .3, ZN - .1), (XN + .5, y0, ZN - .1), (0, y0, ZC), (0, y1 - .3, ZC), 0.); R.placa(0, 0, R.w, R.h, "arena", .1, .02); ladrillos(R, R.w * .97, R.h * .9, 10, 4, lambda a, b: mezcla(a, b, 2), .22, .1); o.tubo([(XN + .55, y1 - .3, ZN - .05), (XN + .55, 1.4, ZN - .05)], .1, "bronce", 6)
    # campanario
    x, y = CTO; h = 1.75; o.caja((x, y, (CUB + ZT) / 2), (2 * h, 2 * h, ZT - CUB), "negro2")
    for c, n, d in (((x, y + h), -X, 1), ((x + h, y), Y, 2), ((x, y - h), X, 3), ((x - h, y), -Y, 4)):
        for z0, z1, m in ((CUB, 12.6, "arena"), (12.6, ZT, "arena")):
            F = Cara(o, (c[0], c[1], (z0 + z1) / 2), n, Z); F.placa(0, 0, 2 * h, z1 - z0, m, .1, .08)
            if z0 == CUB:
                if d != 4:
                    ladrillos(F, 3.0, 3.0, 3, 3, lambda a, b, d=d: mezcla(a, b, d), .22, .1)
            elif d in (1, 2, 3):
                gloria(o, F.sobre(.1), 0, -.35, 1.5, 4.0, marco="ambar")
        F = Cara(o, (c[0], c[1], (ZT + ZB) / 2), n, Z); A = [(1.15, -1.7), *[(a, .1 + z) for a, z in ojiva(1.15, 1.35, 6)]]; A = [*A, *[(-a, z) for a, z in A[-2::-1]]]; o.tubo([F(a, z, -.1) for a, z in A], .16, "ambar", 6); o.tubo([F(a * .84, z - .05, .02) for a, z in A], .05, "neon", 5)
    for sx in (1, -1):
        for sy in (1, -1):
            o.caja((x + sx * 1.6, y + sy * 1.6, (CUB + ZB) / 2), (.55, .55, ZB - CUB), "arena_c", b=.07); pinaculo(o, (x + sx * 1.6, y + sy * 1.6, ZB + .3), .34, 1.9)
    for z, w, m in ((12.6, 3.9, "bronce"), (ZT, 4.0, "bronce"), (ZB, 4.1, "ambar")):
        o.caja((x, y, z), (w, w, .3), m, b=.06)
    o.caja((x, y, ZT + .17), (3.7, 3.7, .1), "arena_o")
    z = ZB + .15; o.torno((x, y, z), [(1.75, 0), (1.7, .2), (.95, 2.6), (.14, 6.4), (.01, 6.5)], "arena", "z", 8)
    for g in range(8):
        c, s = math.cos(math.pi * g / 4), math.sin(math.pi * g / 4); o.tubo([(x + 1.74 * c, y + 1.74 * s, z + .2), (x + .98 * c, y + .98 * s, z + 2.6), (x + .16 * c, y + .16 * s, z + 6.3)], .07, "bronce", 5)
    o.torno((x, y, z + 6.3), [(.05, 0), (.28, .25), (.05, .5)], "bronce", "z", 8); o.tubo([(x, y, z + 6.7), (x, y, z + 8.6)], .1, "bronce", 6); o.tubo([(x - .6, y, z + 7.9), (x + .6, y, z + 7.9)], .1, "bronce", 6)
    [bocina(o, (x + a, y + 1.95, 17.2), (b, 1, -.12), 1.25) for a, b in ((.85, .3), (-.85, -.05))]; contrato(o, (x + 1.2, y + 1.98, 12.4), .7, 3.2, Y, viento=.12); contrato(o, (x - 1.2, y + 1.98, 12.4), .7, 2.7, Y, viento=.1)
    o.tubo([(x + 1.9, y + 1.9, 12.8), (x + 1.9, y + 1.9, ZT)], .06, "neon", 5)
    # órgano: nueve tubos por lado del eje, en dos filas
    for j, yy in enumerate((ORG[1] + .5, ORG[1] - .55)):
        for i in range(5):
            if i or not j:
                xx = i * 1.0 + (.5 if j else 0) - (0 if not j else .5) if not j else i * 1.0 - .5
                H = (18.6, 17.4, 16.0, 14.9, 16.6)[i] - .7 * j
                if i or not j:
                    o.torno((xx, yy, 10.2), [(.44, 0), (.44, H - 10.2), (.36, H - 10.2), (.36, H - 10.8)], ("bronce", "ambar")[(i + j) % 2], "z", 14, tapas=False); o.cil((xx, yy, H - .6), .36, .06, "hueco", "z", 12); o.torno((xx, yy, H - .6), [(.26, 0), (.2, .3), (.02, .55)], "violeta", "z", 10); [o.torno((xx, yy, z), [(.44, 0), (.5, .03), (.5, .25), (.44, .28)], "negro2", "z", 14, tapas=False) for z in (11.4, H - .5)]
    F = Cara(o, (2.4, ORG[1] - 1.3, 9.35), X, Z); F.panel(0, 0, 4.2, 1.5, "violeta", .2, .1)
    faro(o, (5.6, 21.4, 5.2), 1.1); lanzahumo(o, (8.2, 15.6, CUB), -45, 5, True, .9); o.caja((9.4, -19.6, 6.6), (.6, .14, .5), "roja", b=.03)
    # arado en V
    S = [(0, .7), (.35, 1.9), (.2, 3.2), (-.25, 4.4)]
    for (d0, z0), (d1, z1) in zip(S, S[1:]):
        P = [(0, 25.2 + d0, z0), (10.6, 21.9 + d0, z0), (10.6, 21.9 + d1, z1), (0, 25.2 + d1, z1)]; lamina(o, P, V([.3, 1, .2]), "arena", e=.24, ch=.02)
    a = unir(V([-10.6, 3.3, 0])); b = unir(V([0, -.45, 1.2])); peligro(o, V([5.3, 23.55 + .22, 3.8]), a, b, 10.7, .8, g=.03); o.tubo([(0, 25.2, .62), (10.7, 21.9, .62)], .26, "acero", 6); o.tubo([(5.2, 20.6, 4.0), (6.0, 23.0, 2.8)], .42, "arena_o", 8); o.tubo([(2.4, 21.0, 4.2), (2.6, 24.0, 3.2)], .34, "arena_o", 8)
    o.tubo([(0, 24.9, 4.5), (10.6, 21.6, 4.5)], .07, "neon", 5)


def medio(o):
    o.en("medio", "hull")
    o.loft([[V([x, y, z]) for x, z in ((0, z0), (4.4, z0), (5.9, z0 + 1.2), (5.9, 5.1), (-5.9, 5.1), (-5.9, z0 + 1.2), (-4.4, z0), (0, z0))] for y, z0 in ((20.2, 3.2), (17.0, 1.5), (-16.5, 1.5), (-19.0, 3.0))], "negro2")
    for y in (9.2, -7.6):
        [o.cil((0, y + d, 2.2), .55, 14.0, "grafito", "x", 12) for d in (-3.4, 3.4)]
    F = Cara.entre(o, (6.6, 21.4, 5.9), (-6.6, 21.4, 5.9), (-8.8, 16.6, 8.2), (8.8, 16.6, 8.2), .0); F.placa(0, 0, 14.6, 5.1, "arena", .12, .8); G = F.sobre(.12); sol_en(G, 0, -.1, 1.75, [(-6.4, -2.3), (6.4, -2.3), (6.9, 2.3), (-6.9, 2.3)], 32)
    F = Cara(o, (0, 21.5, 5.1), -X, Z); F.placa(0, 0, 12.4, 1.2, "arena_o", .1, .2); rotulo(o, F.q(0, 0, .12), "§33", .8, "neon_p")
    # cubierta, barbetas
    o.caja((0, -1.2, CUB - .12), (18.2, 35.6, .2), "arena_o"); T = Cara(o, (0, 0, CUB), X, Y); T.cil(0, 12.6, 3.7, .2, "arena_c", 0, 30, .04); T.cil(0, -15.7, 3.4, .2, "arena_c", 0, 30, .04); [T.escotilla(s * 6.6, 12.6, .7) for s in (1, -1)]; [T.panel(s * 5.6, 16.0, 2.2, 1.1, "violeta", .2) for s in (1, -1)]
    # nave: cuerpo, remates de adelante y de atrás
    y0, y1 = NAVE; ym = (y0 + y1) / 2; o.caja((0, ym, (CUB + ZN) / 2), (2 * XN, y0 - y1, ZN - CUB), "negro2"); o.loft([[V([XN + .4, y, ZN - .2]), V([0, y, ZC - .1]), V([-XN - .4, y, ZN - .2]), V([XN + .4, y, ZN - .2])] for y in (y1 - .1, y0)][::-1], "negro2")
    o.tubo([(0, y0 + .2, ZC + .1), (0, y1 - .4, ZC + .1)], .16, "bronce", 7); o.tubo([(0, y0 + .2, ZC + .32), (0, y1 - .4, ZC + .32)], .06, "neon", 5); [pinaculo(o, (0, y, ZC + .15), .22, 1.2) for y in np.linspace(y0 - 1.5, y1 + 1.6, 6)]
    # fachada: hastial, rosetón encendido y portal
    yf = y0 + .02; P = [(-XN, CUB), (XN, CUB), (XN, ZN), (XN + .3, ZN), (0, ZC + .9), (-XN - .3, ZN), (-XN, ZN)]
    F = Cara(o, (0, yf, 0), -X, Z); o.chapa([F(-XN, CUB), F(XN, CUB), F(XN, ZN), F(-XN, ZN)], "arena", e=.16, ch=.06, junta=0); lamina(o, [F(-XN - .5, ZN, .1), F(XN + .5, ZN, .1), F(0, ZC + 1.2, .1)], Y, "arena", e=.18)
    G = F.sobre(.16); zr, R = 15.6, 2.45; f = lambda x, y, k=0.: G(x, zr + y, .02 + k); D = np.linspace(0, 2 * math.pi, 32, endpoint=False)
    o.malla([f(R * math.cos(t), R * math.sin(t)) for t in D], [tuple(range(32))], "vela"); [o.tubo([f(r * math.cos(t), r * math.sin(t), .1) for t in np.linspace(0, 2 * math.pi, 33)], w, m, 5) for r, w, m in ((R, .2, "ambar"), (R * 1.09, .06, "neon"), (R * .46, .09, "negro2"), (R * .8, .06, "negro2"))]
    for i in range(16):
        t = 2 * math.pi * i / 16; c, s = math.cos(t), math.sin(t); o.tubo([f(R * .46 * c, R * .46 * s, .08), f(R * .98 * c, R * .98 * s, .08)], .06, "negro2", 4)
    o.malla([f(R * .44 * math.cos(t), R * .44 * math.sin(t), .05) for t in D], [tuple(range(32))], "tinta"); emblema(o, lambda x, y, k=0.: f(x, y, .08 + k), R * .4)
    ventanal(o, G(0, CUB + .05), G.ux, G.uy, 3.6, 4.4, "arena_o", "ambar", e=.3); ventanal(o, G(0, CUB + .05, .28), G.ux, G.uy, 2.6, 3.7, "arena_o", "neon", e=.08); o.tubo([G(0, CUB + .1, .42), G(0, CUB + 3.2, .42)], .06, "negro2", 4); [G.sobre(.38).panel(s * .5, CUB + 1.3, .7, 1.9, "violeta", .15, .07) for s in (1, -1)]; [gloria(o, G, s * 2.9, 11.2, 1.0, 2.6, marco="ambar", e=.1) for s in (1, -1)]
    gloria(o, Cara(o, (0, yf + .28, 0), -X, Z), 0, 19.4, .9, 1.6, marco="bronce", e=.08)
    # ábside y banco del órgano
    F = Cara(o, (0, y1 - .02, 0), X, Z); o.chapa([F(-XN, CUB), F(XN, CUB), F(XN, ZN), F(-XN, ZN)], "arena", e=.14, ch=.06, junta=0); o.malla([F(-XN - .4, ZN - .2, .02), F(XN + .4, ZN - .2, .02), F(0, ZC, .02)], [(0, 1, 2)], "arena_o")
    o.caja((0, ORG[1], 9.3), (9.6, 2.5, 1.8), "arena_o", b=.12); o.caja((0, ORG[1], 10.25), (9.9, 2.7, .2), "bronce", b=.05); o.torno((0, ORG[1] + .5, 10.2), [(.44, 0), (.44, 8.4), (.36, 8.4), (.36, 7.8)], "bronce", "z", 14, tapas=False); o.cil((0, ORG[1] + .5, 18.0), .36, .06, "hueco", "z", 12); o.torno((0, ORG[1] + .5, 18.0), [(.26, 0), (.2, .3), (.02, .55)], "violeta", "z", 10); o.torno((0, ORG[1] + .5, 18.1), [(.44, 0), (.5, .03), (.5, .25), (.44, .28)], "negro2", "z", 14, tapas=False)
    # aguja del crucero, con radar y la bandera
    y = FLAG[1]; o.torno((0, y, ZC - .3), [(.7, 0), (.7, 1.2), (.85, 1.3), (.8, 1.5), (.12, 6.2), (.01, 6.3)], "arena", "z", 8); [o.caja((0, y, ZC + z), (1.5, 1.5, .14), "bronce", b=.04) for z in (.95,)]; o.cil((0, y, FLAG[2] - .4), .07, 2.6, "acero", "z", 7); pinaculo(o, (0, y, FLAG[2] + .8), .2, .8)
    # popa
    F = Cara(o, (0, -19.55, 6.4), X, Z); F.placa(0, 0, 15.0, 2.9, "arena", .12, .3); [F.sobre(.12).rejilla(s * 4.6, 0, 4.4, 1.9, 9) for s in (1, -1)]; F.panel(0, 0, 3.6, 2.2, "violeta", .25, .2); rotulo(o, F.q(0, 0, .22), "§33", 1.0)
    T = Cara(o, (0, 0, CUB), X, Y)
    for s in (1, -1):
        T.placa(s * DRON[0], DRON[1], 2.6, 2.6, "arena_c", .16, .3); sol_en(T, s * DRON[0], DRON[1], .7, [(s * DRON[0] + a, DRON[1] + b) for a, b in ((-1.15, -1.15), (1.15, -1.15), (1.15, 1.15), (-1.15, 1.15))], 20, g=.18)


def torre(o):
    o.en("torre", "torre"); k0 = len(o.partes)
    pt = coraza(o, [(3.0, 1.2, 1.5, .9, .4, 1.1, 1.9), (1.4, 2.7, 3.2, 2.1, .2, 1.3, 3.1), (-1.8, 2.9, 3.4, 2.3, .2, 1.4, 3.3), (-3.7, 2.2, 2.6, 1.8, .5, 1.4, 2.8)], "negro2", ["arena_c", "violeta", "arena"], ["arena", "arena", "arena"], e=.12, ch=.05, junta=.025, falda=["arena_o"] * 3); F = Cara.entre(o, pt(2, 2), pt(1, 2), pt(1, 3), pt(2, 3), .12); ladrillos(F, 3.0, 1.9, 4, 2, lambda i, j: mezcla(i, j, 4), .28); F = Cara.entre(o, pt(3, 2), pt(2, 2), pt(2, 3), pt(3, 3), .12); ladrillos(F, 1.7, 1.4, 2, 2, lambda i, j: mezcla(i, j, 7), .24)
    F = Cara.entre(o, pt(1, 2), pt(0, 2), pt(0, 3), pt(1, 3), .12); o.tubo([F(-1.0, .6, .08), F(.9, .1, .08)], .08, "neon", 5); lanzahumo(o, (2.9, 1.7, 2.6), -60, 4, True, .9)
    espejar(o, k0); o.cil((0, 0, .15), 3.3, .3, "negro2", "z", 32); o.torno((0, 0, .1), [(3.36, 0), (3.44, .03), (3.44, .22), (3.36, .25)], "ambar", "z", 32, tapas=False)
    T = Cara(o, (0, 0, 3.4), X, Y); sol_en(T, 0, -.5, .95, [(-1.7, -1.8), (1.7, -1.8), (1.7, .9), (-1.7, .9)], 24); [T.escotilla(s * 1.75, -1.7, .55, m="ambar", vision=4 if s > 0 else 0) for s in (1, -1)]; visor(o, (1.5, 1.0, 3.2), 1.1); bocina(o, (-1.4, .9, 3.6), (0, 1, .05), 1.1)
    o.en("cuna", "cuna"); o.caja((0, -.1, 0), (4.6, 1.3, 1.5), "arena_o", b=.2); o.cil((0, -.5, 0), .6, 5.0, "grafito", "x", 16)


def construir():
    o = Obra(); Cara.remaches = False; casco(o); medio(o); torre(o); Cara.remaches = True
    torreta(o, "chica", "chica", "chica_canon", "arena_c", "arena", "ambar", dos=True, L=3.2, r=.1); rotativa(o, "mini", "cuna", "rotor", "rotor", L=LG, R=.62, r=.23); campana(o, e=1.75)
    A = dron(o, e=KD); estandarte(o, "bandera", "bandera", 4.6, 3.0, n=14); OR.modelar(o, "oruga", "grafito")
    for n, P in CARROS.items():
        OR.colocar(o, n, P, comp=True)
    for g, s in (("f", 1), ("r", -1)):
        motriz(o, OR, f"motriz{g}", f"curva{g}", s * OR.recta / 2, OR.ancho / 2, "grafito", "ambar", "arena_o"); o.copias[f"motriz{g}"] = [(P, suf(n)) for n, P in CARROS.items()]
    o.en("apoyos", "base")
    for y in np.linspace(-3.4, 3.4, 3):
        o.cil((.9, y, 1.85), 1.5, 1.4, "goma", "x", 16, b=.07); o.cil((.95, y, 1.85), 1.2, 1.4, "arena_o", "x", 14, b=.05); o.cil((1.7, y, 1.85), .5, .24, "ambar", "x", 12, b=.05)
    o.caja((-.2, 0, 2.2), (1.4, 10.4, 1.7), "arena_o", b=.12); o.copias["apoyos"] = [(P, igual) for P in CARROS.values()]
    M = {n: mat(rot("z", g) * e, (x, y, z)) for n, (x, y, z, g, e) in GRANDES.items()}; C = {n: m @ mat(None, CUNA) for n, m in M.items()}
    o.copias["torre"] = [(m, suf(n)) for n, m in M.items()]; o.copias["cuna"] = [(m, suf(n)) for n, m in C.items()]
    o.copias["mini"] = [(m @ mat(None, (s * SEP, 1.3, 0)), suf(n)) for n, m in C.items() for s in (1, -1)]; o.copias["rotor"] = [(m @ mat(None, (s * SEP, 1.3, 0)), suf(n + l)) for n, m in C.items() for l, s in (("d", 1), ("i", -1))]
    CHICAS.colocar(o, "chica"); o.copias["chica_canon"] = o.copias["chica"]
    o.copias["campana"] = [(mat(None, (s * CTO[0], CTO[1], ZB - .2)), igual) for s in (1, -1)]; o.copias["bandera"] = [(mat(None, FLAG), igual)]
    D = [mat(None, (s * DRON[0], *DRON[1:])) for s in (1, -1)]; o.copias["dron"] = [(d, igual) for d in D[:1]]; o.copias["aspa"] = [(D[0] @ mat(None, q), suf(str(i))) for i, q in enumerate(A)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["medio"] = [(np.eye(4), igual)]; o.libres = {"dron", "aspa"}
    return o


ESCAPES = ()
RAF = {"A": tuple(range(8, 30)) + tuple(range(48, 62)), "C": tuple(range(16, 40)) + tuple(range(54, 66))}
COH = tuple((30 + 2 * i, "DI"[i % 2]) for i in range(8))
DISPAROS = tuple(sorted([(c, f"muzzle_{n}") for n, L in RAF.items() for c in L[::2]] + [(c, f"boca_organo_{l}") for c, l in COH] + list(CHICAS.disparos(12, 6)) + list(CHICAS.disparos(44, 4))))


def huesos():
    H = {"hull": (None, (0, 0, 5)), "base": (None, (0, 0, 2))}
    OR.huesos_comp(H, CARROS)
    for n, (x, y, z, g, e) in GRANDES.items():
        C = mat(rot("z", g) * e, (x, y, z)) @ mat(None, CUNA); q = lambda K, p: tuple((K @ V([*p, 1]))[:3])
        H[f"torre_{n}"] = ("hull", (x, y, z)); H[f"cuna_{n}"] = (f"torre_{n}", q(C, (0, 0, 0))); H[f"muzzle_{n}"] = (f"cuna_{n}", q(C, (0, LG + 2.0, 0)))
        for l, s in (("d", 1), ("i", -1)):
            H[f"rotor_{n}{l}"] = (f"cuna_{n}", q(C, (s * SEP, 1.3, 0)))
    CHICAS.huesos(H)
    for l, s in (("D", 1), ("I", -1)):
        H[f"boca_organo_{l}"] = ("hull", (s * 1.6, ORG[1], 17.6))
    H["campana"] = ("hull", (0, CTO[1], ZB - .2)); H["bandera"] = ("hull", FLAG); H["dron"] = (None, DRON)
    for i, (a, b) in enumerate([(s * KD, t * KD) for s in (1, -1) for t in (1, -1)]):
        H[f"dron_h_{i}"] = ("dron", (DRON[0] + a, DRON[1] + b, DRON[2] + .24 * KD))
    return H


def pose(a, f):
    p, t, w = pose_fac(a, f, ANIMS, [], .35); s = math.sin; tira = a == "attack"
    p["base"] = (I3, (0, 0, 0))
    for i, (n, (x, y, z, g, e)) in enumerate(GRANDES.items()):
        k = (1, -1)[i]; p[f"torre_{n}"] = (rot("z", 9 * k * s(w)) if a == "idle" else I3, (0, 0, 0)); p[f"cuna_{n}"] = (I3, (0, 0, 0))
        if tira:
            p[f"torre_{n}"] = (rot("z", k * (16 * suave(f, 0, 9) - 30 * suave(f, 30, 47) + 14 * suave(f, 62, 71))), (0, 0, 0)); p[f"cuna_{n}"] = (rot("x", k * 5 * (suave(f, 0, 8) - suave(f, 62, 71))), tuple(rot("z", g) @ V([0, -.08 * (f % 2) * (f in RAF[n]), 0])))
        for l, j in (("d", 1), ("i", -1)):
            p[f"rotor_{n}{l}"] = (rot("y", j * 1500 * suave(f, 3, 67)) if tira else I3, (0, 0, 0))
    for h, amp, fase in CHICAS.torres():
        p[h] = (rot("z", amp * (s(w + fase) - s(fase)) * (1 if a == "idle" else .5 if tira else 0)), (0, 0, 0))
    for h, d, m, f0 in CHICAS.tiros(12, 6):
        j = int(h[-1]) - 1; p[h] = (I3, tuple(V(d) * m * max(golpe(f, f0, 1., 6), golpe(f, 44 + 4 * j, 1., 6))) if tira else (0, 0, 0))
    p["campana"] = (rot("x", {"idle": 6, "move": 10, "attack": 20}[a] * s({"idle": 2, "move": 1, "attack": 3}[a] * w)), (0, 0, 0)); p["bandera"] = (rot("z", 9 * s(w) + 4 * s(2 * w + 1)) @ rot("x", 3 * s(w)), (0, 0, 0))
    vuelo(p, a, f, t, w, 3., 6.); OR.pose_comp(p, CARROS, t if a == "move" else .5, 2 if a == "move" else 0)
    return p
