"""Acorazado del SHD, clase Tres Gargantas: tres torres triples de riel, dos mástiles integrados y cubierta de drones a popa."""
from naval import *
from shd_estilo import MAR, MATS, TEXTURAS

N = Casco([(29, .05, .3, 1.5, .55, 3.5), (25, 1.0, 1.55, 1.5, 1.75, 3.2), (19, 2.4, 3.0, 1.45, 3.05, 2.9), (11, 3.6, 4.1, 1.4, 3.85, 2.7), (0, 4.0, 4.4, 1.4, 4.1, 2.7),
           (-12, 3.9, 4.35, 1.4, 4.05, 2.7), (-17.2, 3.75, 4.25, 1.35, 3.95, 2.7), (-17.4, 3.75, 4.25, 1.35, 4.1, 2.0), (-29, 3.1, 3.8, 1.2, 3.8, 2.0)], 1.9, 44, lanza=2.6, tramo=9, bulbo=1.2)
ZC = 2.7
GR = Bateria("torre", "torre", "canon", [("A", 0, 17.0, 2.86, 0, 1.0), ("B", 0, 12.2, 3.9, 0, 1.0), ("C", 0, -13.6, 2.8, 180, 1.0)], (0, 1.6, .8), (0, 6.6, .8), retro=.5, amp=9)
MED = Bateria("media", "media", "media_canon", [("A", 3.0, 3.4, 4.3, -70, 1.0), ("B", -3.0, 3.4, 4.3, 70, 1.0), ("C", 3.0, -4.6, 4.3, -110, 1.0), ("D", -3.0, -4.6, 4.3, 110, 1.0)], (0, .8, .55), (0, 3.2, .55), retro=.3, amp=16)
BAT = Bateria("chica", "chica", "chica_canon", [("A", 0, 7.0, 6.2, 0, .9), ("B", 2.0, -1.2, 5.75, -90, .8), ("C", -2.0, -1.2, 5.75, 90, .8), ("D", 0, -9.4, 5.75, 180, .9)], (0, 0, .86), (0, 1.1, .86), amp=30)
RAD = (0, -6.0, 11.0)


def casco(o):
    N.modelar(o, "casco", "casco2", "casco")
    N.filete(o, 1, .035, "acero")
    # portas: hangar de botes, escalas, tomas de agua, imbornales
    for y, w in ((-7.6, 3.0), (-3.6, 1.5), (4.2, 1.5)):
        N.placa(o, y, 1.42, w, .74, "jade_o", e=.05); N.placa(o, y, 1.42, w * .88, .5, "grafito", e=.07)
    for y in np.linspace(16, -26, 15):
        N.placa(o, y, .55, .42, .16, "negro", e=.02)
    for y in (12, 10.6, 9.2, -10.6, -12):
        N.placa(o, y, 1.45, .8, .44, "acero", e=.03)
    for y in (25.6,):
        N.placa(o, y, 1.35, .7, .6, "negro", e=.03); p, n, a, b = N.marco(y, 1.3)
        o.tubo([p + b * .25 + n * .06, p - b * .25 + n * .1], .07, "acero", 5); o.tubo([p - b * .1 + a * .22 + n * .1, p - b * .3 + n * .12, p - b * .1 - a * .22 + n * .1], .06, "acero", 5)
    ys = [y for y in N.y if 11 < y < 27.5]
    baranda(o, [N.lado(y, 2) * [.96, 1, 1] for y in ys[::3]], m="acero", h=.24, paso=1.1, r=.014)
    baranda(o, [N.lado(y, 2) * [.97, 1, 1] for y in (-17.8, -22, -28.6)], m="acero", h=.2, paso=1.1, r=.014, dos=False)
    # celdas a proa y en las bandas; cabrestantes, bitas
    celdas(o, 2.35, 8.6, ZC, 4, 8, .33)
    celdas(o, 3.1, -11.0, ZC, 3, 7, .33)
    o.cil((.7, 22.2, 3.12), .2, .3, "acero", "z", 10); o.tubo([(.7, 22.4, 3.05), (.75, 25.0, 3.24)], .045, "grafito", 4)
    for y in (24.6, 20.5, -15.8):
        for d in (-.12, .12):
            o.cil((N.en(y)[3] - .5, y + d, N.cubierta(y) + .1), .06, .22, "grafito", "z", 7)
    o.caja((2.2, 14.4, 2.92), (1.0, 1.4, .2), "casco", b=.05); o.caja((2.4, 19.6, 2.98), (.7, .7, .14), "acero", b=.04)


def puente(o):
    o.en("puente", "hull")
    matricula(o, N, 19.6, 1.16, "101", .95)
    # barbeta alta de la torre B y rompeolas
    Bloque(o, sim([(1.3, 13.9), (1.9, 12.6), (1.9, 9.6)]), ZC, 3.85, .1, "casco", "cubierta")
    for s in (1, -1):
        o.chapa([(0, 20.6, 2.95), (s * 2.5, 19.4, 2.9), (s * 2.5, 19.3, 3.35), (0, 20.5, 3.45)][::s], "casco", e=.06, junta=0, ch=.02)
    # nivel 1: ciudadela corrida con los bancos de condensadores
    a = Bloque(o, sim([(1.5, 9.4), (2.7, 7.6), (3.7, 4.8), (3.7, -6.6), (2.6, -9.6), (1.4, -10.8)]), ZC, 4.3, .13, "casco", "cubierta")
    for i in a.par(2):
        for k in range(8):
            u = .1 + .114 * k
            a.placa(i, u, .5, 1.02, 1.0, "jade" if k in (0, 7) else "casco2", e=.05)
            if 0 < k < 7:
                a.rejilla(i, u, .55, .74, .6, 5)
                a.placa(i, u, .16, .74, .05, "luz", e=.06)
    for k in (0, 1, 3, 4):
        for i in a.par(k):
            a.placa(i, .5, .55, a.ancho(i) * .6, .7, "jade", e=.04)
    a.baranda([*a.par(1), *a.par(2), *a.par(3)])
    # nivel 2 y torre de mando
    b = Bloque(o, sim([(1.2, 8.0), (2.3, 6.2), (2.4, 1.0), (2.2, -.2)]), 4.3, 5.7, .12, "casco", "cubierta")
    for i in b.par(1):
        b.placa(i, .3, .5, 1.5, .8, "jade", e=.04); b.placa(i, .72, .62, .7, .5, "grafito", e=.04)
        for k in range(5):
            b.placa(i, .12 + .19 * k, .87, .3, .07, "luz", e=.03)
    b.ventanas([0, 6, 7], .72, .2); b.baranda([0, 1, 5, 6, 7])
    c = Bloque(o, sim([(.9, 5.9), (1.75, 5.0), (1.8, 2.2), (1.4, 1.2)]), 5.7, 6.9, .1, "casco", "cubierta")
    for i in c.par(1):
        c.placa(i, .5, .4, 1.6, .6, "jade", e=.04)
    # puente de navegación con alerones
    d = Bloque(o, sim([(1.0, 6.1), (2.5, 4.9), (2.5, 4.0), (1.5, 3.2), (1.2, 1.8)]), 6.9, 7.55, -.08, "casco", "jade_o")
    d.ventanas([0, 1, d.n - 3, d.n - 2, d.n - 1], .58, .3)
    d.baranda([1, 2, d.n - 4, d.n - 3], .16)
    zt, rt = mastil(o, (0, 3.6, 7.55), 1.3, 4.4)
    palo(o, 0, 3.6, zt, 1.9, .05)
    for s in (1, -1):
        domo(o, s * 1.6, 2.0, 7.0, .34); domo(o, s * .75, 5.3, 7.55, .2)
        o.caja((s * 1.35, 3.9, 9.0), (1.1, .1, .08), "acero"); domo(o, s * 1.85, 3.9, 9.0, .15)
        antena(o, s * 2.2, 4.3, 7.55, 1.6, "acero", "acero")
    # chimeneas entre los dos mástiles
    e = Bloque(o, sim([(1.0, .8), (1.5, .2), (1.5, -2.2), (1.0, -2.8)]), 4.3, 6.9, .14, "casco", "grafito")
    for i in e.par(1):
        e.rejilla(i, .5, .42, 1.7, 1.2, 7); e.placa(i, .5, .84, 1.8, .22, "jade", e=.04)
    for s in (1, -1):
        for y in (-.4, -1.6):
            o.cil((s * .5, y, 7.0), .34, .4, "grafito", "z", 14, hueco=.26); o.cil((s * .5, y, 7.05), .24, .1, "negro", "z", 12)
    # bloque de popa: mástil 2 con radar giratorio, hangar
    g = Bloque(o, sim([(1.4, -3.4), (2.3, -4.0), (2.3, -7.6), (1.6, -8.8)]), 4.3, 5.7, .12, "casco", "cubierta")
    for i in g.par(1):
        g.placa(i, .5, .5, 2.2, .8, "jade", e=.04)
    g.baranda([1, 2, 3, 4, 5])
    zt, _ = mastil(o, (0, -6.0, 5.7), 1.15, 4.9, caras=True)
    antena(o, .55, -6.5, 9.4, 2.4, "acero", "acero"); antena(o, -.55, -6.5, 9.4, 2.0, "acero", "acero")
    for s in (1, -1):
        domo(o, s * 1.7, -8.0, 5.7, .36); tubos(o, s * 2.6, -7.9, 4.3, s * -90)
        o.tubo([(s * .8, -4.9, 5.7), (s * 1.1, -4.4, 7.6), (s * 1.1, -4.4, 8.3)], .05, "acero", 5)
    # cubierta de vuelo a popa
    f = Bloque(o, sim([(2.9, -17.2), (3.3, -17.4), (3.3, -17.6)]), 2.0, 2.7, 0., "casco", "cubierta")
    o.caja((0, -17.62, 2.34), (4.4, .06, .56), "grafito")
    for k in range(6):
        o.caja((-1.8 + .72 * k, -17.66, 2.34), (.06, .04, .56), "acero")
    o.caja((0, -23.3, 2.01), (6.9, 10.8, .03), "vuelo")
    helipuerto(o, 0, -22.0, 2.03, 5.6, 6.4); helipuerto(o, 0, -27.2, 2.03, 5.6, 2.2, False)
    dron(o, 2.0, -26.9, 2.05, 150, 1.0); dron(o, -2.0, -26.9, 2.05, -150, 1.0); dron(o, 0, -20.6, 2.05, 180, 1.1)
    numero(o, (-.62, -28.75, 2.05), X, Y, "101", .5, g=.01)
    o.tubo([(0, -28.8, 2.0), (0, -29.2, 3.0)], .03, "acero", 5)
    radar(o, "puente", "radar", (0, -6.0, zt), 1.5, .34)


def construir():
    o = Obra()
    casco(o); puente(o)
    torre_naval(o, n=3, L=4.8, r=.12, a=1.55)
    torre_naval(o, "media", "media", "media_canon", n=2, L=2.4, r=.06, a=.72)
    ciws(o)
    bandera(o, "bandera", "bandera", (0, 0, 0), .9, .5, "rojo", ondas=1.2, caida=.1)
    o.copias["bandera"] = [(mat(None, (0, -29.2, 3.0)), igual)]
    o.copias["casco"] = [(np.eye(4), igual), (ESX, igual)]
    GR.colocar(o); MED.colocar(o); BAT.colocar(o)
    return o


ESCAPES = ()
DISPAROS = repetir((*GR.disparos(2, 5), *MED.disparos(18, 2)))
ANIMS = CUADROS_MAR


def huesos():
    H = {"hull": (None, (0, 0, 0)), "radar": ("hull", (0, -6.0, 10.6)), "bandera": ("hull", (0, -29.2, 3.0))}
    GR.huesos(H); MED.huesos(H); BAT.huesos(H)
    return {k: v for k, v in H.items() if not k.startswith("muzzle_chica")}


def pose(a, f):
    return pose_nave(a, f, [*GR.torres(), *MED.torres(), *BAT.torres()], [*GR.tiros(2, 5), *MED.tiros(18, 2)], ["radar"], ["bandera"], peso=.4)[0]
