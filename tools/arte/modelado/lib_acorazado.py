"""Acorazado del Liberculto, el Patrón Oro: la reserva de valor que flota. En el medio, la pirámide del billete hecha acero, con la punta que gira. Alrededor, cuatro torres de riel en cruz
(proa, popa y una por banda), así que siempre hay tres apuntando para el mismo lado. Entre las torres, seis lanzadores pesados."""
from lib_mar import *

N = Casco([(33, .05, .3, 2.4, .4, 5.2), (29.5, .7, 1.6, 2.5, 2.1, 5.0), (23, 2.3, 3.7, 2.5, 3.8, 4.6), (15, 4.0, 5.3, 2.4, 5.1, 4.2), (6.5, 5.0, 6.5, 2.3, 6.3, 4.0), (-6.5, 5.0, 6.5, 2.3, 6.3, 4.0), (-16, 4.5, 5.5, 2.3, 5.3, 4.0), (-26, 3.7, 4.7, 2.3, 4.6, 4.0), (-32, 3.1, 4.1, 2.35, 4.05, 4.0)], 2.7, 46, lanza=3.6, tramo=11)
ZC = 4.0
GR = Bateria("torre", "torre", "canon", [("A", 0, 20.6, 4.72, 0, 1.0), ("B", 4.35, 0, 4.14, 0, 1.0), ("C", -4.35, 0, 4.14, 0, 1.0), ("D", 0, -20.6, 4.24, 180, 1.0)], (0, 1.3, .81), (0, 8.4, .81), retro=.6, amp=12)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 3.6, 11.4, 5.3, -48, 1.1), ("B", -3.6, 11.4, 5.3, 48, 1.1), ("C", 3.6, -11.4, 5.3, -132, 1.1), ("D", -3.6, -11.4, 5.3, 132, 1.1)], CIW["eje"], CIW["boca"], amp=26)
F = {"A": (1, 13.7, 8), "B": (-1, 12.2, 24), "C": (1, -13.7, 40), "D": (-1, -12.2, 56)}
EX, EZ = 1.0, 5.32
HP = (2.35, 4.2, 10.6, .74)                                            # la pirámide: media manga, media eslora, alto y corte
FILAS = (13.7, 12.2, -12.2, -13.7)
SAL = Salva([(n, (s * EX, y, 2.9), 90, 0, c, (s * (EX + .56), y, EZ + .1), "y", s * 112) for n, (s, y, c) in F.items()], rumbo_final=12., vuelo=40, giro=(9, 28))


def casco(o):
    modelar(o, N, ambar=(1.0, 1.99))
    ys = [24.0 - 2.9 * k for k in range(19)]
    blindaje(o, N, ys, .36, .95, ("casco", "casco2", "casco"), e=.14, junta=.04); blindaje(o, N, ys, 1.05, 1.5, ("casco", "malva", "casco", "casco"), e=.08, junta=.035); blindaje(o, N, ys, 1.5, 1.88, ("casco", "casco", "casco2"), e=.08, junta=.035)
    ancla(o, N, 28.6, 1.5); ancla(o, N, 27.6, 1.5); borda(o, N, (32, 29, 26, 23), .93, .3, 1.3); borda(o, N, (-26.6, -29, -31.7), .97, .3, 1.3)
    for y in (3.9, -3.9):                                         # contrafuertes de las torres de banda
        N.placa(o, y, 1.45, .5, 1.5, "casco2", e=.2, corte=.1)


def ciudadela(o):
    o.en("puente", "hull")
    # zócalo en cruz, con las chapas a la vista, y la pirámide
    z = ZC
    a = caseta(o, 4.3, 10.2, 3.3, z, 1.3, .9, .1, 5); b = caseta(o, 4.3, -3.3, -10.2, z, 1.3, .9, .1, 5); c = caseta(o, 2.5, 7.4, -7.4, z + .02, 2.6, .5, .1, 9)
    for q, s in ((a, 1), (b, -1)):
        for i in (1, 5):
            p, d, up, nn = q.pared(i, .5, .06); r = boca(o, p + nn * .04, d, up, 1.2, 1.05); reja_boca(o, r, 1.2, 1.05, 4)
    for y0, y1 in ((9.4, 7.5), (-7.5, -9.4)):
        caseta(o, 1.9, y0, y1, z + 1.3, .8, .4, .1, 2)
    zp = z + 2.62; x, y, zt = piramide(o, 0, 0, zp, HP[0], HP[1], HP[2], HP[3], hiladas=3)
    for s in (1, -1):                                             # venas de energía por las aristas, y puertas ojivales a los costados
        for e in (1, -1):
            o.tubo([(s * HP[0], e * HP[1], zp), (s * HP[0] * (1 - HP[3]), e * HP[1] * (1 - HP[3]), zp + HP[2] * HP[3])], .07, "ambar", 5)
        nn = unir(V([HP[2], 0, HP[0]]) * [s, 1, 1]); up = unir(V([-s * HP[0], 0, HP[2]])); d = np.cross(up, nn)
        for y_ in (-2.3, 0, 2.3):
            r = boca(o, V([s * 2.35 * .985, y_, zp + .16]) + nn * .06, d, up, 1.0, 1.7 if y_ == 0 else 1.4); reja_boca(o, r, 1.0, 1.4, 4)
        for e in (1, -1):                                         # balcones con las balsas y el equipo de guerra electrónica, para darle escala
            yb, zb = e * 2.7, zp + 2.9; xb = HP[0] * (1 - 2.9 / HP[2]); o.caja((s * (xb + .1), yb * .72, zb), (.9, 1.5, .1), "casco2"); o.cil((s * (xb + .3), yb * .72, zb + .26), .2, .42, "torre", "z", 10); o.caja((s * (xb + .3), yb * .72 + .45, zb + .2), (.3, .34, .3), "antena", b=.03); baranda(o, [(s * (xb + .53), yb * .72 - .72, zb + .05), (s * (xb + .53), yb * .72 + .72, zb + .05)], m="acero", h=.26, paso=.7, r=.014)
        antena(o, s * 1.5, 7.0, z + 2.6, 3.0, "acero", "ambar"); antena(o, s * 1.5, -7.0, z + 2.6, 3.0, "acero", "ambar"); domo(o, s * 3.2, 8.8, z + 1.3, .42, "torre"); domo(o, s * 3.2, -8.8, z + 1.3, .42, "torre"); domo(o, s * 2.0, 5.4, z + 2.6, .3, "torre")
        o.caja((s * 2.44, 6.0, z + 2.1), (.1, .9, .1), "neon"); o.caja((s * 2.44, -6.0, z + 2.1), (.1, .9, .1), "neon")
        chimenea(o, s * .95, -8.4, z + 2.1, .7, .8, 2.2, .35)
        for y_ in (11.4, -11.4):
            o.cil((s * 3.6, y_, 4.66), .82, 1.28, "casco2", "z", 16, r2=.7)
    # lanzadores pesados: dos zócalos con cuatro tapas cada uno
    for y_ in (12.95, -12.95):
        k = Bloque(o, octogono(2.3, y_ + 1.75, y_ - 1.75, .4), z + .05, EZ - .02, .16, "torre", "casco2"); cornisa(k, .035, "ambar")
        for i in (1, 5):
            chapado(k, i, 3, (.08, .92), ("torre", "malva", "torre"))


def cubierta(o):
    o.en("puente", "hull")
    leyenda_banda(o, N, 25.0, 1.46, "§1", 1.35, g=.15); leyenda_banda(o, N, -21.0, 1.44, "PROPIEDAD PRIVADA", .75, g=.15); emblema_banda(o, N, 18.6, 1.42, .84, g=.15)
    q = piso_q(0, 27.0, lambda y: N.cubierta(y)); sol_piso(o, q, 1.25, C=[(-2.4, -2.6), (2.4, -2.6), (1.9, .4), (.6, 3.6), (-.6, 3.6), (-1.9, .4)], n=14)
    o.cil((0, 20.6, 4.6), 2.05, .4, "casco2", "z", 26); o.cil((0, -20.6, 4.12), 2.05, .3, "casco2", "z", 26)
    for s in (1, -1):
        o.cil((s * 4.35, 0, 4.06), 2.0, .24, "casco2", "z", 26)
        for y in (15.6, -16.0):
            o.cil((s * 3.6, y, N.cubierta(y) + .12), .26, .3, "grafito", "z", 10); o.caja((s * 2.4, y, N.cubierta(y) + .14), (.7, 1.2, .3), "torre", b=.06)
    peligro(o, (0, -30.9, ZC), X, Y, 6.6, .46)
    bitas(o, N, (30.0, 17.0, -17.6, -25.0, -31.0), .45); o.caja((0, 24.0, 4.86), (1.0, .8, .4), "acero", b=.05); o.tubo([(0, -31.6, 4.0), (0, -32.1, 6.2)], .05, "acero", 5)


def lanzadores(o):
    escotilla(o, .98, 1.26); o.copias["marco"], o.copias["escotilla"] = [], []
    for y in FILAS:
        for s in (1, -1):
            M = mat(rot("z", 180 if s > 0 else 0), (s * EX, y, EZ)); k = next((n for n, (s_, y_, _) in F.items() if s_ == s and y_ == y), None); o.copias["marco"].append((M, igual)); o.copias["escotilla"].append((M, SAL.tapa(k)))
    misil(o, 3.2, .28); SAL.colocar(o)


def construir():
    o = Obra(); casco(o); ciudadela(o); cubierta(o); lanzadores(o); torre_ojival(o, 3, 6.6, .19, 1.9); rotativa_naval(o); bandera_lib(o, (0, -32.1, 6.2), 1.6, .95)
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]; GR.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir(GR.disparos(3, 7)) + SAL.disparos() + tuple((c, f"muzzle_chica_{n}") for n, c0 in (("A", 14), ("D", 50), ("B", 74)) for c in range(c0, c0 + 24, 3))


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, 0, ZC + 2.62 + HP[2] * HP[3])), "bandera": ("hull", (0, -32.1, 6.2))}
    GR.huesos(H); BAT.huesos(H); SAL.huesos(H)
    return H


def pose(a, f):
    p, t, w = pose_nave(a, f, [*GR.torres(), *BAT.torres()], GR.tiros(3, 7), ["radar"], ["bandera"], peso=.35)
    girar(p, a, f, BAT); SAL.pose(p, a, f)
    return p
