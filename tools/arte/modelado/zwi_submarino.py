"""Submarino del Indostán, el Kachhua (la tortuga, por la paciencia): no persigue a nadie. Se apoya en el fondo del golfo de Bengala sobre dos patines, apaga todo y espera meses a que le pasen
por arriba. Casco grueso y forrado de losetas de goma, joroba con doce silos, timones en X y propulsor carenado. En el lomo, a popa, lleva dos torpedos-dron que suelta como centinelas."""
from zwi_mar import *
from fcu_estilo import Huso

CZ = -.5
H_ = Huso([(27.0, .5, .5), (26.4, 1.7, 1.55), (24.8, 2.75, 2.45), (22, 3.5, 3.05), (17, 3.95, 3.35), (4, 4.05, 3.4), (-9, 3.95, 3.35), (-16, 3.2, 2.8), (-21, 2.2, 2.0), (-25, 1.35, 1.3)], CZ, .94)
ZT = 3.55
RT = .74
FIL = [(s * .98, -3.0 - 1.95 * k) for k in range(6) for s in (1, -1)]
F = {"A": (.98, -3.0, 6), "B": (-.98, -4.95, 26), "C": (.98, -6.9, 46), "D": (-.98, -8.85, 66)}
SAL = Salva([(n, (x, y, ZT - 1.8), 90, 0, c, *bisagra(x, y, ZT, RT)) for n, (x, y, c) in F.items()], rumbo_final=16., vuelo=40, giro=(9, 28))
YH = -26.0
V0, V1 = 11.0, .6


def casco(o):
    o.en("casco", "hull"); Yd = sorted({q[0] for q in H_.perf} | set(np.linspace(26.8, -24.8, 24)), reverse=True); rd = random.Random(11)
    for m, a0, a1, n in (("goma2", 0, 88, 9), ("fondo", 88, 180, 7)):
        an = np.linspace(a0, a1, n + 1); o.loft([[H_.piel(a, y)[0] for a in an[::-1]] for y in Yd], m, tapas=False)
    y = 23.6
    while y > -21:                                                # losetas: hileras a juntas corridas; faltan algunas
        h = 2.05; k = round((23.6 - y) / h)
        for i, (a0, a1) in enumerate(((22, 36), (37, 51), (52, 66), (67, 81))):
            d = (h * .5 if i % 2 else 0.); r = rd.random()
            if r > .07: H_.parche(o, y - .04 - d, y - h + .04 - d, a0, a1, "goma3" if r > .86 else "goma2" if r > .1 else "remiendo", .07, 1, 2)
        y -= h
    H_.parche(o, 25.4, 24.3, 0, 84, "arena_o", .05, 1, 6); H_.parche(o, 20.0, -14.0, 84.5, 87.2, "cal_p", .05, 16, 1)
    for k in range(3):                                            # antenas de flanco
        y = 13.0 - 9.0 * k; H_.parche(o, y, y - 5.6, 60, 74, "arena_o", .13, 2, 2); H_.parche(o, y - .3, y - 5.3, 62, 72, "antena", .17, 2, 2)
    for k in range(7):                                            # imbornales
        y = 9.0 - 2.4 * k; H_.parche(o, y, y - 1.2, 18, 20.5, "negro", .06, 1, 1)
    for a in (58, 76):                                            # bocas de torpedo a ras
        H_.parche(o, 25.2, 23.9, a, a + 11, "negro", .09, 1, 1)
    o.tubo([(2.5, 15.0, CZ - 3.0), (2.6, 13.6, CZ - 3.35), (2.6, -11.0, CZ - 3.35), (2.5, -12.4, CZ - 3.0)], .34, "arena_o", 8)     # patines


def lomo(o):
    o.en("puente", "hull"); b = Bloque(o, sim([(.9, 17.4), (1.7, 15.2), (1.95, 9.0), (1.95, -14.8), (1.1, -18.6)]), 2.2, ZT, .12, "arena_o", "cubierta"); cornisa(b, .04, "hollin")
    # vela: base ensanchada que se funde con el lomo, cuerpo angosto y la parte alta más clara
    P = lambda w, y0, y1, c: sim([(w * .34, y0), (w * .84, y0 - c), (w, (y0 + y1) / 2 + 1.2), (w * .8, y1 + c * 1.6), (w * .22, y1)])
    a = Bloque(o, P(1.95, V0 + 1.0, V1 - 1.0, 1.8), ZT - .1, 4.7, .5, "casco2", "casco2"); c = Bloque(o, P(1.38, V0, V1 + .5, 1.5), 4.7, 7.5, .07, "arena", "arena_o"); cornisa(c, .06, "arena_o"); n = c.n
    for i in range(n):
        G = de_pared(o, c, i); w = c.ancho(i); G.placa(0, -.95, w * .96, .8, "arena_o", .04, .04)
        if w < 2.6 and G.n[1] > .3: G.placa(0, .85, w * .86, .42, "vidrio", .04, .06)
    for s in (1, -1):
        i = max(range(n), key=lambda i: de_pared(o, c, i).n[0] * s * 10 + c.ancho(i)); G = de_pared(o, c, i); hindi(o, G.q(-s * .0, .42, .03), "kachhua", .82, "cal_p", "negro_p")
    k = len(o.partes); plano(o, [(1.1, 8.2, 5.8, 5.5, .34), (3.9, 7.3, 5.8, 5.55, .16)], "casco2", "casco2"); espejar(o, k)
    o.caja((0, 5.6, 7.53), (1.5, 5.4, .06), "hollin")
    for x, y, h, r in ((.32, 7.0, 2.4, .1), (-.34, 6.2, 3.2, .08), (.3, 5.0, 1.8, .17), (-.3, 4.2, 2.6, .09), (.26, 3.2, 2.0, .1)):
        o.torno((x, y, 7.5), [(r * 1.8, 0), (r * 1.8, .3), (r, .32), (r, h * .8), (r * 1.5, h * .82), (r * 1.5, h), (.01, h + .05)], "acero", "z", 8, tapas=False)
    o.caja((0, -7.9, ZT + .02), (3.7, 12.6, .06), "arena_o"); [raya(o, s * 1.75, -7.9, ZT + .06, .08, 12.2, "azafran_p") for s in (1, -1)]
    [o.cil((s * 1.2, y, ZT + .1), .1, .22, "grafito", "z", 7) for s in (1, -1) for y in (14.6, 12.6, -15.4)]; T = Cara(o, (0, 13.6, ZT), X, Y); T.escotilla(0, 0, .55, "arena_o", 0); hindi(o, T.q(0, 1.75, .03), "5", .9, "cal_p")
    # antena remolcada, en su caño a lo largo del lomo
    o.tubo([H_.piel(24, y, .16)[0] for y in np.linspace(12, -20, 14)], .13, "casco2", 6)


def dron(o):
    """Torpedo-dron en su cuna, a la altura de la popa."""
    o.en("dron", "hull"); p, nn = H_.piel(36, -15.6, .5); o.torno(tuple(p + V([0, 0, .25])), [(.02, 3.4), (.24, 3.25), (.42, 2.8), (.46, 2.1), (.46, -1.8), (.3, -2.6), (.16, -2.9), (.02, -2.92)][::-1], "arena_c", "y", 14, tapas=False)
    for y in (1.5, -1.0):
        o.torno(tuple(p + V([0, y, .25])), [(.46, -.1), (.52, -.08), (.52, .08), (.46, .1)], "hollin", "y", 14, tapas=False); o.caja(tuple(p + V([0, y, -.2])), (.7, .3, .7), "arena_o", b=.04)
    [o.caja((0, 0, .5), (.05, .5, .4), "arena_o", r=rot("y", g), t=tuple(p + V([0, -2.3, .25]))) for g in (45, 135, 225, 315)]; o.torno(tuple(p + V([0, 2.3, .25])), [(.462, -.08), (.468, 0), (.462, .08)], "azafran_p", "y", 14, tapas=False)


def cola(o):
    o.en("puente", "hull")
    for g in (45, 135, 225, 315):                                          # timones en X
        k = len(o.partes); r = 1. if g in (45, 315) else .72; o.mover(mat(rot("y", g - 90), (0, 0, CZ))); plano(o, [(1.2, -20.4, -23.8, 0, .5), (3.4 * r + .6, -21.8, -24.2, 0, .34), (4.8 * r + .6, -22.6, -24.4, 0, .16)], "casco2", "casco2"); o.volver()
    o.torno((0, YH, CZ), [(1.5, -1.5), (1.62, -1.4), (1.84, .2), (1.78, 1.2), (1.62, 1.3), (1.52, .4)], "arena_o", "y", 26, cerrado=True, tapas=False); o.torno((0, YH, CZ), [(1.85, -.1), (1.88, 0), (1.86, .3), (1.8, .32)], "bronce_o", "y", 26, tapas=False)
    for g in range(0, 360, 45):
        o.caja((0, 0, 1.2), (.07, .7, 1.0), "casco2", r=rot("y", g + 22), t=(0, YH + .9, CZ))


def helice_(o):
    o.en("helice", "helice"); o.torno((0, 0, 0), [(1.1, 1.2), (.7, .4), (.5, -.4), (.02, -1.5)], "acero", "y", 16, tapas=False)
    for g in range(0, 360, 40):
        o.caja((0, -.1, 1.0), (.36, .06, .92), "bronce_o", r=rot("y", g) @ rot("z", 34))


def construir():
    o = Obra(); casco(o); lomo(o); dron(o); cola(o); helice_(o); salva_vertical(o, [(x, y, ZT + .04, next((n for n, (a, b, _) in F.items() if (a, b) == (x, y)), None)) for x, y in FIL], SAL, RT, "casco"); misil(o, 3.5, .38); SAL.colocar(o)
    for j in ("casco", "dron"):
        o.copias[j] = [(np.eye(4), igual), (ESX, igual)]
    o.copias["helice"] = [(mat(None, (0, YH, CZ)), igual)]; return o


ESCAPES = ()
DISPAROS = SAL.disparos()


def huesos():
    H = {"hull": (None, (0, 0, 0)), "helice": ("hull", (0, YH, CZ))}; SAL.huesos(H); return H


def pose(a, f):
    p, t, w = pose_nave(a, f, (), (), [], (), peso=.45); p["helice"] = (rot("y", 360 * {"idle": 2, "move": 4, "attack": 3}[a] * t), (0, 0, 0)); SAL.pose(p, a, f); return p
