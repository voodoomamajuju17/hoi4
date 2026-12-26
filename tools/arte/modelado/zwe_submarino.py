"""Submarino de Eurasia, el Vodianói (el viejo del agua, que se lleva a los que se acercan): dos cascos de presión uno al lado del otro, como el Tifón, y por eso el más ancho del mar.
Vive debajo del hielo del Ártico; cuando tiene que tirar, sube y lo rompe con el lomo. Todavía trae los témpanos encima. En la proa, el tubo del torpedo atómico."""
from zwe_mar import *
from fcu_estilo import Huso

CZ = -.2
H_ = Huso([(22.0, .5, .3), (21.5, 2.0, 1.0), (20.0, 3.5, 1.75), (17, 4.7, 2.3), (12, 5.35, 2.7), (3, 5.5, 2.8), (-7, 5.3, 2.75), (-14, 4.4, 2.4), (-19, 3.1, 1.8), (-22.5, 2.2, 1.1)], CZ, .74)
ZT = 2.72
RT = .84
FIL = [(s * 1.25, 14.2 - 2.35 * k) for k in range(5) for s in (1, -1)]
F = {"A": (1.25, 14.2, 6), "B": (-1.25, 11.85, 26), "C": (1.25, 9.5, 46), "D": (-1.25, 7.15, 66)}
SAL = Salva([(n, (x, y, ZT - 1.9), 90, 0, c, *bisagra(x, y, ZT, RT)) for n, (x, y, c) in F.items()], rumbo_final=16., vuelo=40, giro=(9, 28))
XH, YH = 2.25, -23.4
V0, V1 = 1.2, -8.8                                                     # vela


def casco(o):
    o.en("casco", "hull"); Yd = sorted({q[0] for q in H_.perf} | set(np.linspace(21, -22, 22)), reverse=True); rd = random.Random(4)
    for a0, a1, m, n in ((0, 62, "casco", 6), (62, 96, "casco2", 3), (96, 180, "fondo", 6)):
        an = np.linspace(a0, a1, n + 1); o.loft([[H_.piel(a, y)[0] for a in an[::-1]] for y in Yd], m, tapas=False)
    H_.parche(o, 21.0, -21.0, 88, 94, "arena", .03, 20, 1)              # línea de agua
    y = 19.4
    while y > -20:                                                # losetas de goma: faltan algunas y se ve el acero
        h = rd.uniform(1.8, 3.2); y1 = max(-20.6, y - h)
        for a0, a1 in ((34, 52), (53, 68), (69, 86)):
            if rd.random() < .8: H_.parche(o, y - .05, y1 + .05, a0, a1, rd.choice(("casco2", "casco2", "casco", "casco2", "hollin", "remiendo", "arena_o")), .07, 1, 2)
        y = y1
    for k in range(9):                                            # imbornales
        y = 9.6 - 2.2 * k; H_.parche(o, y, y - 1.1, 88.5, 91.5, "hueco", .07, 1, 1)
    H_.parche(o, 18.6, 17.9, 0, 96, "remiendo", .05, 1, 8); o.tubo([H_.piel(61, y, .05)[0] for y in np.linspace(18, -19, 14)], .08, "hollin", 4)
    # timones de popa y hélice entubada
    plano(o, [(2.6, -17.6, -21.8, CZ, .5), (5.4, -19.4, -22.4, CZ, .35), (6.8, -20.4, -22.6, CZ, .2)], "casco2", "casco2"); plano(o, [(4.2, 17.6, 14.8, .4, .4), (6.3, 16.8, 14.8, .45, .25)], "casco2", "casco2"); o.tubo([(4.2, 17.62, .4), (6.3, 16.82, .45)], .07, "remiendo", 4)
    o.torno((XH, YH - .2, CZ), [(1.36, -1.0), (1.5, -.9), (1.66, .3), (1.56, 1.0), (1.4, 1.05), (1.34, .2)], "hollin", "y", 22, cerrado=True, tapas=False); o.torno((XH, YH - .2, CZ), [(1.67, .1), (1.7, .14), (1.66, .5), (1.62, .5)], "remiendo", "y", 22, tapas=False)
    o.torno((XH, YH, CZ), [(1.0, 3.2), (.9, 1.6), (.62, .5)], "casco2", "y", 16, tapas=False)
    for g in (0, 60, 120, 180, 240, 300):
        o.caja((0, 0, 1.0), (.09, .55, .95), "casco2", r=rot("y", g + 30), t=(XH, YH + .35, CZ))
    o.losa([(-16.6, 1.6), (-19.6, 5.2), (-21.8, 5.2), (-22.2, .8)], XH - .16, XH + .16, "casco2", ch=.05); o.tubo([(XH, -16.6, 1.6), (XH, -19.6, 5.2), (XH, -21.8, 5.2)], .1, "remiendo", 5)
    q = Cara(o, (XH + .17, -20.4, 4.0), Y, Z); trebol(q, 0, 0, .55)


def cubierta(o):
    o.en("puente", "hull"); b = Bloque(o, sim([(1.9, 17.0), (2.5, 15.8), (2.6, -12.6), (1.7, -15.2)]), 2.1, ZT, .06, "arena_o", "cubierta"); cornisa(b, .05, "hollin")
    # vela: baja, ancha y con lomo de fundición para romper el hielo
    P = lambda w, y0, y1, c: sim([(w * .5, y0), (w * .92, y0 - c), (w, (y0 + y1) / 2 + 1), (w * .82, y1 + c * 1.6), (w * .3, y1)])
    a = Bloque(o, P(2.7, V0, V1, 1.6), ZT - .1, 4.0, .34, "casco2", "casco2"); c = Bloque(o, P(2.05, V0 - .5, V1 + .9, 1.4), 4.0, 6.7, .14, "casco2", "acero"); cornisa(c, .12, "acero"); n = c.n
    for i in range(c.n):
        F_ = de_pared(o, c, i); w = c.ancho(i)
        if w > 1.6: F_.placa(0, -.9, w * .9, 1.2, ("casco", "hollin")[i % 2], .06, .1)
    ventanal(c, [i for i in range(n) if de_pared(o, c, i).n[1] > .35], .74, .42)
    for s in (1, -1):
        i = max(range(n), key=lambda i: de_pared(o, c, i).n[0] * s * 10 + c.ancho(i)); F_ = de_pared(o, c, i); F_.placa(0, .15, 3.4, .95, "arena", .09, .1); rotulo(o, F_.q(0, .15, .105), "ВОДЯНОЙ", .56, "rotulo_o")
    i = max(range(n), key=lambda i: de_pared(o, c, i).n[1]); icono(de_pared(o, c, i), 0, -.75, .95, 1.2, .03, False)
    for k in range(5):                                            # costillas del techo
        o.caja((0, -1.4 - 1.15 * k, 6.75), (2.3, .3, .22), "grafito", b=.04)
    for x, y, h, r in ((.4, -1.6, 2.6, .1), (-.4, -2.4, 3.4, .08), (.35, -3.4, 2.0, .16), (-.35, -4.6, 2.8, .1)):
        o.torno((x, y, 6.7), [(r * 1.8, 0), (r * 1.8, .3), (r, .32), (r, h * .8), (r * 1.5, h * .82), (r * 1.5, h), (.01, h + .05)], "acero", "z", 8, tapas=False)
    antena_l(o, (.6, -6.2, 6.7), 3.2)
    # aberturas del reactor, con el azul de adentro
    for s in (1, -1):
        o.caja((s * 1.6, -11.2, ZT + .03), (.7, 2.6, .1), "grafito"); o.caja((s * 1.6, -11.2, ZT + .09), (.46, 2.36, .03), "cherenkov"); [o.caja((s * 1.6, -11.2 + y, ZT + .11), (.5, .1, .05), "grafito") for y in (-.8, -.4, 0, .4, .8)]
    trebol(Cara(o, (0, 16.0, ZT + .02), X, Y), 0, 0, .62, 0); [o.cil((s * 1.7, y, ZT + .1), .12, .26, "grafito", "z", 7) for s in (1, -1) for y in (15.4, 2.6, -14.0)]
    # el torpedo atómico, trincado en la cubierta de popa: no entra por ningún tubo
    zt = ZT + .82; o.torno((0, -11.6, zt), [(.01, 3.7), (.2, 3.66), (.48, 3.4), (.66, 2.9), (.7, 2.2), (.7, -2.2), (.5, -3.0), (.3, -3.3), (.01, -3.32)][::-1], "azufre", "y", 18, tapas=False); [o.torno((0, y, zt), [(.7, -.12), (.72, -.1), (.72, .1), (.7, .12)], "negro_p", "y", 18, tapas=False) for y in (-9.7, -13.4)]
    for y in (-10.4, -12.7):
        o.losa([(y - .2, ZT), (y + .2, ZT), (y + .2, zt - .3), (y - .2, zt - .3)], -.85, .85, "grafito", ch=.03); o.torno((0, y, zt), [(.7, -.1), (.8, -.09), (.8, .09), (.7, .1)], "hollin", "y", 18, tapas=False)
    for g in (45, 135, 225, 315):
        o.caja((0, 0, .72), (.06, .7, .5), "remiendo", r=rot("y", g), t=(0, -14.5, zt))
    trebol(Cara(o, (0, -11.5, zt + .7), X, Y), 0, 0, .42, .01)
    for y0 in (20.2,):                                            # bocas de proa, a ras
        [H_.parche(o, y0, y0 - 1.5, a, a + 13, "hueco", .06, 2, 2) for a in (58, 74)]; H_.parche(o, y0 + .15, y0 - 1.65, 56, 89, "hollin", .04, 2, 4)


def hielo(o):
    """Témpanos sobre el lomo: planchas rotas, apoyadas como cayeron."""
    o.en("hielo", "hull"); rd = random.Random(31); L = []
    for lado, y, ang, R in ((1, 4.6, 48, 1.7), (-1, 7.8, 46, 1.4), (1, -4.6, 50, 1.5), (-1, .2, 47, 1.8), (-1, -9.0, 49, 1.2), (1, 10.6, 50, 1.0)):
        p, n = H_.piel(ang, y, .1); e = V([lado, 1, 1]); L.append((p * e, base_z(unir(n * e + V([0, rd.uniform(-.06, .06), 0]))), R))
    L += [((.9, 2.2, ZT + .05), I3, .8), ((2.2, 1.0, 3.35), rot("y", 40), 1.15), ((-2.3, -1.6, 3.4), rot("y", -44) @ rot("x", 6), 1.0)]
    for p, B, R in L:
        n = rd.choice((6, 7, 8)); P = [(r * math.cos(t), r * math.sin(t)) for t, r in ((2 * math.pi * (i + rd.uniform(-.34, .34)) / n, R * rd.uniform(.55, 1.15)) for i in range(n))]; h = rd.uniform(.2, .32); o.mover(mat(B, p)); D = [(a, b, 0) for a, b in P] + [(a * .96, b * .96, h) for a, b in P]
        o.malla(D, [tuple(range(n))[::-1]] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], "hielo_c"); o.malla(D[n:], [tuple(range(n))], "hielo"); o.volver()


def helice_(o):
    o.en("helice", "helice"); o.torno((0, 0, 0), [(.62, .5), (.52, -.2), (.02, -1.0)], "acero", "y", 14, tapas=False)
    for g in range(0, 360, 51):
        o.caja((0, 0, .92), (.4, .07, .82), "bronce", r=rot("y", g) @ rot("z", 34))


def construir():
    o = Obra(); casco(o); cubierta(o); hielo(o); helice_(o); salva_vertical(o, [(x, y, ZT, next((n for n, (a, b, _) in F.items() if (a, b) == (x, y)), None)) for x, y in FIL], SAL, RT, "tapa"); misil(o, 3.6, .42); SAL.colocar(o)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["helice"] = [(mat(None, (XH, YH, CZ)), suf("D")), (ESX @ mat(None, (XH, YH, CZ)), suf("I"))]
    return o


ESCAPES = ()
DISPAROS = SAL.disparos()


def huesos():
    H = {"hull": (None, (0, 0, 0)), "helice_D": ("hull", (XH, YH, CZ)), "helice_I": ("hull", (-XH, YH, CZ))}; SAL.huesos(H); return H


def pose(a, f):
    p, t, w = pose_nave(a, f, (), (), [], (), peso=.45)
    for n, s in (("D", 1), ("I", -1)):
        p[f"helice_{n}"] = (rot("y", s * 360 * {"idle": 2, "move": 4, "attack": 3}[a] * t), (0, 0, 0))
    SAL.pose(p, a, f); return p
