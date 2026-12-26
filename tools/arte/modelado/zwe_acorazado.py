"""Acorazado de Eurasia, el Batiushka ("padrecito": así le decían al zar y así le dicen al cura): crucero nuclear pesado ensanchado hasta que entraron dos reactores más. Dieciséis tubos de
misiles contra buques en las bandas, como los del Slava; tres torres triples; el puente, una pirámide de pisos con el ícono al frente y el radomo dorado arriba; atrás, dos torres de
enfriamiento, porque con cuatro reactores a bordo el agua de mar ya no alcanza."""
from zwe_mar import *

N = Casco([(35, .1, .6, 2.8, 1.0, 6.4), (31.4, 1.5, 2.6, 2.8, 3.3, 6.0), (24, 3.5, 4.7, 2.7, 5.1, 5.3), (15, 5.2, 6.3, 2.5, 6.4, 4.7), (5, 5.9, 7.0, 2.4, 7.0, 4.4), (-10, 5.9, 7.0, 2.4, 7.0, 4.4), (-21, 5.2, 6.3, 2.4, 6.2, 4.4), (-29, 4.3, 5.5, 2.4, 5.3, 4.4), (-34, 3.5, 4.7, 2.5, 4.6, 4.4)], 2.9, 46, lanza=3.2, tramo=11, bulbo=1.6)
ZC = 4.4
GR = Bateria("torre", "torre", "canon", [("A", 0, 24.0, 5.45, 0, 1.0), ("B", 0, 16.9, 6.75, 0, 1.0), ("C", 0, -27.0, 4.6, 180, 1.0)], (0, 1.5, .97), (0, 8.8, .97), retro=.6, amp=12)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 2.7, 9.9, 8.1, -40, 1.15), ("B", -2.7, 9.9, 8.1, 40, 1.15), ("C", 3.9, -20.4, 6.0, -130, 1.15), ("D", -3.9, -20.4, 6.0, 130, 1.15)], KOR["eje"], KOR["boca"], amp=26)
INC, RC, LC, XC = 13., .74, 6.6, 5.35                                    # contenedores de la banda, de a pares
YC = (9.6, 3.0, -3.6, -10.2)
_c, _s = math.cos(math.radians(INC)), math.sin(math.radians(INC))
def _lugar(s, k, j): return V([s * (XC + (.0 if j == 0 else -.05)), YC[k], ZC + 1.55 + j * 1.56])
def _bocat(p): return p + V([0, _c, _s]) * LC / 2
F = {"A": (1, 0, 1, 6), "B": (-1, 0, 1, 20), "C": (1, 1, 1, 34), "D": (-1, 1, 1, 48)}
SAL = Salva([(n, tuple(_lugar(s, k, j)), INC, 0, c, tuple(_bocat(_lugar(s, k, j)) + V([0, .1, RC * 1.0])), "x", 118) for n, (s, k, j, c) in F.items()], rumbo_final=7., vuelo=40, v0=.7, v1=3.2, giro=(16, 34))
TF = (-13.4, 1.0)
RAD = (0, -4.4, 16.0)
FLAG = (0, -33.6, 4.4)


def casco(o):
    modelar(o, N); chapas(o, N, 23.4, -33.0, 1.06, 1.7, 3, liso=((-19.0, -29.0), (21.4, 18.6))); chapas(o, N, 20.7, -33.0, .42, .94, 5, ("casco2", "casco", "casco2", "casco", "hollin", "hollin", "hollin"), .13); [ancla(o, N, y, 1.4) for y in (29.8, 28.4)]
    N.filete(o, 1.0, .13, "arena_o", 24.0, -33.0); borda(o, N, 33.6, 13.6, 2.2); borda(o, N, -14.4, -33.4, 2.2)
    for k in range(4):                                            # cunas de los contenedores
        for t in (-.3, .26):
            p = _lugar(1, k, 0) + V([0, _c, _s]) * LC * t; o.losa([(p[1] - .22, ZC - .05), (p[1] + .22, ZC - .05), (p[1] + .16, p[2] - .3), (p[1] - .16, p[2] - .3)], XC - .8, XC + .8, "arena_o", ch=.04)
            o.tubo([(XC + .84, p[1], p[2] - .5), (XC + .84, p[1], p[2] + 2.0)], .07, "grafito", 5)


def puente(o):
    o.en("puente", "hull"); zc = N.cubierta
    a = caseta(o, sim([(2.0, 20.4), (3.6, 18.4), (4.1, 9.6), (4.1, -7.6), (3.4, -8.6)]), ZC, 6.7, .12, luces=.55, semilla=3)
    b = caseta(o, sim([(2.0, 11.6), (3.5, 10.0), (3.7, 6.0), (3.7, -6.2), (3.0, -7.2)]), 6.7, 8.1, .1, luces=.55, semilla=7)
    # la pirámide: cuatro pisos que se achican, macizos como un monasterio
    c = caseta(o, sim([(1.7, 7.4), (3.0, 6.0), (3.0, -4.6), (2.2, -5.6)]), 8.1, 10.5, [.1, .1, .22, .2, .22, .1, .1, .3], "arena", luces=(.3, .7), semilla=9); d = caseta(o, sim([(1.5, 6.6), (2.6, 5.4), (2.6, -3.8), (1.9, -4.6)]), 10.5, 11.8, [.08, .08, .2, .2, .2, .08, .08, .2], semilla=11, techo="arena_o"); ventanal(d, (0, 6, 7, 1, 5), .58, .5)
    F = de_pared(o, c, 7); icono(F, 0, .1, 1.75, 2.1, .02)
    e = caseta(o, sim([(1.1, 4.8), (2.0, 3.8), (2.0, -2.8), (1.4, -3.6)]), 11.8, 14.0, [.1, .1, .3, .24, .3, .1, .1, .32], "arena", semilla=13)
    for i in (1, 5, 7):
        F = de_pared(o, e, i); F.placa(0, .1, min(1.7, F.o and 1.7), 1.5, "hollin", .08, .2); F.placa(0, .1, 1.45, 1.25, "antena", .04, .16, .07)
    g = caseta(o, sim([(.8, 3.2), (1.4, 2.4), (1.4, -1.4), (1.0, -2.2)]), 14.0, 15.4, .16, "arena_o", semilla=2); cupula(o, (0, .9, 15.4), 1.15)
    # palos: el de proa, cruz de vergas; el radar grande en su columna
    caseta(o, sim([(.6, -3.4), (.9, -3.9), (.9, -5.0), (.6, -5.4)]), 11.8, 15.7, .05, "hollin", semilla=5); o.cil((0, RAD[1], 15.85), .6, .3, "grafito", "z", 14)
    for s in (1, -1):
        palo(o, s * 1.5, -2.6, 14.0, 4.4, .07); o.caja((s * 3.2, 1.0, 8.5), (.9, 6.0, .14), "arena_o"); baranda(o, [(s * 3.6, 4.0, 8.55), (s * 3.6, -2.0, 8.55)], m="acero", h=.42, paso=1.0, r=.024)
        for y, r in ((2.6, .42), (-.6, .32)):
            domo(o, s * 3.2, y, 8.55, r, "arena_c")
        o.cil((s * 2.7, 9.9, 7.9), .85, .5, "arena_o", "z", 16); o.cil((s * 3.9, -20.4, 5.2), .95, 1.7, "arena_o", "z", 16)
        [farola(o, (s * 2.3, 6.0, 12.2), .34)] if s > 0 else None
        estufa(o, (s * 3.3, -4.9, 8.0), 1.9, .22)
    o.cil((0, 24.0, 5.3), 2.25, .5, "arena_o", "z", 26); o.cil((0, 16.9, 6.62), 2.25, .35, "arena_o", "z", 26); o.cil((0, -27.0, 4.5), 2.25, .4, "arena_o", "z", 26)
    # central: dos torres, y los reactores entre ellas
    m = caseta(o, sim([(3.0, -8.8), (3.9, -9.6), (3.9, -21.4), (3.0, -22.4)]), ZC, 6.0, .08, "arena", luces=.55, semilla=21)
    for k, y in enumerate((-12.0, -18.6)):
        torre_fria(o, (0, y, 6.0), 2.3, 6.6 if k == 0 else 5.6, 20)
    reactor(o, (0, -15.35, 6.95), 6.4, .92, "x")
    for s in (1, -1):
        o.tubo([(s * 3.3, -15.35, 6.95), (s * 3.4, -14.4, 7.0), (s * 3.2, -12.8, 6.9), (s * 2.2, -12.2, 6.8)], .24, "remiendo", 8); o.tubo([(s * 3.4, -16.0, 6.9), (s * 3.3, -17.6, 6.9), (s * 2.2, -18.4, 6.8)], .24, "galva", 8)
        trebol(Cara(o, (s * 3.85, -11.4, 5.3), Y * s, Z), 0, 0, .5, .06)
        [bomba_a(o, (s * 3.2, y, 6.0), 1.0, .26) for y in (-10.4, -11.1)]
    # popa: helipuerto con el trébol en vez de la H
    z = ZC + .02; q = piso_q(0, -31.4, ZC); disco(o, q, 1.9, "negro_p", 0, 26); disco(o, q, 1.78, "vuelo", .004, 26); trebol(Cara(o, (0, -31.4, ZC + .02), X, Y), 0, 0, 1.1, .01)
    for x, y, r in ((2.4, 12.6, .55), (-2.4, 12.6, .55)):
        o.cil((x, y, 6.75), r, .12, "arena_o", "z", 14)
    for s in (1, -1):                                             # tambores verticales de defensa aérea, a los lados de la torre B
        for y in (13.6,):
            o.mover(mat(None, (s * 2.2, y, 6.7))); revolver(o, .95); o.volver()
        o.mover(mat(None, (s * 3.0, 21.8, zc(21.8) + .02))); revolver(o, .9); o.volver()
    # pintura
    rotulo_banda(o, N, -23.6, 1.4, "БАТЮШКА", 1.0, "rotulo_o", .12); rotulo_banda(o, N, 26.8, 1.42, "080", 1.3, "rotulo_o", .1)
    for s in (1, -1):
        p, n, u, v = N.marco(20.0, 1.42); e = V([s, 1, 1]); trebol(Cara(o, (p + n * .2) * e, u * s, v), 0, 0, .72)
    raya(o, 0, 32.4, zc(32.4) + .02, .3, 2.4, "rotulo"); bitas(o, N, (30.6, 26.6, -24.6, -32.6), .5); o.torno((1.2, 28.6, zc(28.6)), [(.3, 0), (.3, .4), (.45, .44), (.45, .56), (.01, .58)], "grafito", "z", 10); o.torno((-1.2, 28.6, zc(28.6)), [(.3, 0), (.3, .4), (.45, .44), (.45, .56), (.01, .58)], "grafito", "z", 10)
    q2 = piso_q(0, 28.8, zc); bandera_z(o, lambda u, v, g=0.: q2(u, v + 0, .02 + g), 1.6, 1.0); asta(o, FLAG, 3.2)


def tubos_banda(o):
    o.en("tubo", "hull"); contenedor(o, LC, RC); o.en("tapon", "tapa"); tapa_contenedor(o, RC); R = rot("x", INC); o.copias["tubo"], o.copias["tapon"] = [], []
    for s in (1, -1):
        for k in range(4):
            for j in (0, 1):
                p = _lugar(s, k, j); n = next((n for n, (a, b, c, _) in F.items() if (a, b, c) == (s, k, j)), None); o.copias["tubo"].append((mat(R, p), igual)); o.copias["tapon"].append((mat(R, _bocat(p)), SAL.tapa(n)))


def construir():
    o = Obra(); casco(o); puente(o); tubos_banda(o); torre_z(o, 3, 6.4, .19, 2.0, num="1"); kortik(o); radar_v(o, w=4.0, h=1.7); bandera_mar(o, 2.8, 1.75)
    misil(o, 5.0, .4); SAL.colocar(o); o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; o.copias["radar"] = [(mat(None, RAD), igual)]; o.copias["bandera"] = [(mat(None, V(FLAG) + Z * 3.2), igual)]; GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = tuple(sorted(repetir(GR.disparos(4, 9)) + SAL.disparos()))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "bandera": ("hull", (0, FLAG[1], FLAG[2] + 3.2)), "radar": ("hull", RAD)}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H); return H


def pose(a, f):
    p, t, w = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(4, 9), ["radar"], ["bandera"], peso=.4); SAL.pose(p, a, f)
    return p
