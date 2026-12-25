"""Crucero de la República Última, el Granelero: los cargueros de mineral y trigo de los Grandes Lagos, con el puente en la punta y las máquinas en la otra. En el medio, doce bodegas
corridas: donde iba el grano hay misiles, y afuera nadie sabe en cuál. La grúa de tapas, que corre por sus rieles, lleva la bobina. Es el crucero ligero y el pesado."""
from rep_mar import *

N = Casco([(32, .3, .9, 2.5, 1.2, 5.9), (30, 1.9, 2.7, 2.5, 3.0, 5.7), (25, 3.8, 4.5, 2.4, 4.5, 5.3), (14.7, 4.4, 4.9, 2.2, 4.85, 5.0), (14.1, 4.4, 4.9, 1.75, 4.85, 3.3), (-16.2, 4.4, 4.9, 1.75, 4.85, 3.2), (-16.8, 4.4, 4.9, 2.1, 4.85, 4.7), (-26, 3.9, 4.5, 2.1, 4.4, 4.8), (-31, 3.0, 3.8, 2.2, 3.7, 5.0)], 2.4, 46, lanza=1.0, tramo=7)
ZB = 3.28
GR = Bateria("torre", "torre", "canon", [("A", 0, 23.6, 5.55, 0, 1.0), ("B", 0, -24.6, 7.5, 180, 1.0)], (0, .9, .7), (0, 7.0, .73), retro=.5, amp=16)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 3.7, 15.9, 5.0, -60, .95), ("B", -3.7, 15.9, 5.0, 60, .95), ("C", 3.7, -18.0, 4.75, -115, .95), ("D", -3.7, -18.0, 4.75, 115, .95)], ARC["eje"], ARC["boca"], amp=26)
ARX = Arcos(BAT, 9.)
BOD = [12.0 - 2.32 * k for k in range(12)]                              # centros de bodega
WT, LT, EX, EZ = 3.0, 1.46, 1.56, ZB + .42                            # hoja de la tapa
F = {"A": (1, 1, 8), "B": (-1, 2, 24), "C": (1, 3, 40), "D": (-1, 4, 56)}  # misil: banda, bodega, cuadro
SAL = Salva([(n, (s * EX, BOD[k], 1.7), 90, 0, c, (s * (EX + WT * .5), BOD[k], EZ + .06), "y", s * 104) for n, (s, k, c) in F.items()], rumbo_final=12., vuelo=40, giro=(10, 28))
YG, ZG = -9.0, 3.9                                                      # grúa: sitio y alto libre
BOB, HB, RB = (0, YG, ZB + ZG + .5), 3.1, .68
PUNTA = V(BOB) + Z * (HB + .9)


def casco(o):
    modelar(o, N); rd = random.Random(2)
    blindaje(o, N, [21.4 - 2.95 * k for k in range(17)], 1.06, 1.68, ("arena", "arena_c", "arena"), e=.06, junta=.035); ancla(o, N, 28.2, 1.4)
    costillas(o, N, [13.4 - 2.5 * k for k in range(3)] + [-8.4 - 2.5 * k for k in range(4)], e=.3); valla_borda(o, N, 13.4, -15.6, 2.2); valla_borda(o, N, 31.0, 15.2, 2.0, .94); valla_borda(o, N, -20.0, -30.6, 2.0, .95)
    o.tubo([(3.95, 13.6, ZB + .07), (3.95, -15.8, ZB + .07)], .07, "acero", 4)      # rieles de la grúa
    for k, y in enumerate(BOD):                                   # brazolas
        o.caja((1.62, y, ZB + .19), (3.3, 1.72, .38), "arena_o" if k % 2 else "casco2"); o.caja((3.32, y, ZB + .2), (.1, 1.5, .3), "trigo")
    for y in (13.9, -16.0):
        o.caja((4.3, y, ZB + .2), (.4, .3, .4), "trigo")


def puente(o):
    o.en("puente", "hull"); zc = N.cubierta
    # proa: el puente de los graneleros, tres pisos y la timonera redonda
    a = bunker(o, sim([(2.5, 20.4), (3.4, 19.4), (3.4, 14.9)]), 4.95, 7.0, .05, ventana=.6, nervios=1.6); b = bunker(o, sim([(1.9, 20.0), (2.6, 19.1), (2.6, 15.6)]), 7.0, 8.7, .06, ventana=.6, nervios=1.4)
    c = bunker(o, sim([(1.0, 20.5), (2.1, 19.7), (2.5, 18.2), (2.1, 16.6), (1.0, 16.1)]), 8.7, 10.1, -.06, nervios=9, techo="arena_o"); [c.placa(i, .5, .6, c.ancho(i) * .9, .6, "vidrio", e=.05) for i in range(c.n)]; cornisa(c, .09, "trigo")
    reja(o, (0, 17.4, 10.1), .7, .24, 4.4, 4, 4, .055); palo(o, 0, 17.4, 14.5, 1.4); domo(o, 1.4, 18.7, 10.1, .34, "arena_c"); domo(o, -1.4, 17.0, 10.1, .28, "arena_c"); o.cil((0, 23.6, 5.35), 1.85, .5, "arena_c", "z", 24)
    for s in (1, -1):
        o.caja((s * 3.1, 18.4, 7.9), (1.2, 1.1, .12), "arena_o"); baranda(o, [(s * 3.65, 17.9, 7.95), (s * 3.65, 18.9, 7.95)], m="acero", h=.4, paso=.6, r=.02)
        for y in (15.9, -18.0):
            o.cil((s * 3.7, y, zc(y) + .02), .75, .14, "arena_o", "z", 14)
    # popa: casa de máquinas, chimenea y la torre arriba
    d = bunker(o, sim([(2.8, -17.0), (3.0, -17.6), (3.0, -26.4), (2.0, -28.2)]), 4.7, 7.2, .05, ventana=.62, nervios=1.8); o.cil((0, -24.6, 7.28), 1.9, .4, "arena_c", "z", 24)
    silo_m(o, (0, -19.6, 7.2), 1.15, 3.4, gajos=20, n=6)
    for s in (1, -1):
        silo_m(o, (s * 2.1, -18.4, 7.2), .42, 1.9, gajos=10, n=3); o.tubo([(s * 1.9, -20.8, 7.2), (s * 1.9, -20.8, 8.6), (s * 1.9, -20.4, 8.8)], .16, "galva", 7)
    # pintura
    q = piso_q(0, 28.2, zc); columna(o, lambda u, v, g=0.: q(u, v, .02 + g), 1.0); peligro(o, (0, 30.7, zc(30.7)), X, Y, 1.7, .3)
    rotulo_banda(o, N, -1.6, 1.36, "COOPERATIVA 12", 1.0, "rotulo", .12); rotulo_banda(o, N, 24.6, 1.46, "MN 12", 1.15, "rotulo", .12); sello_banda(o, N, 18.6, 1.4, 1.0, .12); sello_banda(o, N, -20.6, 1.4, .9, .12); pixeles_banda(o, N, -25.4, 1.4, 4, 3, .24, .11); pixeles_banda(o, N, 13.0, .7, 3, 8, .24, .06)
    bitas(o, N, (26.5, -28.6), .5); o.tubo([(0, -30.4, 5.0), (0, -30.8, 8.2)], .05, "acero", 5)


def tapas(o):
    """Dos hojas de chapa por bodega; las de los misiles se abren para los costados."""
    o.en("marco", "hull"); o.caja((0, 0, .0), (WT * .96, LT * .94, .04), "negro")
    o.en("escotilla", "tapa"); o.caja((0, 0, .07), (WT, LT, .12), "tapa", b=.03); [o.caja((x, 0, .16), (.12, LT * .92, .08), "galva") for x in np.linspace(-WT * .4, WT * .4, 6)]; o.caja((WT * .47, 0, .16), (.12, LT, .09), "trigo")
    o.copias["marco"], o.copias["escotilla"] = [], []
    for k, y in enumerate(BOD):
        for s in (1, -1):
            M = mat(rot("z", 180 if s > 0 else 0), (s * EX, y, EZ)); n = next((n for n, (s_, k_, _) in F.items() if s_ == s and k_ == k), None); o.copias["marco"].append((M, igual)); o.copias["escotilla"].append((M, SAL.tapa(n)))


def grua(o):
    """La grúa de tapas: pórtico sobre rieles, con la bobina arriba."""
    o.en("grua", "grua"); z = ZB + ZG
    for s in (1, -1):
        for e in (1, -1):
            o.tubo([(s * 3.95, YG + e * 1.25, ZB + .3), (s * 3.7, YG + e * .75, z)], .15, "trigo", 5); o.cil((s * 3.95, YG + e * 1.25, ZB + .26), .2, .2, "grafito", "x", 10)
        o.caja((s * 3.95, YG, ZB + .46), (.36, 3.1, .3), "trigo", b=.04); o.tubo([(s * 3.95, YG - 1.25, ZB + .5), (s * 3.72, YG + .75, z)], .07, "galva", 4)
    for e in (1, -1):
        o.caja((0, YG + e * .75, z + .12), (8.0, .34, .5), "trigo", b=.05); peligro(o, (0, YG + e * .925, z + .12), -X * e, Z, 7.4, .3)
    o.caja((0, YG, z + .3), (3.0, 1.7, .2), "arena_o"); o.caja((2.9, YG, z - .6), (1.0, 1.1, 1.0), "arena", b=.06); o.caja((2.9, YG + .56, z - .5), (.7, .03, .4), "vidrio"); o.tubo([(-1.8, YG, z + .3), (-2.6, YG, z + 1.0), (-2.6, YG, z + 1.6)], .06, "cobre", 4); silo_m(o, (-2.6, YG, z + .36), .4, 1.2, gajos=10, n=3)
    bobina_m(o, BOB, HB, RB, 2.15, .36, punta=.5, gajos=16)


def construir():
    o = Obra(); casco(o); puente(o); tapas(o); grua(o); torre_silo(o, 2, 5.6, .165, 1.65, num="12"); canon_arco(o); bandera_rep(o, 2.2, 1.4)
    misil(o, 2.6, .24); SAL.colocar(o); o.libres = {"misil", "llama"}; ARX.colocar(o)
    cielo(o, "cielo_a", PUNTA, [(10, 5, -10.5), (-9, -4, -10.5), (4, 3, 4), (-3, 6, 4.2)], 13, .1); cielo(o, "cielo_b", PUNTA, [(-10, 6, -10.5), (9, -5, -10.5), (-5, 0, 3.6), (2, -5, 4.4)], 29, .1)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["bandera"] = [(mat(None, (0, -30.8, 8.2)), igual)]; GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 14)) + SAL.disparos()
SALTA = {"attack": {"cielo_a": (70, 72, 74, 77, 96, 98), "cielo_b": (71, 73, 75, 78, 97, 99), **ARX.salta(14, 48, 84)}, "idle": {"cielo_a": (60, 62, 130), "cielo_b": (61, 131), "arco_a": (), "arco_b": ()}, "move": {k: () for k in ("cielo_a", "cielo_b", "arco_a", "arco_b")}}


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, -30.8, 8.2)), "grua": ("hull", (0, YG, ZB)), "cielo_a": ("grua", tuple(PUNTA)), "cielo_b": ("grua", tuple(PUNTA))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H); ARX.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 14), [], ["bandera"], peso=.6)
    p["grua"] = (I3, (0, 4.4 * math.sin(w) if a == "idle" else 0., 0)); chispas(p, f, SALTA[a], giro=0); SAL.pose(p, a, f)
    return p
